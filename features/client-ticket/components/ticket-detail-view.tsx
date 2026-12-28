import Link from "next/link";
import { AttachmentDownloadList, groupTicketAttachments } from "@/features/ticket-attachments";
import { TicketReplyForm } from "./ticket-reply-form";
import { CalendarDays, ChevronRight, FileText, Paperclip, UserRound } from "lucide-react";
import type { ClientTicketDetail } from "@/features/client-ticket/schemas/ticket-detail";
import {
  formatTicketDate,
  formatUserType,
} from "@/features/client-ticket/utils/format";
import {
  TicketPriorityBadge,
  TicketStatusBadge,
} from "@/features/client-ticket/components/ticket-badges";
import { TicketMessageThread } from "@/features/client-ticket/components/ticket-message-thread";

type TicketDetailViewProps = {
  ticket: ClientTicketDetail;
  onReplySent: () => Promise<void>;
};

export function TicketDetailView({ ticket, onReplySent }: TicketDetailViewProps) {
  const messageIds = new Set(ticket.messages.flatMap((message) => message.id ? [message.id] : []));
  const { submissionAttachments } = groupTicketAttachments(ticket.attachments, messageIds);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
          <li>
            <Link href="/tickets" className="font-bold text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              My Tickets
            </Link>
          </li>
          <li aria-hidden="true"><ChevronRight className="size-4 text-muted-foreground" /></li>
          <li aria-current="page" className="min-w-0 break-all font-mono text-muted-foreground">
            {ticket.ticket_number}
          </li>
        </ol>
      </nav>

      <article aria-labelledby="ticket-heading" className="mt-5 space-y-6">
        <header className="rounded-paper border border-border bg-card p-5 text-card-foreground sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1
                id="ticket-heading"
                className="break-words [overflow-wrap:anywhere] font-serif text-3xl font-semibold tracking-[-0.04em] text-primary sm:text-4xl"
              >
                {ticket.subject}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <TicketStatusBadge status={ticket.status} />
              <TicketPriorityBadge priority={ticket.priority} />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2">
              <CalendarDays aria-hidden="true" className="size-4" />
              Submitted <time dateTime={ticket.created_at}>{formatTicketDate(ticket.created_at)}</time>
            </span>
            <span>Updated {formatTicketDate(ticket.updated_at)}</span>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(17rem,0.8fr)]">
          <section
            aria-labelledby="ticket-issue-heading"
            className="min-w-0 rounded-paper border border-border bg-card p-5 text-card-foreground sm:p-7"
          >
            <div className="flex items-center gap-3 border-b border-border pb-5">
              <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <FileText aria-hidden="true" className="size-5" />
              </span>
              <h2 id="ticket-issue-heading" className="font-serif text-xl font-semibold">
                Issue details
              </h2>
            </div>

            <dl className="mt-5 grid min-w-0 gap-5 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs font-bold text-muted-foreground">
                  Service
                </dt>
                <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{ticket.service}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-bold text-muted-foreground">
                  Client type
                </dt>
                <dd className="mt-1 font-semibold [overflow-wrap:anywhere]">{formatUserType(ticket.user_type)}</dd>
              </div>
              <div className="min-w-0 sm:col-span-2">
                <dt className="text-xs font-bold text-muted-foreground">
                  Description
                </dt>
                <dd className="mt-2 min-w-0 whitespace-pre-wrap break-words leading-7 [overflow-wrap:anywhere]">
                  {ticket.description}
                </dd>
              </div>
            </dl>
          </section>

          <aside className="space-y-6">
            <section
              aria-labelledby="ticket-requester-heading"
              className="rounded-paper border border-border bg-card p-5 text-card-foreground sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <UserRound aria-hidden="true" className="size-5" />
                </span>
                <h2 id="ticket-requester-heading" className="font-serif text-lg font-semibold">
                  Requester
                </h2>
              </div>
              <p className="mt-4 font-semibold [overflow-wrap:anywhere]">{ticket.full_name}</p>
              <p className="mt-1 break-all text-sm text-muted-foreground">{ticket.email}</p>
            </section>

            <section
              aria-labelledby="ticket-attachments-heading"
              className="rounded-paper border border-border bg-card p-5 text-card-foreground sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Paperclip aria-hidden="true" className="size-5" />
                </span>
                <h2 id="ticket-attachments-heading" className="font-serif text-lg font-semibold">
                  Attachments
                </h2>
              </div>

              <AttachmentDownloadList attachments={submissionAttachments} audience="client" ariaLabel="Ticket attachments" emptyMessage="No attachments were included with this ticket." className="mt-4" />
            </section>
          </aside>
        </div>

        <TicketMessageThread messages={ticket.messages} attachments={ticket.attachments} />
        <TicketReplyForm ticketNumber={ticket.ticket_number} closed={ticket.status === "closed"} onSent={onReplySent} />
      </article>
    </main>
  );
}
