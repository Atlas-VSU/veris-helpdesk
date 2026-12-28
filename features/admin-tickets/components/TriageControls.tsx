"use client";

import { useState } from "react";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  ChevronDown,
  Clock,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { SERVICE_OPTIONS } from "@/features/tickets/service-options";
import { cn } from "@/lib/utils";
import { PRIORITY_CONFIG, STATUS_CONFIG } from "../constants/badges";
import type { Triage } from "../services/workspace";
import type { WorkspaceAction } from "../types";

const QUICK_ACTIONS = [
  {
    label: "Resolve",
    status: "resolved" as const,
    icon: CheckCircle2,
    tone: "border-primary/45 bg-card text-foreground hover:border-primary hover:bg-accent hover:text-accent-foreground",
    iconTone: "text-primary",
  },
  {
    label: "Request info",
    status: "waiting_for_client" as const,
    icon: Clock,
    tone: "border-warning/65 bg-card text-foreground hover:border-warning hover:bg-warning-muted",
    iconTone: "text-warning-foreground",
  },
  {
    label: "Close",
    status: "closed" as const,
    icon: Archive,
    tone: "border-input bg-card text-foreground hover:border-destructive/55 hover:bg-destructive/10 hover:text-destructive",
    iconTone: "text-muted-foreground group-hover:text-destructive",
  },
  {
    label: "Reopen",
    status: "open" as const,
    icon: RotateCcw,
    tone: "focus-on-brand border-transparent bg-primary text-primary-foreground hover:bg-primary/95 hover:shadow-[inset_0_0_0_1px_var(--foreground)] active:shadow-[inset_0_0_0_2px_var(--foreground)]",
    iconTone: "text-primary-foreground",
  },
];

const SELECT_CLASS =
  "w-full min-h-control appearance-none rounded-control border border-input bg-card py-2 pl-3 pr-9 text-sm font-semibold text-foreground transition-colors duration-fast hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground";

export function TriageControls({
  ticket,
  pending,
  save,
}: {
  ticket: Triage;
  pending: WorkspaceAction | null;
  save: (patch: Partial<Triage>, report: (message: string) => void) => Promise<void>;
}) {
  const [error, setError] = useState("");

  function change(patch: Partial<Triage>) {
    setError("");
    void save(patch, setError);
  }

  const visibleActions = QUICK_ACTIONS.filter(
    (action) => (ticket.status === "closed") === (action.label === "Reopen"),
  );

  return (
    <section
      aria-labelledby="ticket-triage-heading"
      className="rounded-paper border border-border bg-card p-5 text-card-foreground"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"
          >
            <SlidersHorizontal className="size-4" />
          </span>
          <div>
            <h2
              id="ticket-triage-heading"
              className="tracking-tight text-base font-bold leading-tight text-foreground"
            >
              Ticket triage
            </h2>
            <p className="text-xs text-muted-foreground">
              Changes save automatically
            </p>
          </div>
        </div>

        {pending === "triage" && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground"
          >
            <Loader2
              aria-hidden="true"
              className="size-3 motion-safe:animate-spin"
            />
            Saving…
          </span>
        )}
      </div>

      <fieldset disabled={!!pending} className="mt-4 space-y-4">
        <legend className="sr-only">Ticket triage</legend>

        <div className="space-y-3.5">
          <label className="block space-y-1.5">
            <span className="block text-sm font-semibold text-foreground">
              Category
            </span>
            <div className="relative">
              <select
                value={ticket.service}
                onChange={(e) => change({ service: e.target.value })}
                className={SELECT_CLASS}
              >
                {!SERVICE_OPTIONS.some((s) => s === ticket.service) && (
                  <option value={ticket.service}>{ticket.service}</option>
                )}
                {SERVICE_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-sm font-semibold text-foreground">
              Priority
            </span>
            <div className="relative">
              <select
                value={ticket.priority}
                onChange={(e) =>
                  change({ priority: e.target.value as Triage["priority"] })
                }
                className={SELECT_CLASS}
              >
                {Object.entries(PRIORITY_CONFIG).map(([value, item]) => (
                  <option key={value} value={value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-sm font-semibold text-foreground">
              Status
            </span>
            <div className="relative">
              <select
                value={ticket.status}
                onChange={(e) =>
                  change({ status: e.target.value as Triage["status"] })
                }
                className={SELECT_CLASS}
              >
                {Object.entries(STATUS_CONFIG).map(([value, item]) => (
                  <option key={value} value={value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
            </div>
          </label>
        </div>

        <div className="space-y-2.5 border-t border-border pt-4">
          <p className="text-xs font-semibold text-muted-foreground">
            Quick actions
          </p>
          <div
            className={cn(
              "grid gap-2",
              visibleActions.length === 1
                ? "grid-cols-1"
                : "grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-2",
            )}
          >
            {visibleActions.map((action) => {
              const Icon = action.icon;
              const isCurrent = ticket.status === action.status;
              return (
                <button
                  key={action.label}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => change({ status: action.status })}
                  className={cn(
                    "group inline-flex min-h-control items-center justify-center gap-2 rounded-control border px-3 py-2 text-xs font-semibold transition-[background-color,border-color,color,box-shadow] duration-fast focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none sm:min-h-10",
                    action.tone,
                    action.label === "Close" && "xl:col-span-2",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0 transition-colors",
                      isCurrent ? "text-muted-foreground" : action.iconTone,
                    )}
                  />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/45 bg-destructive/5 px-3 py-2.5 text-xs font-medium text-destructive"
          >
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span>{error}</span>
          </div>
        )}
      </fieldset>
    </section>
  );
}
