// features/admin-tickets/components/TicketRow.tsx
// A single row in the admin ticket table.
// Receives a Ticket and renders all columns per the prototype.

"use client";

import Link from "next/link";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";
import { TicketRowActions } from "./TicketRowActions";
import { initials, formatRelativeTime, formatFullDate } from "../utils/format";
import type { TicketRowProps } from "../types/props";

export function TicketRow({ ticket }: TicketRowProps) {
  const timeAgo = formatRelativeTime(ticket.updated_at);
  const fullDate = formatFullDate(ticket.updated_at);
  const avatarLetters = initials(ticket.full_name);

  return (
    <tr className="group/row border-b border-border transition-colors duration-fast hover:bg-muted/50 @max-4xl:relative @max-4xl:flex @max-4xl:flex-wrap @max-4xl:items-center @max-4xl:gap-2 @max-4xl:p-4 @max-4xl:[&>td]:p-0">
      {/* Ticket Number */}
      <td className="py-4 px-3 align-middle @max-4xl:order-1">
        <span className="font-mono text-xs text-muted-foreground">
          {ticket.ticket_number}
        </span>
      </td>

      {/* Client */}
      <td className="py-4 px-3 align-middle @max-4xl:order-4 @max-4xl:w-full">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground text-xs font-semibold"
          >
            {avatarLetters}
          </span>
          <div className="min-w-0 @4xl:max-w-48">
            <p className="text-sm font-semibold text-foreground leading-none truncate">
              {ticket.full_name}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground truncate">
              {ticket.email}
            </p>
          </div>
        </div>
      </td>

      {/* Subject */}
      <td className="py-4 px-3 align-middle w-1/3 @max-4xl:order-3 @max-4xl:w-full">
        <Link
          href={`/admin/tickets/${ticket.ticket_number}`}
          className="block group-hover/row:text-primary transition-colors duration-fast [overflow-wrap:anywhere] @max-4xl:min-h-11 @max-4xl:after:absolute @max-4xl:after:inset-0 @max-4xl:focus-visible:after:inset-ring-2 @max-4xl:focus-visible:after:inset-ring-ring"
        >
          <p className="text-sm font-semibold text-foreground line-clamp-1 group-hover/row:text-primary transition-colors @max-4xl:line-clamp-2 @max-4xl:text-base">
            {ticket.subject}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
            {ticket.description}
          </p>
        </Link>
      </td>

      {/* Status */}
      <td className="py-4 px-3 align-middle @max-4xl:order-5">
        <StatusBadge status={ticket.status} />
      </td>

      {/* Priority */}
      <td className="py-4 px-3 align-middle @max-4xl:order-5">
        <PriorityBadge priority={ticket.priority} />
      </td>

      {/* Service */}
      <td className="py-4 px-3 align-middle hidden @4xl:table-cell">
        <span className="text-xs text-muted-foreground">{ticket.service}</span>
      </td>

      {/* Updated */}
      <td className="py-4 px-3 align-middle text-right pr-6 @max-4xl:order-2 @max-4xl:ml-auto">
        <time
          dateTime={ticket.updated_at}
          className="text-xs text-muted-foreground whitespace-nowrap"
          title={fullDate}
        >
          {timeAgo}
        </time>
      </td>

      {/* Actions */}
      <td className="hidden w-12 py-4 pr-4 align-middle text-right @4xl:table-cell">
        <TicketRowActions ticketNumber={ticket.ticket_number} />
      </td>
    </tr>
  );
}
