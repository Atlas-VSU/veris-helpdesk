"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  deleteNotificationById,
  fetchAdminNotifications,
  markNotificationAsRead,
  NotificationRequestError,
} from "@/features/admin/services/notifications-api";
import { ADMIN_DASHBOARD_REFRESH_EVENT } from "@/features/admin/utils/dashboard";
import type { AdminNotification } from "@/types/database";

export type NotificationPendingAction = "mark_read" | "delete";

export type NotificationsInboxState =
  | { kind: "loading" }
  | { kind: "ready"; notifications: AdminNotification[]; isRefreshing: boolean }
  | { kind: "unauthorized" }
  | { kind: "error"; reason: "network" | "server" };

export function useAdminNotifications() {
  const router = useRouter();
  const [state, setState] = useState<NotificationsInboxState>({ kind: "loading" });
  const [pendingActions, setPendingActions] = useState<
    Record<string, NotificationPendingAction>
  >({});
  const [actionError, setActionError] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);
  const mountedRef = useRef(true);
  const refreshChanges = useRef<Map<string, AdminNotification | null> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const redirectToSignIn = useCallback(() => {
    setState({ kind: "unauthorized" });
    setActionError(null);
    router.replace("/admin/login");
    router.refresh();
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    const changes = new Map<string, AdminNotification | null>();
    refreshChanges.current = changes;

    fetchAdminNotifications(controller.signal)
      .then((notifications) => {
        if (controller.signal.aborted) return;

        // Keep actions completed during the refresh without dropping new arrivals.
        const merged = notifications.flatMap((item) => {
          const change = changes.get(item.id);
          return change === null ? [] : change ?? item;
        });
        setState({ kind: "ready", notifications: merged, isRefreshing: false });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
          return;
        }

        if (error instanceof NotificationRequestError) {
          if (error.kind === "unauthorized") {
            redirectToSignIn();
            return;
          }

          setState({
            kind: "error",
            reason: error.kind === "network" ? "network" : "server",
          });
          return;
        }

        setState({ kind: "error", reason: "server" });
      })
      .finally(() => {
        if (!controller.signal.aborted) refreshChanges.current = null;
      });

    return () => {
      controller.abort();
    };
  }, [requestVersion, redirectToSignIn]);

  const refresh = useCallback(() => {
    setActionError(null);
    setState((prev) =>
      prev.kind === "ready" ? { ...prev, isRefreshing: true } : { kind: "loading" },
    );
    setRequestVersion((version) => version + 1);
  }, []);

  useEffect(() => {
    const handleDashboardRefresh = () => {
      refresh();
    };
    window.addEventListener(ADMIN_DASHBOARD_REFRESH_EVENT, handleDashboardRefresh);
    return () => {
      window.removeEventListener(
        ADMIN_DASHBOARD_REFRESH_EVENT,
        handleDashboardRefresh,
      );
    };
  }, [refresh]);

  const applyChange = useCallback((id: string, updated: AdminNotification | null) => {
    refreshChanges.current?.set(id, updated);
    setState((prev) => {
      if (prev.kind !== "ready") return prev;
      const notifications = updated
        ? prev.notifications.map((item) => (item.id === id ? updated : item))
        : prev.notifications.filter((item) => item.id !== id);
      return { ...prev, notifications };
    });
  }, []);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (pendingActions[notificationId]) return;

      setActionError(null);
      setPendingActions((prev) => ({ ...prev, [notificationId]: "mark_read" }));

      try {
        const updated = await markNotificationAsRead(notificationId);
        if (!mountedRef.current) return;

        applyChange(notificationId, updated);
      } catch (error: unknown) {
        if (!mountedRef.current) return;

        if (error instanceof NotificationRequestError) {
          if (error.kind === "unauthorized") {
            redirectToSignIn();
            return;
          }
          if (error.kind === "not_found") {
            applyChange(notificationId, null);
            setActionError(
              "That notification was already removed from the shared inbox.",
            );
            return;
          }
          if (error.kind === "network") {
            setActionError(
              "Unable to reach the server to mark this notification as read. Check your connection and try again.",
            );
            return;
          }
        }

        setActionError("We couldn't mark that notification as read. Please try again.");
      } finally {
        if (mountedRef.current) {
          setPendingActions((prev) => {
            const next = { ...prev };
            delete next[notificationId];
            return next;
          });
        }
      }
    },
    [applyChange, pendingActions, redirectToSignIn],
  );

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (pendingActions[notificationId]) return;

      setActionError(null);
      setPendingActions((prev) => ({ ...prev, [notificationId]: "delete" }));

      try {
        await deleteNotificationById(notificationId);
        if (!mountedRef.current) return;

        applyChange(notificationId, null);
      } catch (error: unknown) {
        if (!mountedRef.current) return;

        if (error instanceof NotificationRequestError) {
          if (error.kind === "unauthorized") {
            redirectToSignIn();
            return;
          }
          if (error.kind === "not_found") {
            applyChange(notificationId, null);
            return;
          }
          if (error.kind === "network") {
            setActionError(
              "Unable to reach the server to delete this notification. Check your connection and try again.",
            );
            return;
          }
        }

        setActionError("We couldn't delete that notification. Please try again.");
      } finally {
        if (mountedRef.current) {
          setPendingActions((prev) => {
            const next = { ...prev };
            delete next[notificationId];
            return next;
          });
        }
      }
    },
    [applyChange, pendingActions, redirectToSignIn],
  );

  const dismissActionError = useCallback(() => {
    setActionError(null);
  }, []);

  return {
    state,
    pendingActions,
    actionError,
    refresh,
    markAsRead,
    deleteNotification,
    dismissActionError,
  };
}
