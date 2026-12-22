// features/admin-tickets/components/TicketsView.tsx
// Client component that owns filter + pagination state,
// fetches live ticket data from GET /api/admin/tickets,
// and wires loading, empty, and error states together.

"use client";

import { useCallback, useEffect } from "react";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TicketFiltersBar } from "./TicketFiltersBar";
import { TicketTable } from "./TicketTable";
import { TicketPagination } from "./TicketPagination";
import { useTickets } from "../hooks/useTickets";
import { useFilters } from "../hooks/useFilters";
import { usePagination } from "../hooks/usePagination";
import { DEFAULT_FILTERS, PAGE_SIZE, hasActiveFilters } from "../constants";
import type { FilterState } from "../constants";

export function TicketsView() {
  const { tickets, total, isLoading, error, fetchTickets } = useTickets({
    pageSize: PAGE_SIZE,
  });
  const { filters, handleFilterChange, handleClear: handleClearFilters } =
    useFilters(DEFAULT_FILTERS);
  const { page, handlePageChange, resetPage } = usePagination({
    initialPage: 1,
    pageSize: PAGE_SIZE,
    total,
  });

  const loadCurrentTickets = useCallback(() => {
    void fetchTickets({
      q: filters.q.trim() || undefined,
      status: filters.status || undefined,
      priority: filters.priority || undefined,
      service: filters.service || undefined,
      page,
      pageSize: PAGE_SIZE,
    });
  }, [filters, page, fetchTickets]);

  const onFilterChange = (next: Partial<FilterState>) => {
    handleFilterChange(next);
    resetPage();
  };

  const onClearFilters = () => {
    handleClearFilters();
    resetPage();
  };

  useEffect(() => {
    loadCurrentTickets();
  }, [loadCurrentTickets]);

  const showInitialLoading = isLoading && tickets.length === 0;
  const showErrorState = !isLoading && Boolean(error);
  const showEmptyState = !isLoading && !error && tickets.length === 0;
  const filtersApplied = hasActiveFilters(filters);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* ── Header ── */}
      <header className="sticky top-0 z-sticky flex-none border-b border-border bg-background/80 backdrop-blur-md px-6 md:px-12 py-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold leading-tight tracking-[-0.04em] text-foreground sm:text-3xl">
              <span className="text-primary">Tickets</span> Management
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              View, filter, and manage all support requests.
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4">
          <TicketFiltersBar
            filters={filters}
            onChange={onFilterChange}
            onClear={onClearFilters}
          />
        </div>
      </header>

      {/* ── Content ── */}
      <main
        id="tickets-list"
        className="flex-1 overflow-y-auto px-6 md:px-12 py-6"
        aria-busy={isLoading}
        aria-label="Ticket list"
      >
        {showInitialLoading && (
          <div className="flex flex-col items-center justify-center rounded-paper border border-border bg-card px-6 py-16 text-center">
            <Loader2
              aria-hidden="true"
              className="size-6 animate-spin text-primary"
            />
            <p className="mt-3 text-sm font-medium text-muted-foreground">
              Loading tickets...
            </p>
          </div>
        )}

        {showErrorState && (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 px-6 py-12 text-center"
          >
            <AlertCircle
              aria-hidden="true"
              className="size-6 text-destructive"
            />
            <p className="mt-3 text-sm font-semibold text-destructive">
              {error}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadCurrentTickets}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        )}

        {showEmptyState && (
          <div className="flex flex-col items-center justify-center rounded-paper border border-border bg-card px-6 py-16 text-center">
            <Inbox
              aria-hidden="true"
              className="size-8 text-muted-foreground"
            />
            <h2 className="mt-3 font-serif text-lg font-semibold text-foreground">
              No tickets found
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {filtersApplied
                ? "Try adjusting your search or filter criteria."
                : "There are no support tickets to display yet."}
            </p>
            {filtersApplied && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClearFilters}
                className="mt-4"
              >
                Clear filters
              </Button>
            )}
          </div>
        )}

        {!showInitialLoading && !showErrorState && tickets.length > 0 && (
          <>
            <div
              className={
                isLoading
                  ? "opacity-60 pointer-events-none transition-opacity duration-normal"
                  : ""
              }
            >
              <TicketTable tickets={tickets} />
            </div>

            <div className="mt-6 pb-8">
              <TicketPagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={handlePageChange}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
