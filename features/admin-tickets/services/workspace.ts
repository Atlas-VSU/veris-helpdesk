import { clientTicketDetailResponseSchema } from "@/features/client-ticket/schemas/ticket-detail";

export class WorkspaceError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

async function request(number: string, options: RequestInit = {}, suffix = "") {
  const response = await fetch(`/api/admin/tickets/${encodeURIComponent(number)}${suffix}`, {
    credentials: "same-origin", cache: "no-store", ...options,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new WorkspaceError(response.status, payload?.error ?? "The request failed.");
  }
  return response;
}

export async function loadTicket(number: string, signal?: AbortSignal) {
  const response = await request(number, { signal });
  return clientTicketDetailResponseSchema.parse(await response.json()).data;
}
