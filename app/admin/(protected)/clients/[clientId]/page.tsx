/*
    [clientId]/ — Defines a dynamic route for viewing the profile and ticket history of a specific client.
    
    page.tsx under [clientId]/ — Renders the selected client's information and related ticket history.
*/

import Link from "next/link";

export default function ClientDetailsPage() {
  return (
    <main className="px-4 py-6 sm:px-6 md:px-10">
      <h1 className="text-2xl font-semibold leading-tight tracking-[-0.04em] text-foreground sm:text-3xl">Client details</h1>
      <p className="mt-4 text-muted-foreground">
        Client profiles are under construction. Open a ticket to view contact details and past replies.
      </p>
      <Link href="/admin/tickets" className="mt-4 inline-flex text-sm font-semibold text-primary underline underline-offset-4">
        View tickets
      </Link>
    </main>
  );
}
