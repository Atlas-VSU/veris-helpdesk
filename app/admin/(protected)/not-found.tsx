import Link from "next/link";

export default function AdminNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center overflow-y-auto px-6 py-16">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold tracking-[-0.04em] text-foreground">Page not found</h1>
        <p className="mt-3 text-muted-foreground">
          This admin page does not exist or is not available yet.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          href="/admin/dashboard"
        >
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
