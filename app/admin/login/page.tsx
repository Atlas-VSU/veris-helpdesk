/*
    login/ — Contains the admin authentication page where authorized staff sign in to access protected admin features.
    
    page.tsx under login/ — Renders the admin login screen and serves as the entry point to the admin area.
*/

import { redirect } from "next/navigation";
import { CardArtwork, DraggableCutouts, LandingBackdrop } from "@/features/shared";
import { AdminLoginForm } from "@/features/admin/components/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-auth";

export default async function AdminLoginPage() {
  if (await getAdminSession()) {
    redirect("/admin/dashboard");
  }

  return (
    <main className="relative isolate flex min-h-screen overflow-clip flex-col items-center justify-center bg-background px-4 py-12 sm:px-6">
      <LandingBackdrop />
      <div className="relative mx-auto grid w-full max-w-6xl place-items-center">
        <div className="hidden lg:contents">
          <DraggableCutouts side="left" />
          <DraggableCutouts side="right" />
        </div>
        <div className="relative isolate w-full max-w-[480px] overflow-hidden rounded-paper border border-border bg-card px-6 pt-20 pb-8 shadow-soft sm:px-10 sm:pb-10">
          <CardArtwork />
          <h1 className="text-4xl font-semibold leading-tight tracking-[-0.055em] sm:text-5xl">
            Admin <span className="text-primary">sign in</span>
          </h1>
          <p className="mt-3 mb-7 leading-relaxed text-muted-foreground">
            Use your administrator account to manage support tickets.
          </p>
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
