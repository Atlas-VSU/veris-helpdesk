import { notFound } from "next/navigation";

// Unknown /admin/* addresses show the admin not-found page (inside the admin
// layout) instead of the public 404, whose "Return home" leaves the portal.
export default function MissingAdminPage() {
  notFound();
}
