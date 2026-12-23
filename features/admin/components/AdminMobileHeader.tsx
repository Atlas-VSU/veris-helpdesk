"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AdminPortalBrand } from "@/features/admin/components/AdminPortalBrand";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS } from "./AdminSidebar";
import { AdminLogoutButton } from "./AdminLogoutButton";

export function AdminMobileHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="flex h-14 w-full items-center justify-between border-b border-border bg-card px-4 md:hidden">
      <AdminPortalBrand compact />

      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger
          type="button"
          aria-label="Open admin menu"
          className="flex cursor-pointer items-center justify-center rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Menu aria-hidden="true" className="size-5" />
        </DrawerTrigger>

        <DrawerContent className="max-h-[85dvh] border border-border px-6 pb-6 pt-3">
          <div className="mx-auto mb-3 h-1.5 w-12 shrink-0 rounded-full bg-muted-foreground/20" />
          <DrawerHeader className="flex shrink-0 flex-row items-center justify-between border-b border-border p-0 pb-4 text-left">
            <DrawerTitle className="flex items-center gap-3">
              <AdminPortalBrand />
            </DrawerTitle>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close admin menu"
              className="dialog-close"
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          </DrawerHeader>

          <nav
            aria-label="Admin mobile navigation"
            className="min-h-0 flex-1 overflow-y-auto py-3 flex flex-col gap-1"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary/10 font-bold text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-4 shrink-0",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="shrink-0 space-y-1 border-t border-border pt-3">
            <AdminLogoutButton
              className="rounded-lg px-3.5"
              onLogoutSuccess={() => setIsOpen(false)}
            />
          </div>
        </DrawerContent>
      </Drawer>
    </header>
  );
}
