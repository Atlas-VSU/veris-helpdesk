"use client";

import { ListFilter, Tag } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const dotColors: Record<string, string> = {
  new: "bg-[var(--blue)]",
  open: "bg-[var(--sage)]",
  in_progress: "bg-primary",
  waiting_for_client: "bg-status-awaiting-reply",
  resolved: "bg-success",
  closed: "bg-muted-foreground",
  low: "bg-[var(--blue)]",
  medium: "bg-primary",
  high: "bg-priority-high",
  urgent: "bg-destructive",
};

type FilterOption<T extends string> = { value: T; label: string };

function FilterLabel({ value, label }: FilterOption<string>) {
  const color = dotColors[value];
  const Icon = value ? Tag : ListFilter;
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
        {color ? <span className={`size-2 rounded-full ${color}`} /> : <Icon className="size-4 text-muted-foreground" />}
      </span>
      <span className="truncate">{label}</span>
    </span>
  );
}

type TicketFilterSelectProps<T extends string> = {
  id?: string;
  label: string;
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function TicketFilterSelect<T extends string>({ id, label, options, value, onChange }: TicketFilterSelectProps<T>) {
  const selected = options.find((option) => option.value === value) ?? options[0];
  return (
    <Select<T> value={value} onValueChange={(next) => { if (next !== null) onChange(next); }}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className={`h-10 w-full min-w-0 bg-background data-[size=default]:h-10 max-md:min-h-11 ${value ? "border-primary/40 bg-primary/5" : ""}`}
      >
        <SelectValue><FilterLabel {...selected} /></SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-52 border border-border bg-popover p-1 shadow-soft">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="min-h-11 pl-3 text-sm data-highlighted:bg-accent/50 md:min-h-10">
            <FilterLabel {...option} />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
