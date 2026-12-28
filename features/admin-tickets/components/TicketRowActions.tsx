// features/admin-tickets/components/TicketRowActions.tsx
// The ⋮ menu at the end of each ticket row. Add future actions (e.g. Archive) to the list below.

"use client";

import Link from "next/link";
import { Menu } from "@base-ui/react/menu";
import { Eye, MoreVertical, type LucideIcon } from "lucide-react";

type TicketRowAction = {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
};

export function getTicketRowActions(ticketNumber: string): TicketRowAction[] {
  return [
    { key: "view", label: "View", href: `/admin/tickets/${encodeURIComponent(ticketNumber)}`, icon: Eye },
  ];
}

export function TicketRowActions({ ticketNumber }: { ticketNumber: string }) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Actions for ticket ${ticketNumber}`}
        className="inline-flex size-11 lg:size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-popup-open:bg-muted data-popup-open:text-foreground"
      >
        <MoreVertical aria-hidden="true" className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={4} className="z-dropdown">
          <Menu.Popup className="min-w-36 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-soft outline-none">
            {getTicketRowActions(ticketNumber).map(({ key, label, href, icon: Icon }) => (
              <Menu.LinkItem
                key={key}
                render={<Link href={href} />}
                className="flex cursor-default items-center gap-2 rounded-md px-2.5 py-2 text-sm outline-none data-highlighted:bg-muted data-highlighted:text-foreground max-lg:min-h-11"
              >
                <Icon aria-hidden="true" className="size-4 text-muted-foreground" />
                {label}
              </Menu.LinkItem>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
