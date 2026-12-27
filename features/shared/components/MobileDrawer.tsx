"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { navigationItems, primaryNavAction } from "../entities/navigationItems";

export default function MobileDrawer() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const isPrimaryCurrent = primaryNavAction.isCurrent(pathname);
  const PrimaryIcon = primaryNavAction.icon;

  return (
    <div className="flex items-center lg:hidden">
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger
          type="button"
          className="grid size-11 cursor-pointer place-items-center text-foreground"
          aria-label="Toggle menu"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </DrawerTrigger>

        <DrawerContent className="max-h-[90dvh] px-6 pt-4 pb-8 [&>[data-slot=drawer-content]]:overflow-y-auto">
          <div>
            <DrawerHeader className="flex-row items-center justify-between border-b border-border p-0 pb-3">
              <DrawerTitle className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-tight">
                <Avatar className="-mx-2 size-13 after:hidden">
                  <AvatarImage src="/veris-icon.png" alt="" />
                  <AvatarFallback className="bg-primary text-primary-foreground">V</AvatarFallback>
                </Avatar>
                Helpdesk
              </DrawerTitle>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setIsOpen(false)}
                className="grid size-11 cursor-pointer place-items-center"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </DrawerHeader>

            <nav aria-label="Mobile navigation" className="flex flex-col py-3">
              {navigationItems.map((item) => {
                const current = item.isCurrent(pathname);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex min-h-12 items-center gap-3 text-lg font-medium transition-colors hover:text-primary",
                      current
                        ? "font-semibold text-primary after:size-2 after:[border-radius:60%_40%_30%_70%/60%_30%_70%_40%] after:bg-secondary"
                        : "text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <Link
            href={primaryNavAction.href}
            aria-current={isPrimaryCurrent ? "page" : undefined}
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2 border-t border-border pt-4 text-sm font-semibold text-primary underline-offset-4 aria-[current=page]:underline"
          >
            <PrimaryIcon aria-hidden="true" className="size-4 shrink-0" />
            {primaryNavAction.label}
          </Link>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
