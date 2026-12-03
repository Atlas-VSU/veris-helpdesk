"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ClientTicketDetail } from "@/features/client-ticket/schemas/ticket-detail";
import { loadTicket, sendReply, updateTicket, WorkspaceError } from "../services/workspace";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";

import { AttachmentDownloadList, groupTicketAttachments } from "@/features/ticket-attachments";

import { ReplyComposer } from "./ReplyComposer";
import { TriageControls } from "./TriageControls";

export function TicketWorkspace({ number }: { number: string }) {
  const router = useRouter();
  const [ticket, setTicket] = useState<ClientTicketDetail | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const [busy, setBusy] = useState(false);
  async function runAction(action: () => Promise<void>, report: (message: string) => void) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try { await action(); }
    catch (cause) {
      if (cause instanceof WorkspaceError && cause.status === 401) router.replace("/admin/login");
      else report(cause instanceof Error ? cause.message : "The request failed.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    const controller = new AbortController();
    loadTicket(number, controller.signal).then(data => {
      if (!controller.signal.aborted) setTicket(data);
    }).catch(cause => {
      if (controller.signal.aborted) return;
      if (cause instanceof WorkspaceError && cause.status === 401) router.replace("/admin/login");
      else setError(cause instanceof WorkspaceError ? cause.message : "Unable to load this ticket.");
    });
    return () => controller.abort();
  }, [number, attempt, router]);

  const files = groupTicketAttachments(ticket?.attachments ?? []);
  const downloads = { audience: "admin" as const, onUnauthorized: () => router.replace("/admin/login") };
  return <main className="mx-auto max-w-5xl space-y-6 p-6">
    <Link href="/admin/tickets" className="text-sm underline">Back to tickets</Link>
    {error && <div role="alert">{error} <button className="underline" onClick={() => { setError(""); setAttempt(n => n + 1); }}>Retry</button></div>}
    {!ticket && !error && <p role="status">Loading ticket…</p>}
    {ticket && <>
      <header className="space-y-2">
        <p className="text-sm text-muted-foreground">{ticket.ticket_number} · {ticket.service}</p>
        <h1 className="break-words text-3xl font-semibold">{ticket.subject}</h1>
        <div className="flex gap-2"><StatusBadge status={ticket.status} /><PriorityBadge priority={ticket.priority} /></div>
      </header>
      <section className="space-y-2 rounded-lg border p-5">
        <h2 className="font-semibold">Original request</h2>
        <p className="break-words text-sm">{ticket.full_name} · {ticket.email}</p>
        <p className="whitespace-pre-wrap break-words">{ticket.description}</p>
        <AttachmentDownloadList {...downloads} attachments={files.submissionAttachments} ariaLabel="Original attachments" />
      </section>
      <TriageControls ticket={ticket} busy={busy} save={(patch, report) => runAction(async () => {
        const updated = await updateTicket(number, patch);
        setTicket(current => current && { ...current, ...updated });
      }, report)} />
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Conversation</h2>
        {!ticket.messages.length && <p className="text-muted-foreground">No replies yet.</p>}
        <ol className="space-y-3">{ticket.messages.map((message, index) =>
          <li key={message.id ?? index} className="space-y-2 rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <strong>{message.sender_type === "admin" ? "Support team" : ticket.full_name}</strong>
              <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
            </div>
            <p className="whitespace-pre-wrap break-words">{message.body}</p>
            <AttachmentDownloadList {...downloads} variant="compact" attachments={files.attachmentsByMessageId.get(message.id ?? "") ?? []} />
          </li>)}</ol>
      </section>
      <ReplyComposer busy={busy} closed={ticket.status === "closed"} runAction={runAction}
        send={(body, file) => sendReply(number, body, file)}
        refresh={async () => setTicket(await loadTicket(number))} />
    </>}
  </main>;
}
