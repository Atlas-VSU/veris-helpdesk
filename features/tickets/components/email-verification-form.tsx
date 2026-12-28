"use client";

import { CardArtwork } from "@/features/shared";
import { useHydrated } from "@/features/shared/hooks/useHydrated";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRequestCode } from "@/features/tickets/hooks/use-request-code";
import type { EmailVerificationFormProps } from "@/features/tickets/entities/verification-types";

export function EmailVerificationForm({ onCodeRequested }: EmailVerificationFormProps) {
  const isHydrated = useHydrated();
  const { email, emailRef, error, isSubmitting, changeEmail, handleSubmit } = useRequestCode(onCodeRequested);

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      aria-label="Email verification"
      aria-busy={isSubmitting}
      className="relative isolate min-w-0 overflow-hidden rounded-paper border border-border bg-card p-6 pt-16 text-card-foreground sm:p-9 sm:pt-16"
    >
      <CardArtwork />

      <Label htmlFor="verification-email" className="text-sm font-bold">
        Email address
      </Label>
      <p id="verification-email-hint" className="mt-2 text-sm leading-6 text-muted-foreground">
        Use the address associated with your ticket.
      </p>
      <Input
        autoFocus
        ref={emailRef}
        id="verification-email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        disabled={isSubmitting}
        value={email}
        onChange={(event) => changeEmail(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={`verification-email-hint${error ? " verification-email-error" : ""}`}
        placeholder="name@example.com"
        className="mt-3 h-12 aria-invalid:border-destructive"
      />

      {error && (
        <p id="verification-email-error" role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={!isHydrated || isSubmitting}
        className="mt-6 min-h-12 w-full whitespace-normal px-4 py-3"
      >
        {isSubmitting ? "Sending code…" : "Send verification code"}
      </Button>

      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {isSubmitting ? "Sending code…" : ""}
      </p>
    </form>
  );
}
