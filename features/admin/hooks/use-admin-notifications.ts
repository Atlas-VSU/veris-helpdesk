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
  const hasLoadedOnceRef = useRef(false);
  const mountedRef = useRef(true);
  const notificationListRevisionRef = useRef(0);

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
    let isCurrentRequest = true;
    const requestRevision = notificationListRevisionRef.current;

    if (hasLoadedOnceRef.current) {
      setState((prev) =>
        prev.kind === "ready"
          ? { ...prev, isRefreshing: true }
          : { kind: "loading" },
      );
    }

    fetchAdminNotifications(controller.signal)
      .then((notifications) => {
        if (
          !isCurrentRequest ||
          requestRevision !== notificationListRevisionRef.current
        ) {
          return;
        }
        hasLoadedOnceRef.current = true;
        setActionError(null);
        setState({ kind: "ready", notifications, isRefreshing: false });
      })
      .catch((error: unknown) => {
        if (
          !isCurrentRequest ||
          requestRevision !== notificationListRevisionRef.current ||
          (error instanceof Error && error.name === "AbortError")
        ) {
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
      });

    return () => {
      isCurrentRequest = false;
      controller.abort();
    };
  }, [requestVersion, redirectToSignIn]);

  const refresh = useCallback(() => {
    setActionError(null);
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

  const markAsRead = useCallback(
    async (notificationId: string) => {
      if (pendingActions[notificationId]) return;

      setActionError(null);
      setPendingActions((prev) => ({ ...prev, [notificationId]: "mark_read" }));

      try {
        const updated = await markNotificationAsRead(notificationId);
        if (!mountedRef.current) return;

        notificationListRevisionRef.current += 1;
        setState((prev) => {
          if (prev.kind !== "ready") return prev;
          return {
            ...prev,
            isRefreshing: false,
            notifications: prev.notifications.map((item) =>
              item.id === updated.id ? updated : item,
            ),
          };
        });
      } catch (error: unknown) {
        if (!mountedRef.current) return;

        if (error instanceof NotificationRequestError) {
          if (error.kind === "unauthorized") {
            redirectToSignIn();
            return;
          }
          if (error.kind === "not_found") {
            notificationListRevisionRef.current += 1;
            setState((prev) => {
              if (prev.kind !== "ready") return prev;
              return {
                ...prev,
                isRefreshing: false,
                notifications: prev.notifications.filter(
                  (item) => item.id !== notificationId,
                ),
              };
            });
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
    [pendingActions, redirectToSignIn],
  );

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (pendingActions[notificationId]) return;

      setActionError(null);
      setPendingActions((prev) => ({ ...prev, [notificationId]: "delete" }));

      try {
        await deleteNotificationById(notificationId);
        if (!mountedRef.current) return;

        notificationListRevisionRef.current += 1;
        setState((prev) => {
          if (prev.kind !== "ready") return prev;
          return {
            ...prev,
            isRefreshing: false,
            notifications: prev.notifications.filter(
              (item) => item.id !== notificationId,
            ),
          };
        });
      } catch (error: unknown) {
        if (!mountedRef.current) return;

        if (error instanceof NotificationRequestError) {
          if (error.kind === "unauthorized") {
            redirectToSignIn();
            return;
          }
          if (error.kind === "not_found") {
            notificationListRevisionRef.current += 1;
            setState((prev) => {
              if (prev.kind !== "ready") return prev;
              return {
                ...prev,
                isRefreshing: false,
                notifications: prev.notifications.filter(
                  (item) => item.id !== notificationId,
                ),
              };
            });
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
    [pendingActions, redirectToSignIn],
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
