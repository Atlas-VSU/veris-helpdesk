"use client";

import { useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  TicketCheck,
  Users,
  ShieldCheck,
  Tag,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { cutoutPaths } from "@/features/shared/components/cutoutPaths";
import { AdminPortalBrand } from "./AdminPortalBrand";
import { AdminLogoutButton } from "./AdminLogoutButton";
import { AdminSidebarTooltip } from "./AdminSidebarTooltip";

export type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  match: (p: string) => boolean;
};

function matchesRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

export const ADMIN_NAV_ITEMS: NavItem[] = [
  {
    href: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (p) => matchesRoute(p, "/admin/dashboard"),
  },
  {
    href: "/admin/tickets",
    label: "Tickets",
    icon: TicketCheck,
    match: (p) => matchesRoute(p, "/admin/tickets"),
  },
  {
    href: "/admin/clients",
    label: "Clients",
    icon: Users,
    match: (p) => matchesRoute(p, "/admin/clients"),
  },
  {
    href: "/admin/admins",
    label: "Administrators",
    icon: ShieldCheck,
    match: (p) => matchesRoute(p, "/admin/admins"),
  },
  {
    href: "/admin/categories",
    label: "Categories",
    icon: Tag,
    match: (p) => matchesRoute(p, "/admin/categories"),
  },
  {
    href: "/admin/activity",
    label: "Activity Log",
    icon: History,
    match: (p) => matchesRoute(p, "/admin/activity"),
  },
];

const settingsItem: NavItem = {
  href: "/admin/settings",
  label: "Settings",
  icon: Settings,
  match: (p) => matchesRoute(p, "/admin/settings"),
};

const sidebarStorageKey = "veris-admin-sidebar-collapsed";

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function readCollapsedPreference() {
  try {
    return localStorage.getItem(sidebarStorageKey) === "true";
  } catch {
    return false;
  }
}

function getServerPreference() {
  return false;
}

function SidebarLink({
  item,
  active,
  collapsed,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors duration-fast",
        active
          ? "bg-primary/10 font-bold text-primary"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {!collapsed && <span className="min-w-0 truncate">{item.label}</span>}
    </Link>
  );

  return collapsed ? (
    <AdminSidebarTooltip label={item.label}>{link}</AdminSidebarTooltip>
  ) : link;
}

function SidebarBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-primary opacity-[0.045]">
      <svg viewBox="0 0 100 100" className="absolute -right-10 top-[15%] size-32 rotate-12">
        <path d={cutoutPaths.flower} fill="currentColor" />
      </svg>
      <svg viewBox="0 0 100 100" className="absolute -left-9 top-[43%] size-28 -rotate-[20deg]">
        <path d={cutoutPaths.ticket} fill="currentColor" fillRule="evenodd" />
      </svg>
      <svg viewBox="0 0 100 100" className="absolute -right-9 bottom-[15%] size-28 rotate-12">
        <path d={cutoutPaths.seal} fill="currentColor" fillRule="evenodd" />
      </svg>
    </div>
  );
}

function SidebarCluster() {
  return (
    <div aria-hidden="true" className="pointer-events-none hidden h-[98px] shrink-0 justify-center px-3 pb-5 [@media(min-height:620px)]:flex">
      <svg viewBox="0 0 144 78" className="h-full w-full max-w-36">
        <g>
          <path d={cutoutPaths.flower} fill="var(--sage)" transform="translate(12 11) scale(.49) rotate(-12 50 50)" />
        </g>
        <g>
          <path d={cutoutPaths.ticket} fill="var(--gold)" fillRule="evenodd" transform="translate(57 23) scale(.55) rotate(14 50 50)" />
        </g>
        <g>
          <path d={cutoutPaths.star} fill="var(--red)" transform="translate(105 5) scale(.28) rotate(-12 50 50)" />
        </g>
      </svg>
    </div>
  );
}

export function AdminSidebar() {
  const pathname = usePathname();
  const navigationId = useId();
  const storedCollapsed = useSyncExternalStore(
    subscribeToStorage,
    readCollapsedPreference,
    getServerPreference,
  );
  const [localCollapsed, setLocalCollapsed] = useState<boolean | null>(null);
  const collapsed = localCollapsed ?? storedCollapsed;
  const toggleLabel = collapsed ? "Expand sidebar" : "Collapse sidebar";

  function toggleSidebar() {
    const next = !collapsed;
    setLocalCollapsed(next);
    try {
      localStorage.setItem(sidebarStorageKey, String(next));
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }

  return (
    <aside className={cn(
      "relative z-10 isolate hidden h-full shrink-0 flex-col border-r border-border bg-card md:flex",
      collapsed ? "w-[72px]" : "w-[var(--sidebar-width)]",
      localCollapsed !== null && "motion-safe:transition-[width] motion-safe:duration-200 motion-safe:ease-out",
    )}>
      <SidebarBackdrop />

      <div className="relative flex h-[69px] shrink-0 items-center border-b border-border py-4 pl-[18px] pr-4">
        <AdminPortalBrand collapsed={collapsed} />
      </div>

      <AdminSidebarTooltip label={toggleLabel}>
        <button
          type="button"
          aria-label={toggleLabel}
          aria-expanded={!collapsed}
          aria-controls={navigationId}
          onClick={toggleSidebar}
          className="absolute right-0 top-1/2 z-10 flex size-7 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm hover:bg-muted hover:text-foreground"
        >
          {collapsed ? <ChevronRight aria-hidden="true" className="size-4" /> : <ChevronLeft aria-hidden="true" className="size-4" />}
        </button>
      </AdminSidebarTooltip>

      <nav id={navigationId} aria-label="Admin navigation" className="relative min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-3">
        {ADMIN_NAV_ITEMS.map((item) => (
          <SidebarLink key={item.href} item={item} active={item.match(pathname)} collapsed={collapsed} />
        ))}
      </nav>

      <SidebarCluster />

      <div className="relative shrink-0 space-y-1 border-t border-border px-4 py-3">
        <SidebarLink item={settingsItem} active={settingsItem.match(pathname)} collapsed={collapsed} />
        <AdminLogoutButton collapsed={collapsed} />
      </div>
    </aside>
  );
}
