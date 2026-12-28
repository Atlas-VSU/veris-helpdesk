import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Clock,
  Inbox,
  Sparkles,
  TicketCheck,
  TriangleAlert,
} from "lucide-react";
import {
  PRIORITY_CONFIG,
  STATUS_CONFIG,
} from "@/features/admin-tickets/constants/badges";
import { DashboardRefreshButton } from "@/features/admin/components/dashboard/DashboardRefreshButton";
import { DashboardTime } from "@/features/admin/components/dashboard/DashboardTime";
import type {
  AdminDashboardData,
  DashboardRecentTicket,
  TicketPriority,
  TicketStatus,
} from "@/features/admin/server/get-admin-dashboard-data";
import {
  DASHBOARD_STATUS_ORDER,
  getAdminTicketHref,
} from "@/features/admin/utils/dashboard";
import { cn } from "@/lib/utils";

const STATUS_ICONS: Record<TicketStatus, React.ElementType> = {
  new: Sparkles,
  open: Inbox,
  in_progress: Activity,
  waiting_for_client: Clock,
  resolved: CheckCircle2,
  closed: Archive,
};

function TicketStatusPill({ status }: { status: TicketStatus }) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        config.className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", config.dotClass)}
      />
      <span className="sr-only">Status: </span>
      {config.label}
    </span>
  );
}

function TicketPriorityPill({ priority }: { priority: TicketPriority }) {
  const config = PRIORITY_CONFIG[priority];
  // Differentiate Medium priority from New/Open status chips which share --accent fill.
  const priorityStyle =
    priority === "medium"
      ? "border border-input bg-card text-foreground"
      : config.className;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        priorityStyle,
      )}
    >
      <span className="sr-only">Priority: </span>
      {config.label}
    </span>
  );
}

function RecentTicketItem({ ticket }: { ticket: DashboardRecentTicket }) {
  const href = getAdminTicketHref(ticket.ticket_number) ?? "/admin/tickets";

  return (
    <li className="@container">
      <Link
        href={href}
        className="group block rounded-xl border border-transparent px-3 py-3.5 transition-colors duration-fast hover:border-border hover:bg-muted/60 focus-visible:bg-muted/60 sm:px-4"
      >
        <article className="flex flex-col gap-2.5 @md:flex-row @md:items-center @md:justify-between @md:gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-mono text-xs font-semibold tabular-nums text-primary">
                {ticket.ticket_number}
              </span>
              <span aria-hidden="true" className="text-muted-foreground/50">
                &middot;
              </span>
              <span className="text-xs text-muted-foreground">
                {ticket.service}
              </span>
            </div>

            <h3 className="truncate text-sm font-semibold text-foreground transition-colors duration-fast group-hover:text-primary">
              {ticket.subject}
            </h3>

            <p className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
              <span className="truncate">{ticket.full_name}</span>
              <span
                aria-hidden="true"
                className="hidden text-muted-foreground/50 sm:inline"
              >
                &middot;
              </span>
              <DashboardTime dateTime={ticket.created_at} />
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <TicketPriorityPill priority={ticket.priority} />
            <TicketStatusPill status={ticket.status} />
            <ArrowRight
              aria-hidden="true"
              className="hidden size-4 text-muted-foreground transition-transform duration-fast group-hover:translate-x-0.5 group-hover:text-primary @md:inline-block"
            />
          </div>
        </article>
      </Link>
    </li>
  );
}

