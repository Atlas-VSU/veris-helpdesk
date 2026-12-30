import { clientTicketDetailResponseSchema } from "@/features/client-ticket/schemas/ticket-detail";
import {
  ticketNotificationsReadResponseSchema,
  type TicketNotificationsReadState,
} from "@/features/admin/schemas/notification";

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

export type Triage = Pick<import("@/types/database").Ticket, "service" | "priority" | "status">;

export async function updateTicket(number: string, patch: Partial<Triage>): Promise<Triage> {
  const response = await request(number, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch),
  });
  const { service, status, priority } = (await response.json()).data;
  return { service, status, priority };
}

export async function sendReply(number: string, body: string, file: File | null) {
  const form = new FormData();
  form.set("body", body);
  if (file) form.set("attachment", file);
  await request(number, { method: "POST", body: form }, "/messages");
}

export async function updateTicketNotificationsRead(
  number: string,
  isRead: boolean,
  signal?: AbortSignal,
): Promise<TicketNotificationsReadState> {
  const response = await request(
    number,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_read: isRead }),
      signal,
    },
    "/notifications",
  );
  return ticketNotificationsReadResponseSchema.parse(await response.json()).data;
}