// features/admin-tickets/components/TicketFiltersBar.tsx
// The combined search + filter bar above the table.
// Controlled: parent owns all filter state via props.

"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { TicketFilterMenu } from "@/features/tickets/components/ticket-filter-menu";
import { TicketFilterSelect } from "@/features/tickets/components/ticket-filter-select";
import { Button } from "@/components/ui/button";
import {
  STATUS_OPTIONS,
  PRIORITY_OPTIONS,
  SERVICE_FILTER_OPTIONS,
  hasActiveFilters,
} from "../constants";

import type { TicketFiltersBarProps } from "../types/props";

const statusOptions = [{ value: "" as const, label: "All statuses" }, ...STATUS_OPTIONS];
const priorityOptions = [{ value: "" as const, label: "All priorities" }, ...PRIORITY_OPTIONS];
const serviceOptions = [{ value: "" as const, label: "All services" }, ...SERVICE_FILTER_OPTIONS];

export function TicketFiltersBar({ filters, onChange, onClear }: TicketFiltersBarProps) {
  const count = [filters.status, filters.priority, filters.service].filter(Boolean).length;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 md:grid-cols-2 md:gap-3 md:rounded-2xl md:border md:border-border md:bg-card md:p-3 xl:grid-cols-[minmax(12rem,1fr)_12rem_11rem_13rem_auto]">
      {/* Search */}
      <div className="relative min-w-0">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id="tickets-search"
          type="search"
          placeholder="ID or subject…"
          value={filters.q}
          onChange={(e) => onChange({ q: e.target.value })}
          aria-label="Search tickets by ID or subject"
          className="h-11 bg-card pl-9 md:h-10"
        />
      </div>

      <TicketFilterMenu count={count} onReset={() => onChange({ status: "", priority: "", service: "" })}>
        <TicketFilterSelect
          id="filter-status"
          label="Filter by status"
          options={statusOptions}
          value={filters.status}
          onChange={(status) => onChange({ status })}
        />
        <TicketFilterSelect
          id="filter-priority"
          label="Filter by priority"
          options={priorityOptions}
          value={filters.priority}
          onChange={(priority) => onChange({ priority })}
        />
        <TicketFilterSelect
          id="filter-service"
          label="Filter by service"
          options={serviceOptions}
          value={filters.service}
          onChange={(service) => onChange({ service })}
        />
      </TicketFilterMenu>
      {hasActiveFilters(filters) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          aria-label="Clear all filters"
          className="hidden justify-self-end md:inline-flex gap-1.5 text-muted-foreground hover:text-foreground sm:col-span-2 xl:col-span-1"
        >
          <X className="size-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}
