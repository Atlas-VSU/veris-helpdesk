"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  BellOff,
  Check,
  Loader2,
  LockKeyhole,
  MessageSquareReply,
  RefreshCw,
  TicketPlus,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardTime } from "@/features/admin/components/dashboard/DashboardTime";
import { useInboxScroll } from "@/features/admin/hooks/use-inbox-scroll";
import {
  useAdminNotifications,
  type NotificationPendingAction,
  type NotificationsInboxState,
} from "@/features/admin/hooks/use-admin-notifications";
import {
  getAdminTicketHref,
  inferNotificationKind,
  type NotificationKind,
} from "@/features/admin/utils/dashboard";
import { cn } from "@/lib/utils";
import type { AdminNotification } from "@/types/database";

const NOTIFICATION_KIND_META: Record<
  NotificationKind,
  { label: string; icon: React.ElementType; badgeClass: string }
> = {
  new_ticket: {
    label: "New ticket",
    icon: TicketPlus,
    badgeClass: "bg-accent text-accent-foreground",
  },
  client_reply: {
    label: "Client reply",
    icon: MessageSquareReply,
    badgeClass: "bg-status-awaiting-reply text-status-awaiting-reply-foreground",
  },
  general: {
    label: "Update",
    icon: Bell,
    badgeClass: "bg-muted text-muted-foreground",
  },
};

export interface NotificationsInboxViewProps {
  state: NotificationsInboxState;
  pendingActions?: Record<string, NotificationPendingAction>;
  confirmingDeleteId?: string | null;
  actionError?: string | null;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  registerItemRef?: (id: string, node: HTMLElement | null) => void;
  onRefresh: () => void;
  onMarkAsRead: (notificationId: string) => void;
  onRequestDelete?: (notificationId: string) => void;
  onCancelDelete?: () => void;
  onDelete: (notificationId: string) => void;
  onDismissActionError?: () => void;
}

