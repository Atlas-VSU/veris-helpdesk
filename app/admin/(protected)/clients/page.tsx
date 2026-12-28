/*
    clients/ — Contains routes for viewing clients and their associated support history.
    
    page.tsx under clients/ — Renders the client directory or list of requesters known to the helpdesk
*/

import { UnderConstruction } from "@/features/admin/components/UnderConstruction";

export default function ClientsPage() {
  return (
    <UnderConstruction
      title="Clients"
      description="The client directory is under construction. Open a ticket to see the client's contact details."
    />
  );
}
