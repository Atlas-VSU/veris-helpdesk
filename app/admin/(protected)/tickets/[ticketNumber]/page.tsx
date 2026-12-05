import { TicketWorkspace } from "@/features/admin-tickets/components/TicketWorkspace";

export default async function AdminTicketDetailsPage({ params }: PageProps<"/admin/tickets/[ticketNumber]">) {
  const { ticketNumber } = await params;
  return <TicketWorkspace key={ticketNumber} number={ticketNumber} />;
}
