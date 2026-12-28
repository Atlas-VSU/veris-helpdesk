"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { clientReplyInputSchema } from "@/features/tickets/schemas/reply";
import { sendClientReply, TicketReplyError } from "../services/ticket-reply-api";
import { TicketDetailRequestError } from "../services/ticket-detail-api";

export function TicketReplyForm({ ticketNumber, closed, onSent }: {
  ticketNumber: string;
  closed: boolean;
  onSent: () => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [pendingAction, setPendingAction] = useState<"send" | "refresh" | null>(null);
  const busy = pendingAction !== null;
  const [feedback, setFeedback] = useState("");
  const [expired, setExpired] = useState(false);
  const inFlight = useRef(false);
  const pendingReply = useRef<{ body: string; id: string } | null>(null);

  async function refreshConversation(saved = false) {
    try {
      await onSent();
      setExpired(false);
      setFeedback(saved ? "Reply sent." : "Conversation refreshed.");
    } catch (error) {
      const unauthorized = error instanceof TicketDetailRequestError && error.kind === "unauthorized";
      setExpired(unauthorized);
      setFeedback(`${saved ? "Reply sent. " : ""}${unauthorized
        ? "Your session has expired. Verify your email in a new tab, then refresh the conversation here."
        : "The conversation could not refresh. Try Refresh conversation again."}`);
    }
  }

  async function refresh() {
    if (inFlight.current) return;
    inFlight.current = true;
    setPendingAction("refresh");
    try { await refreshConversation(); }
    finally { inFlight.current = false; setPendingAction(null); }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || closed) return;
    const result = clientReplyInputSchema.safeParse({ body: draft });
    if (!result.success) {
      setFeedback(result.error.issues[0].message);
      return;
    }
    inFlight.current = true;
    setPendingAction("send");
    setExpired(false);
    setFeedback("");
    try {
      if (pendingReply.current?.body !== result.data.body) {
        pendingReply.current = { body: result.data.body, id: crypto.randomUUID() };
      }
      await sendClientReply(ticketNumber, result.data.body, pendingReply.current.id);
      pendingReply.current = null;
      setDraft("");
      setFeedback("Reply sent.");
      await refreshConversation(true);
    } catch (error) {
      setExpired(error instanceof TicketReplyError && error.status === 401);
      setFeedback(error instanceof Error ? error.message : "Unable to send your reply. Your draft is still here.");
    } finally {
      inFlight.current = false;
      setPendingAction(null);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-paper border border-border bg-card p-5 sm:p-7" aria-busy={busy}>
      <label htmlFor="ticket-reply" className="font-semibold">Reply to support</label>
      <Textarea id="ticket-reply" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={busy || closed} rows={5} aria-describedby="reply-feedback" />
      {closed && <p>This ticket is closed and cannot receive replies.</p>}
      <p id="reply-feedback" role="status" className="text-sm">{feedback}</p>
      {expired && <Link href="/verify" target="_blank" rel="noopener noreferrer" className="block underline">Verify email in a new tab</Link>}
      <Button className="max-sm:min-h-11 max-sm:w-full" type="submit" disabled={busy || closed || !draft.trim()}>{pendingAction === "send" ? "Sending…" : "Send reply"}</Button>
      <Button className="max-sm:min-h-11 max-sm:w-full" type="button" variant="outline" disabled={busy} onClick={refresh}>{pendingAction === "refresh" ? "Refreshing…" : "Refresh conversation"}</Button>
    </form>
  );
}