function NotificationRow({
  notification,
  pendingAction,
  isConfirmingDelete,
  registerItemRef,
  onMarkAsRead,
  onRequestDelete,
  onCancelDelete,
  onDelete,
}: {
  notification: AdminNotification;
  pendingAction?: NotificationPendingAction;
  isConfirmingDelete: boolean;
  registerItemRef?: (id: string, node: HTMLElement | null) => void;
  onMarkAsRead: (notificationId: string) => void;
  onRequestDelete?: (notificationId: string) => void;
  onCancelDelete?: () => void;
  onDelete: (notificationId: string) => void;
}) {
  const kind = inferNotificationKind(notification.message);
  const kindMeta = NOTIFICATION_KIND_META[kind];
  const KindIcon = kindMeta.icon;
  const ticketHref = getAdminTicketHref(notification.ticket_number);
  const isBusy = Boolean(pendingAction);
  const contextTarget = notification.ticket_number ?? notification.message;

  return (
    <li
      className="@container shrink-0 xl:snap-start xl:data-clipped:pointer-events-none xl:data-clipped:opacity-0"
      onFocus={(event) => {
        const row = event.currentTarget;
        const list = row.parentElement;
        if (list && row.hasAttribute("data-clipped")) list.scrollTop = row.offsetTop;
      }}
    >
      <article
        ref={(node) => registerItemRef?.(notification.id, node)}
        tabIndex={-1}
        data-notification-id={notification.id}
        data-read={notification.is_read ? "true" : "false"}
        onKeyDown={(event) => {
          if (event.key === "Escape" && isConfirmingDelete) {
            onCancelDelete?.();
          }
        }}
        className={cn(
          "rounded-xl border p-4 transition-colors duration-fast focus:outline-none focus-visible:ring-2 focus-visible:ring-ring xl:p-3",
          notification.is_read
            ? "border-border bg-background/50"
            : "border-primary/35 bg-accent/25",
        )}
      >
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                kindMeta.badgeClass,
              )}
            >
              <KindIcon aria-hidden="true" className="size-3 shrink-0" />
              {kindMeta.label}
            </span>

            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-semibold",
                notification.is_read
                  ? "bg-muted text-muted-foreground"
                  : "bg-primary text-primary-foreground",
              )}
            >
              {!notification.is_read && (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary-foreground"
                />
              )}
              {notification.is_read ? "Read" : "Unread"}
            </span>
          </div>

          <DashboardTime
            dateTime={notification.created_at}
            className="text-xs text-muted-foreground"
          />
        </header>

        <p
          className={cn(
            "mt-2.5 break-words text-sm leading-relaxed xl:mt-2",
            notification.is_read
              ? "font-normal text-muted-foreground"
              : "font-semibold text-foreground",
          )}
        >
          {notification.message}
        </p>

        <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 xl:mt-2 xl:gap-1 xl:pt-2">
          <div>
            {ticketHref && notification.ticket_number ? (
              <Link
                href={ticketHref}
                className="helpdesk-link inline-flex min-h-11 items-center gap-1 font-mono text-xs font-semibold tabular-nums sm:min-h-8"
              >
                Open {notification.ticket_number}
                <ArrowUpRight aria-hidden="true" className="size-3.5" />
              </Link>
            ) : (
              <span className="text-xs text-muted-foreground">
                No linked ticket
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 xl:gap-1 xl:[&>button]:gap-1 xl:[&>button]:px-2">
            {isConfirmingDelete ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => onCancelDelete?.()}
                  className="min-h-11 border-input bg-card px-3 text-xs text-foreground hover:bg-accent hover:text-accent-foreground sm:min-h-8"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => onDelete(notification.id)}
                  className="focus-on-brand min-h-11 gap-1.5 bg-destructive px-3 text-xs font-semibold text-destructive-foreground hover:bg-destructive/90 sm:min-h-8"
                >
                  {pendingAction === "delete" ? (
                    <>
                      <Loader2
                        aria-hidden="true"
                        className="size-3.5 motion-safe:animate-spin"
                      />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      <span>
                        Confirm delete
                        <span className="sr-only"> {contextTarget}</span>
                      </span>
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                {!notification.is_read && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onMarkAsRead(notification.id)}
                    className="min-h-11 gap-1.5 border-input bg-card px-3 text-xs text-foreground hover:bg-accent hover:text-accent-foreground sm:min-h-8"
                  >
                    {pendingAction === "mark_read" ? (
                      <>
                        <Loader2
                          aria-hidden="true"
                          className="size-3.5 motion-safe:animate-spin"
                        />
                        <span>Marking...</span>
                      </>
                    ) : (
                      <>
                        <Check aria-hidden="true" className="size-3.5" />
                        <span>
                          Mark read
                          <span className="sr-only"> {contextTarget}</span>
                        </span>
                      </>
                    )}
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isBusy}
                  onClick={() =>
                    onRequestDelete
                      ? onRequestDelete(notification.id)
                      : onDelete(notification.id)
                  }
                  className="min-h-11 gap-1.5 border-destructive/65 bg-card px-3 text-xs font-semibold text-destructive hover:border-destructive hover:bg-destructive hover:text-destructive-foreground sm:min-h-8"
                >
                  {pendingAction === "delete" ? (
                    <>
                      <Loader2
                        aria-hidden="true"
                        className="size-3.5 motion-safe:animate-spin"
                      />
                      <span>Deleting...</span>
                    </>
                  ) : (
                    <>
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      <span>
                        Delete
                        <span className="sr-only"> {contextTarget}</span>
                      </span>
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </footer>
      </article>
    </li>
  );
}

export function NotificationsInboxView({
  state,
  pendingActions = {},
  confirmingDeleteId = null,
  actionError = null,
  headingRef,
  registerItemRef,
  onRefresh,
  onMarkAsRead,
  onRequestDelete,
  onCancelDelete,
  onDelete,
  onDismissActionError,
}: NotificationsInboxViewProps) {
  const unreadCount =
    state.kind === "ready"
      ? state.notifications.filter((item) => !item.is_read).length
      : 0;
  const isRefreshing = state.kind === "ready" && state.isRefreshing;
  const isLoading = state.kind === "loading";
  const refreshPending = isLoading || isRefreshing;
  const listRef = useInboxScroll(state.kind === "ready" ? state.notifications : undefined);

  return (
    <section
      aria-labelledby="notifications-inbox-heading"
      aria-busy={refreshPending}
      className="rounded-2xl border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              ref={headingRef}
              tabIndex={-1}
              id="notifications-inbox-heading"
              className="text-lg font-bold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Notifications inbox
            </h2>
            {state.kind === "ready" && unreadCount > 0 && (
              <span
                data-testid="inbox-unread-count"
                className="inline-flex items-center rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary-foreground"
              >
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Shared across all admins &mdash; read and delete actions update
            everyone&apos;s inbox.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          disabled={refreshPending}
          focusableWhenDisabled
          aria-busy={refreshPending}
          aria-label="Refresh notifications inbox"
          title="Refresh notifications inbox"
          onClick={onRefresh}
          className="min-h-9 min-w-9 shrink-0 border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0",
              refreshPending && "motion-safe:animate-spin",
            )}
          />
        </Button>
      </div>

      {actionError && (
        <div
          role="alert"
          data-testid="inbox-action-error"
          className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-destructive bg-card px-3.5 py-3 text-xs font-medium text-foreground"
        >
          <div className="flex items-start gap-2.5">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
            >
              <TriangleAlert className="size-3" />
            </span>
            <span className="leading-5">{actionError}</span>
          </div>
          {onDismissActionError && (
            <button
              type="button"
              onClick={onDismissActionError}
              aria-label="Dismiss notification error"
              className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-md text-foreground hover:bg-muted"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      )}

      {isLoading && (
        <div
          data-testid="inbox-loading"
          className="mt-4 space-y-3 motion-safe:animate-pulse"
        >
          <progress className="sr-only" aria-label="Loading notifications" />
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-background/60 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="h-4 w-24 rounded-full bg-muted" />
                <div className="h-3 w-20 rounded bg-muted" />
              </div>
              <div className="mt-3 h-4 w-5/6 rounded bg-muted" />
              <div className="mt-4 flex items-center justify-between">
                <div className="h-4 w-28 rounded bg-muted" />
                <div className="flex gap-2">
                  <div className="h-7 w-20 rounded-lg bg-muted" />
                  <div className="h-7 w-16 rounded-lg bg-muted" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {state.kind === "unauthorized" && (
        <div
          role="alert"
          data-testid="inbox-unauthorized"
          className="mt-4 flex flex-col items-center justify-center rounded-xl border border-warning/40 bg-warning-muted px-4 py-8 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-warning text-warning-foreground"
          >
            <LockKeyhole className="size-5" />
          </span>
          <h3 className="mt-3 text-base font-bold text-foreground">
            Admin session expired
          </h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Redirecting you back to admin sign in to continue managing tickets.
          </p>
          <Link
            href="/admin/login"
            className="focus-on-brand mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:min-h-9"
          >
            Sign in again
          </Link>
        </div>
      )}

      {state.kind === "error" && (
        <div
          role="alert"
          data-testid="inbox-error"
          className="mt-4 flex flex-col items-center justify-center rounded-xl border border-destructive/45 bg-card px-4 py-8 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
          >
            <TriangleAlert className="size-5" />
          </span>
          <h3 className="mt-3 text-base font-bold text-foreground">
            Couldn&apos;t load notifications
          </h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {state.reason === "network"
              ? "Check your connection, then try loading the inbox again."
              : "The notifications service is temporarily unavailable. Please try again."}
          </p>
          <Button
            type="button"
            onClick={onRefresh}
            className="focus-on-brand mt-4 min-h-11 px-4 sm:min-h-9"
          >
            Try again
          </Button>
        </div>
      )}

      {state.kind === "ready" && state.notifications.length === 0 && (
        <div
          data-testid="inbox-empty"
          className="mt-4 flex flex-col items-center justify-center px-4 py-10 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
          >
            <BellOff className="size-5" />
          </span>
          <h3 className="mt-4 text-base font-bold text-foreground">
            Inbox is clear
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
            New ticket submissions and client replies will appear here as they
            arrive.
          </p>
        </div>
      )}

      {state.kind === "ready" && state.notifications.length > 0 && (
        // Anchor absolute screen-reader labels inside the list so they cannot extend the dashboard scroll range.
        <ul
          ref={listRef}
          role="list"
          aria-label="Admin notifications"
          className={cn(
            "relative mt-4 flex flex-col gap-3 xl:max-h-[calc(100dvh-16rem)] xl:snap-y xl:snap-mandatory xl:gap-2 xl:overflow-y-auto xl:pr-1",
            isRefreshing && "opacity-70 transition-opacity duration-fast",
          )}
        >
          {state.notifications.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              pendingAction={pendingActions[notification.id]}
              isConfirmingDelete={confirmingDeleteId === notification.id}
              registerItemRef={registerItemRef}
              onMarkAsRead={onMarkAsRead}
              onRequestDelete={onRequestDelete}
              onCancelDelete={onCancelDelete}
              onDelete={onDelete}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function NotificationsInbox() {
  const {
    state,
    pendingActions,
    actionError,
    refresh,
    markAsRead,
    deleteNotification,
    dismissActionError,
  } = useAdminNotifications();
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null,
  );
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const pendingFocusTargetRef = useRef<string | null>(null);

  function registerItemRef(id: string, node: HTMLElement | null) {
    if (node) {
      itemRefs.current.set(id, node);
    } else {
      itemRefs.current.delete(id);
    }
  }

  useEffect(() => {
    const target = pendingFocusTargetRef.current;
    if (!target || state.kind !== "ready") return;

    if (target === "__heading__") {
      if (state.notifications.length === 0) {
        headingRef.current?.focus();
        pendingFocusTargetRef.current = null;
      }
      return;
    }

    const nextNode = itemRefs.current.get(target);
    if (nextNode) {
      nextNode.focus();
      pendingFocusTargetRef.current = null;
    }
  }, [state]);

  async function handleConfirmDelete(notificationId: string) {
    if (state.kind === "ready") {
      const index = state.notifications.findIndex(
        (item) => item.id === notificationId,
      );
      if (index !== -1) {
        const nextItem =
          state.notifications[index + 1] ?? state.notifications[index - 1];
        pendingFocusTargetRef.current = nextItem ? nextItem.id : "__heading__";
      }
    }

    await deleteNotification(notificationId);
    setConfirmingDeleteId((current) =>
      current === notificationId ? null : current,
    );
  }

  function handleMarkAsRead(notificationId: string) {
    if (confirmingDeleteId === notificationId) {
      setConfirmingDeleteId(null);
    }
    void markAsRead(notificationId);
  }

  return (
    <NotificationsInboxView
      state={state}
      pendingActions={pendingActions}
      confirmingDeleteId={confirmingDeleteId}
      actionError={actionError}
      headingRef={headingRef}
      registerItemRef={registerItemRef}
      onRefresh={() => {
        setConfirmingDeleteId(null);
        refresh();
      }}
      onMarkAsRead={handleMarkAsRead}
      onRequestDelete={(id) => setConfirmingDeleteId(id)}
      onCancelDelete={() => setConfirmingDeleteId(null)}
      onDelete={(id) => void handleConfirmDelete(id)}
      onDismissActionError={dismissActionError}
    />
  );
}
