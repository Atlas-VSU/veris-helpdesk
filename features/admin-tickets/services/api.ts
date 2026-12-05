// features/admin-tickets/services/api.ts
// API service functions for the admin tickets feature.

import type { AdminTicketsQuery, AdminTicketsResponse } from "../types";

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

  return res.json() as Promise<AdminTicketsResponse>;
}
