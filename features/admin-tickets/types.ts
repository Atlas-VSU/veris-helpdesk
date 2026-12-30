// features/admin-tickets/types.ts
// Domain and component types for the admin tickets feature.
// Ticket and TicketStatus/TicketPriority align with openapi.yaml schemas.

import type { TicketStatus, TicketPriority, Ticket } from "@/types/database";
import type { SERVICE_OPTIONS } from "@/features/tickets/service-options";

export type { Ticket, TicketStatus, TicketPriority };
export type TicketService = (typeof SERVICE_OPTIONS)[number];

export type AdminTicketListItem = Ticket & {
  has_unread?: boolean;
};

/** Query params accepted by GET /api/admin/tickets */
export type AdminTicketsQuery = {
  status?: TicketStatus;
  priority?: TicketPriority;
  service?: TicketService;
  q?: string;
  page?: number;
  pageSize?: number;
};

/** Paginated response shape from GET /api/admin/tickets */
export type AdminTicketsResponse = {
  data: AdminTicketListItem[];
  page: number;
  pageSize: number;
  total: number;
};

export * from "./types/props";
