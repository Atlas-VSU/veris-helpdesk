"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  FileText,
  Headset,
  Inbox,
  Mail,
  MessageSquareText,
  Paperclip,
  RefreshCw,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import type { ClientTicketDetail } from "@/features/client-ticket/schemas/ticket-detail";
import {
  formatTicketDate,
  formatUserType,
} from "@/features/client-ticket/utils/format";
import {
  formatFullDate,
  initials,
} from "@/features/admin-tickets/utils/format";
import {
  AttachmentDownloadList,
  groupTicketAttachments,
} from "@/features/ticket-attachments";
import { cn } from "@/lib/utils";
import {
  loadTicket,
  sendReply,
  updateTicket,
  updateTicketNotificationsRead,
  WorkspaceError,
} from "../services/workspace";
import { PriorityBadge } from "./PriorityBadge";
import { ReplyComposer } from "./ReplyComposer";
import { StatusBadge } from "./StatusBadge";
import { TriageControls } from "./TriageControls";

export function TicketWorkspace({ number }: { number: string }) {
  const router = useRouter();
  const [ticket, setTicket] = useState<ClientTicketDetail | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  const [hasNotifications, setHasNotifications] = useState(false);
  const [unreadError, setUnreadError] = useState("");
  const autoReadTicketRef = useRef<string | null>(null);
  const loadedTicketNumber = ticket?.ticket_number ?? null;

  async function runAction(
    action: () => Promise<void>,
    report: (message: string) => void,
  ) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      await action();
    } catch (cause) {
      if (cause instanceof WorkspaceError && cause.status === 401) {
        router.replace("/admin/login");
      } else {
        report(
          cause instanceof Error ? cause.message : "The request failed.",
        );
      }
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    loadTicket(number, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setTicket(data);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        if (cause instanceof WorkspaceError && cause.status === 401) {
          router.replace("/admin/login");
        } else {
          setError(
            cause instanceof WorkspaceError
              ? cause.message
              : "Unable to load this ticket.",
          );
        }
      });
    return () => controller.abort();
  }, [number, attempt, router]);

