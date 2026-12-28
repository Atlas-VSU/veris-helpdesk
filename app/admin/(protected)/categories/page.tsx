/*
    categories/ — Contains the admin route for managing ticket categories and their relationship to available services.
    
    page.tsx under categories/ — Renders the interface for creating, editing, activating, or deactivating ticket categories.    
*/

import { UnderConstruction } from "@/features/admin/components/UnderConstruction";

export default function CategoriesPage() {
  return (
    <UnderConstruction
      title="Ticket categories"
      description="Category management is under construction. You can filter tickets by service on the Tickets page."
    />
  );
}
