import Link from "next/link";
import { ConstructionArtwork } from "./ConstructionArtwork";

/* TODO(admin-placeholder-cleanup): When the last real admin page ships, replace the Activity Log, Settings, Clients, Administrators, and Ticket categories placeholders, then delete this component and ConstructionArtwork.tsx. */
export function UnderConstruction({ title, description }: { title: string; description?: string }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-background px-4 py-8 sm:px-6">
      <section className="m-auto w-full max-w-xl shrink-0 rounded-paper border border-border bg-card p-6 text-center text-card-foreground shadow-soft sm:p-10">
        <ConstructionArtwork />
        <h1 className="mt-6 font-serif text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-md leading-relaxed text-muted-foreground">
          {description ?? "This page is under construction."}
        </p>
        <Link
          className="focus-on-brand mt-7 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors duration-fast hover:bg-primary/90"
          href="/admin/dashboard"
        >
          Back to dashboard
        </Link>
      </section>
    </main>
  );
}
