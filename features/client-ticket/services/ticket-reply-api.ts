import { clientReplyInputSchema } from "@/features/tickets/schemas/reply";

export class TicketReplyError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "TicketReplyError";
  }
}

export async function sendClientReply(ticketNumber: string, body: string, requestId?: string): Promise<void> {
  const input = clientReplyInputSchema.parse({ body });
  let response: Response;
  try {
    response = await fetch(`/api/tickets/${encodeURIComponent(ticketNumber)}/messages`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(requestId ? { "Idempotency-Key": requestId } : {}) },
      body: JSON.stringify(input),
    });
  } catch {
    throw new TicketReplyError("We couldn't confirm whether your reply was saved. Refresh the conversation below before sending again. Your draft is still here.");
  }
  // A 201 confirms persistence even if the response body cannot be read.
  if (response.status === 201) return;
  const payload = await response.json().catch(() => null);
  const message = response.status === 401
    ? "Your session has expired. Verify your email in a new tab, then return here. Your draft is still here."
    : response.status === 404 ? "This ticket is unavailable. Your draft is still here."
    : response.status === 429 ? "Too many replies. Please wait before trying again."
    : response.status === 400 && typeof payload?.error === "string" ? payload.error
    : "We couldn't confirm whether your reply was saved. Refresh the conversation below before sending again. Your draft is still here.";
  throw new TicketReplyError(message, response.status);
}
