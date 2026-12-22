import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardRefreshButton } from "@/features/admin/components/dashboard/DashboardRefreshButton";
import { TicketOverviewSkeleton } from "@/features/admin/components/dashboard/TicketOverviewSection";

interface AdminDashboardShellProps {
  ticketOverview: React.ReactNode;
  inbox: React.ReactNode;
}

export function AdminDashboardShell({
  ticketOverview,
  inbox,
}: AdminDashboardShellProps) {
  return (
    <main className="relative flex-1 overflow-y-auto bg-background">
      <header className="border-b border-border bg-background/90 px-4 py-4 backdrop-blur-md sm:px-6 md:px-10 lg:sticky lg:top-0 lg:z-sticky lg:py-5">
        <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold leading-tight tracking-[-0.04em] text-foreground sm:text-3xl">
              Admin <span className="text-primary">dashboard</span>
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Track ticket workload, status counts, and incoming alerts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <DashboardRefreshButton />
            <Link
              href="/admin/tickets"
              className="focus-on-brand inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors duration-fast hover:bg-primary/90 sm:min-h-9"
            >
              <span>View all tickets</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <div className="px-4 py-6 sm:px-6 md:px-10">
        <div className="mx-auto grid w-full max-w-[var(--layout-max)] grid-cols-1 items-start gap-6 pb-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(21rem,1fr)]">
          <div className="min-w-0">{ticketOverview}</div>
          <div className="min-w-0 xl:sticky xl:top-28">{inbox}</div>
        </div>
      </div>
    </main>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <AdminDashboardShell
      ticketOverview={<TicketOverviewSkeleton />}
      inbox={
        <section
          aria-busy="true"
          className="rounded-paper border border-border bg-card p-5 motion-safe:animate-pulse"
        >
          <progress className="sr-only" aria-label="Loading dashboard inbox" />
          <div className="h-5 w-40 rounded bg-muted" />
          <div className="mt-2 h-3.5 w-56 rounded bg-muted" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="h-28 rounded-xl border border-border bg-background/60 p-4"
              />
            ))}
          </div>
        </section>
      }
    />
  );
}
