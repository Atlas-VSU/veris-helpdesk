"use client";

import { usePathname } from "next/navigation";
import { MobileMenu } from "@/features/shared/components/MobileMenu";
import { AdminPortalBrand } from "@/features/admin/components/AdminPortalBrand";
import { ADMIN_NAV_ITEMS } from "./AdminSidebar";
import { AdminLogoutButton } from "./AdminLogoutButton";

export function AdminMobileHeader() {
  const pathname = usePathname();

  return (
    <header className="shrink-0 border-b border-border bg-background md:hidden">
      <div className="mx-auto flex h-16 w-[92%] items-center justify-between">
        <AdminPortalBrand compact />
        <MobileMenu
          admin
          brand={<AdminPortalBrand />}
          links={ADMIN_NAV_ITEMS.map(({ href, label, match }) => ({ href, label, current: match(pathname) }))}
          footer={(close) => <AdminLogoutButton className="min-h-11 px-0" onLogoutSuccess={close} />}
        />
      </div>
    </header>
  );
}
