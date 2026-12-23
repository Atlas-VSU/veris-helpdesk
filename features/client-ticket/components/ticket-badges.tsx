import type {
  ClientTicketPriority,
  ClientTicketStatus,
} from "@/features/client-ticket/schemas/ticket-detail";
import { cn } from "@/lib/utils";
import { statusLabels } from "@/features/tickets/utils/ticket-list";

const statusConfig: Record<
  ClientTicketStatus,
  { className: string; dotClassName: string }
> = {
  new: {
    className: "bg-accent text-accent-foreground",
    dotClassName: "bg-accent-foreground",
  },
  open: {
    className: "bg-status-open text-status-open-foreground",
    dotClassName: "bg-status-open-foreground",
  },
  in_progress: {
    className: "bg-status-in-progress text-status-in-progress-foreground",
    dotClassName: "bg-status-in-progress-foreground",
  },
  waiting_for_client: {
    className: "bg-status-awaiting-reply text-status-awaiting-reply-foreground",
    dotClassName: "bg-status-awaiting-reply-foreground",
  },
  resolved: {
    className: "bg-status-resolved text-status-resolved-foreground",
    dotClassName: "bg-status-resolved-foreground",
  },
  closed: {
    className: "bg-status-closed text-status-closed-foreground",
    dotClassName: "bg-status-closed-foreground",
  },
};

const priorityConfig: Record<
  ClientTicketPriority,
  { label: string; className: string; dotClassName?: string }
> = {
  low: {
    label: "Low priority",
    className: "bg-[var(--blue)]/10 text-[var(--blue)]",
  },
  medium: {
    label: "Medium priority",
    className: "bg-primary/10 text-primary",
  },
  high: {
    label: "High priority",
    className: "bg-[var(--red)]/15 text-foreground",
    dotClassName: "bg-[var(--red)]",
  },
  urgent: {
    label: "Urgent priority",
    className: "bg-priority-urgent text-priority-urgent-foreground",
  },
};

type TicketStatusBadgeProps = {
  status: ClientTicketStatus;
};

export function TicketStatusBadge({ status }: TicketStatusBadgeProps) {
  const config = statusConfig[status];
  const label = statusLabels[status];

  return (
    <span
      aria-label={`Status: ${label}`}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap",
        config.className,
      )}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", config.dotClassName)} />
      {label}
    </span>
  );
}

type TicketPriorityBadgeProps = {
  priority: ClientTicketPriority;
  className?: string;
};

export function TicketPriorityBadge({ priority, className }: TicketPriorityBadgeProps) {
  const config = priorityConfig[priority];

  return (
    <span
      aria-label={`Priority: ${config.label}`}
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap",
        config.className,
        className,
      )}
    >
      {config.dotClassName && (
        <span aria-hidden="true" className={cn("mr-1.5 size-1.5 rounded-full", config.dotClassName)} />
      )}
      {config.label}
    </span>
  );
}
