"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { navigationItems, primaryNavAction } from "../entities/navigationItems";

export default function DesktopNavigation() {
  const pathname = usePathname();
  const isPrimaryCurrent = primaryNavAction.isCurrent(pathname);
  const PrimaryIcon = primaryNavAction.icon;

  return (
    <>
      <Link
        href="/"
        aria-label="Helpdesk home"
        className="flex w-fit items-center gap-2 whitespace-nowrap font-serif text-2xl font-semibold tracking-tight"
      >
        <Avatar className="-mx-2 size-13 after:hidden">
          <AvatarImage src="/veris-icon.png" alt="" />
          <AvatarFallback className="bg-primary font-serif text-base font-extrabold text-primary-foreground">
            V
          </AvatarFallback>
        </Avatar>

        Helpdesk
      </Link>

      {/* Desktop navigation */}
      <nav
        aria-label="Main navigation"
        className="hidden items-center gap-1 font-semibold lg:flex xl:gap-2"
      >
        {navigationItems.map((item) => {
          const current = item.isCurrent(pathname);

          return (
            <span key={item.href} className="group relative mx-3 xl:mx-4">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "block py-3 text-[15px] whitespace-nowrap transition-colors hover:text-primary",
                  current ? "text-primary" : "text-foreground",
                )}
              >
                {item.label}
              </Link>
              <svg
                aria-hidden="true"
                viewBox="0 0 64 6"
                preserveAspectRatio="none"
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-1 h-1.5 w-full origin-left text-secondary motion-safe:transition-transform motion-safe:duration-200",
                  !current && "scale-x-0 group-hover:scale-x-100 group-focus-within:scale-x-100",
                )}
              >
                <path d="M1 4Q26 -2 63 3Q27 2 2 6Z" fill="currentColor" />
              </svg>
            </span>
          );
        })}
      </nav>

      {/* Primary client CTA */}
      <div className="hidden items-center justify-self-end lg:flex">
        <Link
          href={primaryNavAction.href}
          aria-current={isPrimaryCurrent ? "page" : undefined}
          className={cn(
            "flex items-center gap-2 py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline",
            isPrimaryCurrent && "underline",
          )}
        >
          <PrimaryIcon
            aria-hidden="true"
            className="size-4 shrink-0"
            strokeWidth={1.75}
          />
          {primaryNavAction.label}
        </Link>
      </div>
    </>
  );
}
