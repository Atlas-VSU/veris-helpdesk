"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ClientTicketDetail } from "@/features/client-ticket/schemas/ticket-detail";
import { loadTicket, WorkspaceError } from "../services/workspace";
import { StatusBadge } from "./StatusBadge";
import { PriorityBadge } from "./PriorityBadge";

export function TicketWorkspace({ number }: { number: string }) {
  const router = useRouter();
  const [ticket, setTicket] = useState<ClientTicketDetail | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState("");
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
      </section>
    </>}
  </main>;
}
