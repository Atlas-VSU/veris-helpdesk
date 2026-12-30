// features/admin-tickets/components/TicketRow.tsx
// A single row in the admin ticket table.
// Receives a Ticket and renders all columns per the prototype.

"use client";

import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { TicketRowActions } from "./TicketRowActions";
import { cn } from "@/lib/utils";
import { initials, formatRelativeTime, formatFullDate } from "../utils/format";
import type { TicketRowProps } from "../types/props";

export function TicketRow({ ticket, isSelected, onSelectChange }: TicketRowProps) {
  const timeAgo = formatRelativeTime(ticket.updated_at);
  const fullDate = formatFullDate(ticket.updated_at);
  const avatarLetters = initials(ticket.full_name);
  const isUnread = Boolean(ticket.has_unread);

  return (
    <tr
      data-unread={isUnread ? "true" : "false"}
      className={cn(
        "group/row border-b border-border transition-colors duration-fast",
        isSelected
          ? "bg-accent/40"
          : isUnread
            ? "bg-accent/25 hover:bg-accent/40"
            : "bg-card hover:bg-muted/50",
      )}
    >
      {/* Checkbox */}
      {/* <td className="py-4 pl-4 pr-2 align-middle w-12">
        <Checkbox
          id={`select-${ticket.id}`}
          checked={isSelected}
          onCheckedChange={(v) => onSelectChange(Boolean(v))}
          aria-label={`Select ticket ${ticket.ticket_number}`}
          className="border-border data-checked:bg-primary data-checked:text-primary-foreground"
        />
      </td> */}

      {/* Ticket Number */}
      <td
        className={cn(
          "border-l-[3px] py-4 px-3 align-middle",
          isUnread ? "border-l-primary" : "border-l-transparent",
        )}
      >
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "font-mono text-xs tabular-nums",
              isUnread
                ? "font-bold text-primary"
                : "font-normal text-muted-foreground",
            )}
          >
            {ticket.ticket_number}
          </span>
        </div>
      </td>

      {/* Client */}
      <td className="py-4 px-3 align-middle">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              isUnread
                ? "bg-primary text-primary-foreground"
                : "bg-accent text-accent-foreground",
            )}
          >
            {avatarLetters}
          </span>
          <div className="min-w-0">
            <p
              className={cn(
                "truncate text-sm leading-none",
                isUnread
                  ? "font-bold text-foreground"
                  : "font-medium text-foreground",
              )}
            >
              {ticket.full_name}
            </p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {ticket.email}
            </p>
          </div>
        </div>
      </td>

      {/* Subject */}
      <td className="w-1/3 py-4 px-3 align-middle">
        <Link
          href={`/admin/tickets/${ticket.ticket_number}`}
          className="block transition-colors duration-fast group-hover/row:text-primary"
        >
          <div className="flex items-center gap-2">
            <p
              className={cn(
                "line-clamp-1 text-sm transition-colors duration-fast group-hover/row:text-primary",
                isUnread
                  ? "font-bold text-foreground"
                  : "font-normal text-muted-foreground",
              )}
            >
              {ticket.subject}
            </p>
            {isUnread && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-primary-foreground"
                />
                Unread
              </span>
            )}
          </div>
          <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
            {ticket.description}
          </p>
        </Link>
      </td>

      {/* Status */}
      <td className="py-4 px-3 align-middle">
        <StatusBadge status={ticket.status} />
      </td>

      {/* Priority */}
      <td className="py-4 px-3 align-middle">
        <PriorityBadge priority={ticket.priority} />
      </td>

      {/* Service */}
      <td className="hidden py-4 px-3 align-middle lg:table-cell">
        <span className="text-xs text-muted-foreground">{ticket.service}</span>
      </td>

      {/* Updated */}
      <td className="py-4 px-3 pr-6 text-right align-middle">
        <time
          dateTime={ticket.updated_at}
          className={cn(
            "whitespace-nowrap text-xs tabular-nums",
            isUnread
              ? "font-semibold text-foreground"
              : "text-muted-foreground",
          )}
          title={fullDate}
        >
          {timeAgo}
        </time>
      </td>

      {/* Actions */}
      <td className="w-12 py-4 pr-4 text-right align-middle">
        <TicketRowActions ticketNumber={ticket.ticket_number} />
      </td>
    </tr>
  );
}
