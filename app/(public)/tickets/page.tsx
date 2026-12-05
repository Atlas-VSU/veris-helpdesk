import { redirect } from "next/navigation";
import { ClientTicketsList } from "@/features/tickets/components/client-tickets-list";
import { getClientEmail } from "@/lib/client-auth";

export default async function TicketsPage() {
  // No session yet: send the client to verify their email first.
  if (!(await getClientEmail())) redirect("/verify");

  return <ClientTicketsList />;
}
