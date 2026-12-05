// features/admin-tickets/constants/index.ts
// Shared constants for the admin tickets feature.

import { SERVICE_OPTIONS } from "@/features/tickets/service-options";
import type { TicketStatus, TicketPriority, TicketService } from "../types";

/** Filter state shape for the ticket list */
export type FilterState = {
    q: string;
    status: TicketStatus | "";
    priority: TicketPriority | "";
    service: TicketService | "";
};

/** Default filter state for the ticket list */
export const DEFAULT_FILTERS: FilterState = {
    q: "",
    status: "",
    priority: "",
    service: "",
};

/** Default page size for pagination */
export const PAGE_SIZE = 10;

/** Status filter options for the select dropdown */
export const STATUS_OPTIONS: { value: TicketStatus; label: string }[] = [
    { value: "new", label: "New" },
    { value: "open", label: "Open" },
    { value: "in_progress", label: "In Progress" },
    { value: "waiting_for_client", label: "Awaiting Reply" },
    { value: "resolved", label: "Resolved" },
    { value: "closed", label: "Closed" },
];

/** Priority filter options for the select dropdown */
export const PRIORITY_OPTIONS: { value: TicketPriority; label: string }[] = [
    { value: "low", label: "Low" },
    { value: "medium", label: "Medium" },
    { value: "high", label: "High" },
    { value: "urgent", label: "Urgent" },
];

/** Service filter options for the select dropdown */
export const SERVICE_FILTER_OPTIONS: { value: TicketService; label: string }[] =
    SERVICE_OPTIONS.map((service) => ({ value: service, label: service }));

/** Special value representing "all" in select dropdowns */
export const ALL_VALUE = "_all" as const;

/** Check if any filters are active */
export const hasActiveFilters = (filters: FilterState) =>
    filters.q !== "" || filters.status !== "" || filters.priority !== "" || filters.service !== "";