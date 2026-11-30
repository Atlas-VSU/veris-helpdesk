import { redirect } from "next/navigation";
import {
  getAdminDashboardData,
  UnauthorizedAdminError,
} from "@/features/admin/server/get-admin-dashboard-data";
import {
  TicketOverviewContent,
  TicketOverviewErrorState,
} from "@/features/admin/components/dashboard/TicketOverviewSection";

export async function TicketOverviewLoader() {
  let result:
    | { ok: true; data: Awaited<ReturnType<typeof getAdminDashboardData>> }
    | { ok: false };

  try {
    const data = await getAdminDashboardData();
    result = { ok: true, data };
  } catch (error) {
    if (error instanceof UnauthorizedAdminError) {
      redirect("/admin/login");
    }
    console.error("Failed to load admin dashboard ticket metrics.");
    result = { ok: false };
  }

  if (!result.ok) {
    return <TicketOverviewErrorState />;
  }

  return <TicketOverviewContent data={result.data} />;
}
