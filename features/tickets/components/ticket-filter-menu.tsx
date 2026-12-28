"use client";

import type { ReactNode } from "react";
import { ListFilter, X } from "lucide-react";
import { Drawer, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useMobileDrawer } from "@/features/shared/hooks/useMobileDrawer";

type TicketFilterMenuProps = {
  count: number;
  onReset: () => void;
  children: ReactNode;
};

export function TicketFilterMenu({ count, onReset, children }: TicketFilterMenuProps) {
  const { open, setOpen } = useMobileDrawer("(min-width: 768px)");

  return (
    <>
      {!open && <div className="hidden md:contents">{children}</div>}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger
          aria-label={count ? `Filters, ${count} active` : "Filters"}
          className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-input bg-card px-3 text-sm font-semibold text-foreground md:hidden"
        >
          <ListFilter aria-hidden="true" className="size-4" />
          <span className="max-[359px]:sr-only">Filters</span>
          {count > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-primary text-xs text-primary-foreground">
              {count}
            </span>
          )}
        </DrawerTrigger>
        <DrawerContent className="max-h-[90dvh] bg-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] data-[swipe-direction=down]:rounded-t-3xl [&>[data-slot=drawer-content]]:overflow-y-auto [&>[data-slot=drawer-content]]:rounded-none">
          <DrawerHeader className="flex-row items-center justify-between border-b border-border p-0 pb-2">
            <DrawerTitle className="font-serif text-xl font-semibold">Ticket filters</DrawerTitle>
            <DrawerClose aria-label="Close filters" className="grid size-11 place-items-center rounded-full hover:bg-muted">
              <X aria-hidden="true" className="size-5" />
            </DrawerClose>
          </DrawerHeader>
          <div className="grid shrink-0 gap-3 py-4">{children}</div>
          <div className="flex shrink-0 items-center justify-between border-t border-border pt-3">
            <Button type="button" variant="ghost" className="min-h-11" disabled={!count} onClick={onReset}>
              Reset filters
            </Button>
            <DrawerClose className="min-h-11 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
              Show tickets
            </DrawerClose>
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
