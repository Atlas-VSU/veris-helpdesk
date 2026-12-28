"use client";

import Link from "next/link";
import { CardArtwork, CompactIntro } from "@/features/shared";
import { ArrowRight, Search, Ticket as TicketIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { TicketFilterMenu } from "@/features/tickets/components/ticket-filter-menu";
import { TicketFilterSelect } from "@/features/tickets/components/ticket-filter-select";
import type { PublicTicket, TicketStatusFilter } from "@/features/tickets/types/ticket-list";
import { formatTicketDate, ticketStatusOptions } from "@/features/tickets/utils/ticket-list";
import { TicketPriorityBadge, TicketStatusBadge } from "@/features/client-ticket/components/ticket-badges";
import { ticketListSchema } from "@/features/client-ticket/schemas/ticket-detail";

export function ClientTicketsList() {
  const [tickets, setTickets] = useState<PublicTicket[]>([]);
  const [status, setStatus] = useState<TicketStatusFilter>("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<{ message: string; requiresVerification: boolean } | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void loadTickets();
    }, 300);

    async function loadTickets() {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (search.trim()) params.set("q", search.trim());
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/tickets?${params.toString()}`, {
          signal: controller.signal,
        });
        const body = response.ok ? await response.json().catch(() => null) : null;
        if (controller.signal.aborted) return;
        const result = ticketListSchema.safeParse(body?.data);

        if (!result.success) {
          if (response.status === 401) {
            setError({
              message: "Your session expired. Please verify your email again.",
              requiresVerification: true,
            });
          } else {
            setError({
              message: "We couldn't load your tickets. Please try again.",
              requiresVerification: false,
            });
          }
          return;
        }

        setTickets(result.data);
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") {
          return;
        }
        setError({
          message: "We couldn't load your tickets. Please check your connection and try again.",
          requiresVerification: false,
        });
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [retryNonce, search, status]);

  return (
    <main className="pb-16">
      <CompactIntro title={<>My <span>Tickets</span></>}>
        Check the status of your requests and reply to the support team.
      </CompactIntro>
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2 md:mb-8 md:grid-cols-[1fr_13rem] md:gap-3">
          <label className="relative">
            <span className="sr-only">Search tickets</span>
            <Search aria-hidden="true" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-11 pl-9 md:h-10"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tickets"
              type="search"
              value={search}
            />
          </label>
          <TicketFilterMenu count={status ? 1 : 0} onReset={() => setStatus("")}>
            <TicketFilterSelect
              label="Filter tickets by status"
              options={ticketStatusOptions}
              value={status}
              onChange={setStatus}
            />
          </TicketFilterMenu>
        </div>

        {isLoading && (
          <div className="rounded-paper border border-border bg-card p-8 text-center text-sm text-muted-foreground">
            Loading your tickets...
          </div>
        )}

        {!isLoading && error && (
          <div className="rounded-2xl border border-destructive/40 bg-card p-6 text-center text-sm text-destructive">
            <p>{error.message}</p>
            {error.requiresVerification ? (
              <Link className="mt-3 inline-block font-semibold underline" href="/verify">
                Verify your email
              </Link>
            ) : (
              <button
                className="mt-3 inline-block font-semibold underline"
                onClick={() => setRetryNonce((current) => current + 1)}
                type="button"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {!isLoading && !error && tickets.length === 0 && (
          <div className="rounded-paper border border-border bg-card p-10 text-center">
            <TicketIcon aria-hidden="true" className="mx-auto size-10 text-muted-foreground" />
            <h2 className="mt-4 font-serif text-2xl font-semibold text-[var(--palette-dark-olive)]">
              No tickets found
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Try a different search or status filter, or submit a new request.
            </p>
            <Link
              className="mt-5 inline-block rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-foreground"
              href="/submit-ticket"
            >
              Submit a ticket
            </Link>
          </div>
        )}

        {!isLoading && !error && tickets.length > 0 && (
          <div className="grid gap-6 md:grid-cols-2">
            {tickets.map((ticket) => (
              <Link
                key={ticket.id}
                href={`/tickets/${encodeURIComponent(ticket.ticket_number)}`}
                className="group relative isolate flex min-w-0 flex-col gap-4 overflow-hidden rounded-paper border border-border bg-card p-6 pt-16 transition-shadow hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring even:rounded-[40px_24px_32px_24px]"
              >
                <CardArtwork />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-sm text-muted-foreground">{ticket.ticket_number}</span>
                  <TicketStatusBadge status={ticket.status} />
                </div>
                <h2 className="font-serif text-[1.75rem] leading-tight font-semibold tracking-tight text-primary [overflow-wrap:anywhere]">
                  {ticket.subject}
                </h2>
                <p className="line-clamp-2 text-muted-foreground [overflow-wrap:anywhere]">{ticket.description}</p>
                <div className="mt-auto grid gap-2 border-t border-border pt-4 text-sm text-muted-foreground [overflow-wrap:anywhere] sm:grid-cols-2">
                  <TicketPriorityBadge priority={ticket.priority} className="w-fit" />
                  <span>Service: {ticket.service}</span>
                  <span>Created: {formatTicketDate(ticket.created_at)}</span>
                  <span>Updated: {formatTicketDate(ticket.updated_at)}</span>
                </div>
                <span className="inline-flex items-center gap-2 font-semibold text-primary group-hover:underline">
                  View ticket
                  <ArrowRight aria-hidden="true" className="size-4 motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