useEffect(() => {
    if (!loadedTicketNumber || autoReadTicketRef.current === loadedTicketNumber) {
      return;
    }

    autoReadTicketRef.current = loadedTicketNumber;
    const controller = new AbortController();
    let completed = false;

    updateTicketNotificationsRead(loadedTicketNumber, true, controller.signal)
      .then((result) => {
        completed = true;
        if (!controller.signal.aborted) {
          setHasNotifications(result.total_count > 0);
        }
      })
      .catch((cause) => {
        completed = true;
        if (controller.signal.aborted) return;
        if (cause instanceof WorkspaceError && cause.status === 401) {
          router.replace("/admin/login");
        }
      });

    return () => {
      controller.abort();
      if (!completed && autoReadTicketRef.current === loadedTicketNumber) {
        autoReadTicketRef.current = null;
      }
    };
  }, [loadedTicketNumber, router]);

  function handleMarkAsUnread() {
    if (!ticket) return;
    setUnreadError("");
    return runAction(async () => {
      await updateTicketNotificationsRead(ticket.ticket_number, false);
      router.push("/admin/tickets");
      router.refresh();
    }, setUnreadError);
  }

  const files = groupTicketAttachments(ticket?.attachments ?? []);
  const downloads = {
    audience: "admin" as const,
    onUnauthorized: () => router.replace("/admin/login"),
  };
  const messageCount = ticket?.messages.length ?? 0;
  const requesterInitials = ticket ? initials(ticket.full_name) : "";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {/* Sticky workspace top bar */}
      <header className="sticky top-0 z-sticky shrink-0 border-b border-border bg-background/90 px-4 py-3.5 backdrop-blur-md sm:px-6 md:px-10">
        <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <Link
              href="/admin/tickets"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-control px-2.5 py-1.5 text-sm font-semibold text-muted-foreground transition-colors duration-fast hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring"
            >
              <ArrowLeft aria-hidden="true" className="size-4 shrink-0" />
              <span>Back to tickets</span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-4 w-px bg-border sm:inline-block"
            />

            <span className="font-mono text-sm font-bold tabular-nums text-primary">
              {ticket?.ticket_number ?? number}
            </span>

            {ticket && (
              <span className="hidden rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground sm:inline-flex">
                {ticket.service}
              </span>
            )}
          </div>

                    {ticket && (
            <div className="flex flex-wrap items-center gap-2">
              {hasNotifications && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleMarkAsUnread}
                  className="inline-flex min-h-control items-center gap-2 rounded-control border border-input bg-card px-3 py-2 text-sm font-semibold text-foreground transition-colors duration-fast hover:bg-accent hover:text-accent-foreground disabled:border-border disabled:bg-muted disabled:text-muted-foreground sm:min-h-9 sm:py-1.5"
                >
                  <Mail aria-hidden="true" className="size-4 shrink-0" />
                  <span>Mark as unread</span>
                </button>
              )}
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
          )}
        </div>
      </header>

      {/* Scrollable workspace content */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 md:px-10">
        <div className="mx-auto w-full max-w-[var(--layout-max)] pb-10">
                    {unreadError && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-3 rounded-panel border border-destructive bg-card px-4 py-3 text-sm font-medium text-card-foreground"
            >
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              >
                <TriangleAlert className="size-3" />
              </span>
              <span>{unreadError}</span>
            </div>
          )}
          {error && (
            <section
              role="alert"
              className="mx-auto mt-6 max-w-xl rounded-2xl border border-destructive/45 bg-card p-6 text-center text-card-foreground sm:p-8"
            >
              <span
                aria-hidden="true"
                className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              >
                <TriangleAlert className="size-5" />
              </span>
              <h1 className="mt-4 font-serif text-xl font-bold text-foreground">
                Unable to load ticket
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {error}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setAttempt((n) => n + 1);
                  }}
                  className="focus-on-brand inline-flex min-h-control items-center justify-center gap-2 rounded-control bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-[background-color,box-shadow] duration-fast hover:bg-primary/95 hover:shadow-[inset_0_0_0_1px_var(--foreground)] active:shadow-[inset_0_0_0_2px_var(--foreground)]"
                >
                  <RefreshCw aria-hidden="true" className="size-4" />
                  <span>Retry</span>
                </button>
                <Link
                  href="/admin/tickets"
                  className="inline-flex min-h-control items-center justify-center gap-1.5 rounded-control border border-input bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors duration-fast hover:bg-accent hover:text-accent-foreground"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  <span>Back to tickets</span>
                </Link>
              </div>
            </section>
          )}

          {!ticket && !error && (
            <div aria-busy="true" className="space-y-6">
              <p role="status" className="sr-only">
                Loading ticket…
              </p>
              <div className="grid grid-cols-1 items-start gap-6 motion-safe:animate-pulse lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,0.95fr)]">
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border bg-card p-6">
                    <div className="h-4 w-44 rounded bg-muted" />
                    <div className="mt-3 h-8 w-3/4 rounded bg-muted" />
                    <div className="mt-4 flex gap-4">
                      <div className="h-4 w-36 rounded bg-muted" />
                      <div className="h-4 w-36 rounded bg-muted" />
                    </div>
                    <div className="mt-6 space-y-2.5 border-t border-border pt-5">
                      <div className="h-4 w-full rounded bg-muted" />
                      <div className="h-4 w-11/12 rounded bg-muted" />
                      <div className="h-4 w-2/3 rounded bg-muted" />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-6">
                    <div className="h-5 w-36 rounded bg-muted" />
                    <div className="mt-5 space-y-3">
                      <div className="h-24 rounded-xl border border-border bg-background/60" />
                      <div className="h-24 rounded-xl border border-border bg-background/60" />
                    </div>
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <div className="h-5 w-32 rounded bg-muted" />
                    <div className="mt-5 space-y-4">
                      <div className="h-11 rounded-control bg-muted" />
                      <div className="h-11 rounded-control bg-muted" />
                      <div className="h-11 rounded-control bg-muted" />
                    </div>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-5">
                    <div className="h-5 w-36 rounded bg-muted" />
                    <div className="mt-4 h-16 rounded-xl bg-muted/70" />
                    <div className="mt-4 space-y-3">
                      <div className="h-4 w-full rounded bg-muted" />
                      <div className="h-4 w-5/6 rounded bg-muted" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {ticket && (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,0.95fr)]">
              {/* Primary column: Request, Conversation, Reply Composer */}
              <div className="min-w-0 space-y-6">
                {/* Ticket header & original request */}
                <article
                  aria-labelledby="workspace-ticket-heading"
                  className="rounded-2xl border border-border bg-card text-card-foreground"
                >
                  <header className="border-b border-border p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-mono font-bold tabular-nums text-primary">
                        {ticket.ticket_number}
                      </span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-semibold text-foreground">
                        {ticket.service}
                      </span>
                    </div>

                    <h1
                      id="workspace-ticket-heading"
                      className="mt-2 break-words font-serif text-2xl font-bold leading-tight text-foreground sm:text-[1.75rem]"
                    >
                      {ticket.subject}
                    </h1>

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        <span>
                          Submitted{" "}
                          <time
                            dateTime={ticket.created_at}
                            title={formatFullDate(ticket.created_at)}
                            className="font-medium text-foreground tabular-nums"
                          >
                            {formatTicketDate(ticket.created_at)}
                          </time>
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Clock
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        <span>
                          Updated{" "}
                          <time
                            dateTime={ticket.updated_at}
                            title={formatFullDate(ticket.updated_at)}
                            className="font-medium text-foreground tabular-nums"
                          >
                            {formatTicketDate(ticket.updated_at)}
                          </time>
                        </span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <MessageSquareText
                          aria-hidden="true"
                          className="size-3.5 shrink-0"
                        />
                        <span>
                          {messageCount}{" "}
                          {messageCount === 1 ? "reply" : "replies"}
                        </span>
                      </span>
                    </div>
                  </header>

                  <section
                    aria-labelledby="original-request-heading"
                    className="space-y-4 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
                        >
                          {requesterInitials}
                        </span>
                        <div className="min-w-0">
                          <h2
                            id="original-request-heading"
                            className="text-sm font-bold text-foreground"
                          >
                            {ticket.full_name}
                          </h2>
                          <p className="truncate text-xs text-muted-foreground">
                            {ticket.email}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                        <FileText aria-hidden="true" className="size-3" />
                        Original request
                      </span>
                    </div>

                    <div className="rounded-xl border border-border/80 bg-background/70 p-4 sm:p-5">
                      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-base">
                        {ticket.description}
                      </p>
                    </div>

                    {files.submissionAttachments.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                          <Paperclip aria-hidden="true" className="size-3.5" />
                          <span>
                            Original attachments (
                            {files.submissionAttachments.length})
                          </span>
                        </div>
                        <AttachmentDownloadList
                          {...downloads}
                          attachments={files.submissionAttachments}
                          ariaLabel="Original attachments"
                        />
                      </div>
                    )}

                    {files.submissionAttachments.length === 0 && (
                      <AttachmentDownloadList
                        {...downloads}
                        attachments={files.submissionAttachments}
                        ariaLabel="Original attachments"
                      />
                    )}
                  </section>
                </article>

                {/* Conversation thread */}
                <section
                  aria-labelledby="workspace-conversation-heading"
                  className="rounded-2xl border border-border bg-card p-5 text-card-foreground sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                      >
                        <MessageSquareText className="size-4" />
                      </span>
                      <div>
                        <h2
                          id="workspace-conversation-heading"
                          className="font-serif text-lg font-bold leading-tight text-foreground"
                        >
                          Conversation
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Chronological thread · oldest messages first
                        </p>
                      </div>
                    </div>

                    <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold tabular-nums text-muted-foreground">
                      {messageCount}{" "}
                      {messageCount === 1 ? "message" : "messages"}
                    </span>
                  </div>

                  {!ticket.messages.length ? (
                    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                      <span
                        aria-hidden="true"
                        className="flex size-11 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
                      >
                        <Inbox className="size-5" />
                      </span>
                      <p className="mt-3 text-sm font-bold text-foreground">
                        No replies yet
                      </p>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                        Send a reply below to follow up with the requester or
                        request more details.
                      </p>
                    </div>
                  ) : (
                    <ol
                      aria-label="Ticket conversation"
                      className="mt-5 space-y-4"
                    >
                      {ticket.messages.map((message, index) => {
                        const isAdmin = message.sender_type === "admin";
                        const messageAttachments =
                          files.attachmentsByMessageId.get(message.id ?? "") ??
                          [];

                        return (
                          <li
                            key={message.id ?? index}
                            className={cn(
                              "rounded-xl border p-4 sm:p-5",
                              isAdmin
                                ? "border-primary/25 border-l-[3px] border-l-primary bg-accent/35"
                                : "border-border bg-muted/45",
                            )}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                                    isAdmin
                                      ? "bg-primary text-primary-foreground"
                                      : "border border-border bg-card text-foreground",
                                  )}
                                >
                                  {isAdmin ? (
                                    <Headset className="size-3.5" />
                                  ) : (
                                    requesterInitials
                                  )}
                                </span>
                                <strong className="text-sm font-bold text-foreground">
                                  {isAdmin
                                    ? "Support team"
                                    : ticket.full_name}
                                </strong>
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold",
                                    isAdmin
                                      ? "bg-primary/15 text-primary"
                                      : "border border-border bg-card text-muted-foreground",
                                  )}
                                >
                                  {isAdmin ? "Admin" : "Client"}
                                </span>
                              </div>

                              <time
                                dateTime={message.created_at}
                                title={formatFullDate(message.created_at)}
                                className="text-xs tabular-nums text-muted-foreground"
                              >
                                {formatTicketDate(message.created_at)}
                              </time>
                            </div>

                            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-base">
                              {message.body}
                            </p>

                            <AttachmentDownloadList
                              {...downloads}
                              variant="compact"
                              attachments={messageAttachments}
                              ariaLabel="Message attachments"
                              className="mt-3"
                            />
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </section>

                {/* Reply composer */}
                <ReplyComposer
                  busy={busy}
                  closed={ticket.status === "closed"}
                  runAction={runAction}
                  send={(body, file) => sendReply(number, body, file)}
                  refresh={async () => setTicket(await loadTicket(number))}
                />
              </div>

              {/* Supporting sidebar: Triage controls & Requester details */}
              <aside
                aria-label="Ticket triage and details"
                className="min-w-0 space-y-6 lg:sticky lg:top-6"
              >
                <TriageControls
                  ticket={ticket}
                  busy={busy}
                  save={(patch, report) =>
                    runAction(async () => {
                      const updated = await updateTicket(number, patch);
                      setTicket(
                        (current) => current && { ...current, ...updated },
                      );
                    }, report)
                  }
                />

                <section
                  aria-labelledby="workspace-details-heading"
                  className="rounded-2xl border border-border bg-card p-5 text-card-foreground"
                >
                  <div className="flex items-center gap-2.5 border-b border-border pb-4">
                    <span
                      aria-hidden="true"
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"
                    >
                      <UserRound className="size-4" />
                    </span>
                    <h2
                      id="workspace-details-heading"
                      className="font-serif text-base font-bold leading-tight text-foreground"
                    >
                      Requester & details
                    </h2>
                  </div>

                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-border bg-background/70 p-3.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-foreground"
                    >
                      {requesterInitials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-bold text-foreground">
                        {ticket.full_name}
                      </p>
                      <a
                        href={`mailto:${ticket.email}`}
                        className="helpdesk-link mt-0.5 inline-flex max-w-full items-center gap-1 break-all text-xs font-medium"
                      >
                        <Mail
                          aria-hidden="true"
                          className="size-3 shrink-0"
                        />
                        <span className="truncate">{ticket.email}</span>
                      </a>
                      <div className="mt-2">
                        <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                          {formatUserType(ticket.user_type)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Ticket ID
                      </dt>
                      <dd className="font-mono text-xs font-semibold tabular-nums text-foreground">
                        {ticket.ticket_number}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Category
                      </dt>
                      <dd className="text-right text-xs font-semibold text-foreground">
                        {ticket.service}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Submitted
                      </dt>
                      <dd className="text-right text-xs tabular-nums text-foreground">
                        {formatTicketDate(ticket.created_at)}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Last updated
                      </dt>
                      <dd className="text-right text-xs tabular-nums text-foreground">
                        {formatTicketDate(ticket.updated_at)}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="text-xs font-semibold text-muted-foreground">
                        Attachments
                      </dt>
                      <dd className="text-right text-xs font-semibold tabular-nums text-foreground">
                        {ticket.attachments.length}{" "}
                        {ticket.attachments.length === 1 ? "file" : "files"}
                      </dd>
                    </div>
                  </dl>
                </section>
              </aside>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
