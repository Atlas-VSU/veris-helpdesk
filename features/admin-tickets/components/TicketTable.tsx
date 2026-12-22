// features/admin-tickets/components/TicketTable.tsx

"use client";

import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TicketRow } from "./TicketRow";
import type { TicketTableProps } from "../types/props";

export function TicketTable({ tickets }: TicketTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60 border-b border-border">
            <TableHead className="px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              ID
            </TableHead>
            <TableHead className="px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Client
            </TableHead>
            <TableHead className="w-1/3 px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Subject
            </TableHead>
            <TableHead className="px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Priority
            </TableHead>
            <TableHead className="hidden px-3 text-xs font-bold uppercase tracking-wider text-muted-foreground lg:table-cell">
              Service
            </TableHead>
            <TableHead className="pr-6 text-right text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Updated
            </TableHead>
            <TableHead className="w-12 pr-4">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.length === 0 ? (
            <TableRow>
              <td
                colSpan={8}
                className="py-16 text-center text-sm text-muted-foreground"
              >
                No tickets found.
              </td>
            </TableRow>
          ) : (
            tickets.map((ticket) => (
              <TicketRow key={ticket.id} ticket={ticket} />
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
