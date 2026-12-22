import { redirect } from "next/navigation";
import { EmailVerificationFlow } from "@/features/tickets/components/email-verification-flow";
import { getClientEmail } from "@/lib/client-auth";

export default async function VerifyPage() {
  // Already verified: skip the code and go straight to the tickets.
  if (await getClientEmail()) redirect("/tickets");

  return (
    <main className="mx-auto min-w-0 w-full max-w-xl overflow-x-clip px-4 py-10 sm:px-6 sm:py-16">
      <header className="mb-8 text-center">
        <h1 className="text-balance text-4xl font-semibold leading-none tracking-[-0.055em] sm:text-5xl">
          Verify your <span className="text-primary">email</span>
        </h1>
        <p className="mt-3 text-base leading-7 text-muted-foreground">
          Enter a six-digit code to access your support tickets.
        </p>
      </header>
      <EmailVerificationFlow />
    </main>
  );
}
