import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin-auth";
import { AdminDashboardShell } from "@/features/admin/components/dashboard/AdminDashboardShell";
import { TicketOverviewLoader } from "@/features/admin/components/dashboard/TicketOverviewLoader";
import { TicketOverviewSkeleton } from "@/features/admin/components/dashboard/TicketOverviewSection";
import { NotificationsInbox } from "@/features/admin/components/dashboard/NotificationsInbox";

export default async function AdminDashboardPage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  return (
    <AdminDashboardShell
      ticketOverview={
        <Suspense fallback={<TicketOverviewSkeleton />}>
          <TicketOverviewLoader />
        </Suspense>
      }
      inbox={<NotificationsInbox />}
    />
  );
}
