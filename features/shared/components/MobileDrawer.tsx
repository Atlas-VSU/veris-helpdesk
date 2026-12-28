"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MobileMenu } from "@/features/shared/components/MobileMenu";
import { navigationItems, primaryNavAction } from "../entities/navigationItems";

export default function MobileDrawer() {
  const pathname = usePathname();
  const PrimaryIcon = primaryNavAction.icon;

  return (
    <div className="flex items-center lg:hidden">
      <MobileMenu
        brand={
          <span className="flex items-center gap-2 font-serif text-2xl font-semibold tracking-tight">
            <Avatar className="-mx-2 size-13 after:hidden">
              <AvatarImage src="/veris-icon.png" alt="" />
              <AvatarFallback className="bg-primary text-primary-foreground">V</AvatarFallback>
            </Avatar>
            Helpdesk
          </span>
        }
        links={navigationItems.map(({ href, label, isCurrent }) => ({ href, label, current: isCurrent(pathname) }))}
        footer={(close) => (
          <Link
            href={primaryNavAction.href}
            aria-current={primaryNavAction.isCurrent(pathname) ? "page" : undefined}
            onClick={close}
            className="flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline aria-[current=page]:underline"
          >
            <PrimaryIcon aria-hidden="true" className="size-4 shrink-0" />
            {primaryNavAction.label}
          </Link>
        )}
      />
    </div>
  );
}
