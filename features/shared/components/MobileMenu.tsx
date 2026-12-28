"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { useMobileDrawer } from "@/features/shared/hooks/useMobileDrawer";
import { cutoutPaths } from "@/features/shared/components/cutoutPaths";
import { cn } from "@/lib/utils";

type MobileMenuProps = {
  admin?: boolean;
  brand: ReactNode;
  links: { href: string; label: string; current: boolean }[];
  footer: (close: () => void) => ReactNode;
};

export function MobileMenu({ admin, brand, links, footer }: MobileMenuProps) {
  const { open, setOpen } = useMobileDrawer(admin ? "(min-width: 768px)" : "(min-width: 1024px)");
  const close = () => setOpen(false);

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger
        type="button"
        aria-label={admin ? "Open admin menu" : "Toggle menu"}
        className="grid size-11 cursor-pointer place-items-center text-foreground"
      >
        <Menu aria-hidden="true" className="size-5" />
      </DrawerTrigger>
      <DrawerContent
        overlayClassName="duration-[220ms] supports-backdrop-filter:backdrop-blur-none motion-reduce:duration-0"
        className="max-h-[90dvh] bg-card px-6 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] transition-transform duration-[240ms] motion-reduce:duration-0 data-[swipe-direction=down]:rounded-t-3xl [&>[data-slot=drawer-content]]:overflow-y-auto [&>[data-slot=drawer-content]]:rounded-none"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
          <svg viewBox="0 0 100 100" className="absolute -right-8 -top-6 w-36 fill-[var(--sage)] opacity-[0.12]">
            <path d={cutoutPaths.flower} fillRule="evenodd" />
          </svg>
          <svg viewBox="0 0 100 100" className="absolute -left-10 bottom-12 w-28 fill-[var(--sky)] opacity-[0.12]">
            <path d={cutoutPaths.oval} fillRule="evenodd" />
          </svg>
          <svg viewBox="0 0 100 100" className="absolute right-8 -bottom-6 w-24 fill-[var(--gold)] opacity-[0.12]">
            <path d={cutoutPaths.seal} fillRule="evenodd" />
          </svg>
        </div>
        <DrawerHeader className="flex-row items-center justify-between border-b border-border/80 p-0 pb-3">
          <DrawerTitle>{brand}</DrawerTitle>
          <button
            type="button"
            aria-label={admin ? "Close admin menu" : "Close menu"}
            onClick={close}
            className="grid size-11 cursor-pointer place-items-center rounded-full text-foreground transition-colors hover:bg-muted"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </DrawerHeader>
        <nav aria-label={admin ? "Admin mobile navigation" : "Mobile navigation"} className="grid shrink-0 gap-1 py-3">
          {links.map(({ href, label, current }) => (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              onClick={close}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-2xl px-3 text-lg font-medium transition-colors",
                current
                  ? "bg-primary/10 font-semibold text-primary after:size-2 after:[border-radius:60%_40%_30%_70%/60%_30%_70%_40%] after:bg-secondary"
                  : "text-foreground hover:bg-muted/70",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="shrink-0 border-t border-border/80 pt-3">{footer(close)}</div>
      </DrawerContent>
    </Drawer>
  );
}
