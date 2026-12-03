import { ticketNumberSchema } from "@/features/tickets/schemas/ticket";
import type { TicketStatus } from "@/types/database";

export const ADMIN_DASHBOARD_REFRESH_EVENT = "admin-dashboard:refresh";

export type NotificationKind = "new_ticket" | "client_reply" | "general";

export interface DashboardStatusMeta {
  status: TicketStatus;
  label: string;
  description: string;
  barClass: string;
}

export const DASHBOARD_STATUS_ORDER: readonly DashboardStatusMeta[] = [
  {
    status: "new",
    label: "New",
    description: "Awaiting triage",
    barClass: "bg-secondary",
  },
  {
    status: "open",
    label: "Open",
    description: "Queued for triage",
    barClass: "bg-foreground/75",
  },
  {
    status: "in_progress",
    label: "In Progress",
    description: "Actively worked on",
    barClass: "bg-primary",
  },
  {
    status: "waiting_for_client",
    label: "Awaiting Reply",
    description: "Pending client info",
    barClass: "bg-warning",
  },
  {
    status: "resolved",
    label: "Resolved",
    description: "Solution provided",
    barClass: "bg-success",
  },
  {
    status: "closed",
    label: "Closed",
    description: "Archived tickets",
    barClass: "bg-muted-foreground/50",
  },
];

const dashboardDateFormatter = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

export function formatDashboardDate(isoString: string): string {
  const date = new Date(isoString);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : dashboardDateFormatter.format(date);
}

export function inferNotificationKind(message: string): NotificationKind {
  const trimmed = message.trim();
  if (/^new ticket\b/i.test(trimmed)) {
    return "new_ticket";
  }
  if (/^client replied\b/i.test(trimmed)) {
    return "client_reply";
  }
  return "general";
}

export function getAdminTicketHref(ticketNumber: string | null): string | null {
  if (!ticketNumber) return null;
  const parsed = ticketNumberSchema.safeParse(ticketNumber);
  if (!parsed.success) return null;
  return `/admin/tickets/${encodeURIComponent(parsed.data)}`;
}