export function TicketOverviewContent({ data }: { data: AdminDashboardData }) {
  const { totalTickets, urgentTickets, statusCounts, recentTickets } = data;
  const completedCount = statusCounts.resolved + statusCounts.closed;
  const activeCount = Math.max(0, totalTickets - completedCount);
  const hasUrgent = urgentTickets > 0;

  return (
    <div className="space-y-6">
      {/* Primary KPI metrics */}
      <section aria-labelledby="ticket-summary-heading">
        <h2 id="ticket-summary-heading" className="sr-only">
          Ticket summary
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-paper border border-border bg-card p-5 text-card-foreground">
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  Total tickets
                </p>
                <p
                  data-testid="metric-total-tickets"
                  className="mt-2 text-3xl font-bold tracking-tight tabular-nums text-foreground"
                >
                  {totalTickets}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--gold)]/30 text-foreground"
              >
                <TicketCheck className="size-5" />
              </span>
            </header>
            <p className="mt-3 text-xs text-muted-foreground tabular-nums">
              {totalTickets === 0
                ? "No tickets submitted yet"
                : `${activeCount} active · ${completedCount} resolved or closed`}
            </p>
          </article>

          <article
            className={cn(
              "rounded-paper border bg-card p-5 text-card-foreground",
              hasUrgent ? "border-destructive/45" : "border-border",
            )}
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-muted-foreground">
                  Urgent tickets
                </p>
                <p
                  data-testid="metric-urgent-tickets"
                  className={cn(
                    "mt-2 text-3xl font-bold tracking-tight tabular-nums",
                    hasUrgent ? "text-destructive" : "text-foreground",
                  )}
                >
                  {urgentTickets}
                </p>
              </div>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-full",
                  hasUrgent
                    ? "bg-destructive text-destructive-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <AlertTriangle className="size-5" />
              </span>
            </header>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              {hasUrgent ? (
                <>
                  <span className="font-semibold text-foreground">
                    Needs immediate attention
                  </span>
                  <Link
                    href="/admin/tickets"
                    className="helpdesk-link inline-flex items-center gap-1 font-semibold"
                  >
                    Review tickets
                    <ArrowRight aria-hidden="true" className="size-3" />
                  </Link>
                </>
              ) : (
                <span>No urgent tickets right now</span>
              )}
            </div>
          </article>
        </div>
      </section>

      {/* Counts by status */}
      <section
        aria-labelledby="status-breakdown-heading"
        className="rounded-paper border border-border bg-card p-5 text-card-foreground"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="status-breakdown-heading"
            className="text-lg font-bold text-foreground"
          >
            Counts by status
          </h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {totalTickets} total across {DASHBOARD_STATUS_ORDER.length} statuses
          </p>
        </div>

        <ul
          role="list"
          className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3"
        >
          {DASHBOARD_STATUS_ORDER.map((item) => {
            const count = statusCounts[item.status] ?? 0;
            const share =
              totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0;
            const Icon = STATUS_ICONS[item.status];

            return (
              <li
                key={item.status}
                data-status={item.status}
                className="rounded-xl border border-border bg-background/70 p-3 sm:p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold text-foreground">
                    <span
                      aria-hidden="true"
                      className={cn("size-2 shrink-0 rounded-full", item.barClass)}
                    />
                    <Icon
                      aria-hidden="true"
                      className="hidden size-3.5 shrink-0 text-muted-foreground sm:inline-block"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span
                    data-testid={`status-count-${item.status}`}
                    className="text-lg font-bold tabular-nums text-foreground"
                  >
                    {count}
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-normal",
                      item.barClass,
                    )}
                    style={{ width: `${share}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="hidden truncate sm:inline">
                    {item.description}
                  </span>
                  <span className="tabular-nums sm:shrink-0">{share}%</span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Recent tickets */}
      <section
        aria-labelledby="recent-tickets-heading"
        className="rounded-paper border border-border bg-card p-5 text-card-foreground"
      >
        <div className="border-b border-border pb-4">
          <h2
            id="recent-tickets-heading"
            className="text-lg font-bold text-foreground"
          >
            Recent tickets
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {recentTickets.length === 0
              ? "Latest 5 submitted tickets."
              : `Showing latest ${recentTickets.length} of ${totalTickets} tickets.`}
          </p>
        </div>

        {recentTickets.length === 0 ? (
          <div
            data-testid="recent-tickets-empty"
            className="flex flex-col items-center justify-center px-4 py-10 text-center"
          >
            <span
              aria-hidden="true"
              className="flex size-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground"
            >
              <Inbox className="size-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-foreground">
              No tickets submitted yet
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              New client requests will appear here automatically as soon as they
              are submitted.
            </p>
          </div>
        ) : (
          <ol
            role="list"
            className="mt-3 divide-y divide-border/70"
            aria-label="Newest support tickets"
          >
            {recentTickets.map((ticket) => (
              <RecentTicketItem key={ticket.id} ticket={ticket} />
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

export function TicketOverviewErrorState() {
  return (
    <section
      role="alert"
      data-testid="ticket-overview-error"
      className="rounded-paper border border-destructive/45 bg-card p-6 text-card-foreground"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-destructive text-destructive-foreground"
          >
            <TriangleAlert className="size-5" />
          </span>
          <div>
            <h2 className="text-lg font-bold text-foreground">
              Couldn&apos;t load ticket data
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ticket totals, status counts, and recent submissions are
              temporarily unavailable. Try again in a moment.
            </p>
          </div>
        </div>

        <DashboardRefreshButton
          label="Try again"
          pendingLabel="Retrying..."
          variant="default"
          syncInbox={false}
        />
      </div>
    </section>
  );
}

export function TicketOverviewSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <progress className="sr-only" aria-label="Loading ticket data" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 motion-safe:animate-pulse">
        <div className="h-32 rounded-paper border border-border bg-card p-5">
          <div className="h-4 w-24 rounded bg-muted" />
          <div className="mt-3 h-9 w-16 rounded bg-muted" />
          <div className="mt-4 h-3 w-40 rounded bg-muted" />
        </div>
        <div className="h-32 rounded-paper border border-border bg-card p-5">
          <div className="h-4 w-28 rounded bg-muted" />
          <div className="mt-3 h-9 w-16 rounded bg-muted" />
          <div className="mt-4 h-3 w-36 rounded bg-muted" />
        </div>
      </div>

      <div className="rounded-paper border border-border bg-card p-5 motion-safe:animate-pulse">
        <div className="h-5 w-36 rounded bg-muted" />
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="h-20 rounded-xl border border-border bg-background/70 p-3.5"
            >
              <div className="flex items-center justify-between">
                <div className="h-3.5 w-20 rounded bg-muted" />
                <div className="h-5 w-8 rounded bg-muted" />
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-muted" />
              <div className="mt-2 h-3 w-28 rounded bg-muted" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-paper border border-border bg-card p-5 motion-safe:animate-pulse">
        <div className="h-5 w-32 rounded bg-muted" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-16 rounded-xl border border-border/60 bg-background/60 p-3.5"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
