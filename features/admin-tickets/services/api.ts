// features/admin-tickets/services/api.ts
// API service functions for the admin tickets feature.

import { z } from "zod";
import { ticketListSchema } from "@/features/client-ticket/schemas/ticket-detail";
import type { AdminTicketsQuery, AdminTicketsResponse } from "../types";

const ticketPageSchema = z.object({
  data: ticketListSchema,
  page: z.number().int().positive(),
  pageSize: z.number().int().min(1).max(50),
  total: z.number().int().nonnegative(),
}).refine(({ data, page, pageSize, total }) => {
  const remaining = Math.max(0, total - (page - 1) * pageSize);
  return data.length === Math.min(pageSize, remaining);
});

export class AdminTicketsApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminTicketsApiError";
    this.status = status;
  }
}

/**
 * Fetch admin tickets from the API.
 * All params are optional; only those explicitly provided are forwarded.
 */
export async function fetchAdminTickets(
  query: AdminTicketsQuery = {},
  signal?: AbortSignal,
): Promise<AdminTicketsResponse> {
  const params = new URLSearchParams();

  if (query.status) params.set("status", query.status);
  if (query.priority) params.set("priority", query.priority);
  if (query.service) params.set("service", query.service);
  if (query.q) params.set("q", query.q);
  if (query.page != null) params.set("page", String(query.page));
  if (query.pageSize != null) params.set("pageSize", String(query.pageSize));

  const qs = params.toString();
  const url = `/api/admin/tickets${qs ? `?${qs}` : ""}`;

  const res = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    const message =
      body !== null &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string" &&
      body.error.trim().length > 0
        ? body.error.trim()
        : `Unable to load tickets (HTTP ${res.status})`;
    throw new AdminTicketsApiError(message, res.status);
  }

  const result = ticketPageSchema.safeParse(await res.json());
  if (!result.success) {
    throw new AdminTicketsApiError("Invalid ticket list response. Please try again.", res.status);
  }
  return result.data;
}
