"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function TicketReplyForm({ ticketNumber, closed, onSent }: {
  ticketNumber: string;
  closed: boolean;
  onSent: () => Promise<void>;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [expired, setExpired] = useState(false);
  const inFlight = useRef(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || closed) return;
    const body = draft.trim();
    if (!body || body.length > 5000) {
      setFeedback("Reply must contain 1 to 5,000 characters after trimming.");
      return;
    }
    inFlight.current = true;
    setSending(true);
    setExpired(false);
    setFeedback("");
    try {
      const response = await fetch(`/api/tickets/${encodeURIComponent(ticketNumber)}/messages`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (response.status !== 201) {
        const payload = await response.json().catch(() => null);
        setExpired(response.status === 401);
        setFeedback(response.status === 401 ? "Your session has expired. Verify your email to continue."
          : response.status === 405 ? "Replies are not available yet. Your draft has been kept."
          : response.status === 404 ? "This ticket or its reply service is unavailable. Your draft has been kept."
          : response.status === 429 ? "Too many replies. Please wait before trying again."
          : response.status === 400 && typeof payload?.error === "string" ? payload.error
          : "We couldn't send your reply. Your draft has been kept.");
        return;
      }
      setDraft("");
      setFeedback("Reply sent.");
      try {
        await onSent();
      } catch {
        setFeedback("Reply sent, but the conversation could not refresh. Reload the page to see it.");
      }
    } catch {
      setFeedback("We couldn't confirm whether your reply was saved. Your draft has been kept; reload the conversation before sending again.");
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-3xl border border-border bg-card p-5 sm:p-7" aria-busy={sending}>
      <label htmlFor="ticket-reply" className="font-semibold">Reply to support</label>
      <Textarea id="ticket-reply" value={draft} onChange={(event) => setDraft(event.target.value)} disabled={sending || closed} rows={5} aria-describedby="reply-feedback" />
      {closed && <p>This ticket is closed and cannot receive replies.</p>}
      <p id="reply-feedback" role="status" className="text-sm">{feedback}</p>
      {expired && <Link href="/verify" className="block underline">Verify email</Link>}
      <Button type="submit" disabled={sending || closed || !draft.trim()}>{sending ? "Sending…" : "Send reply"}</Button>
    </form>
  );
}
