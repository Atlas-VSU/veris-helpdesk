"use client";

import { CardArtwork } from "@/features/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVerifyCode } from "@/features/tickets/hooks/use-verify-code";
import type { OtpVerificationFormProps } from "@/features/tickets/entities/verification-types";

export function OtpVerificationForm({
  email,
  requestMessage,
  secondsUntilResend,
  isResending,
  resendError,
  onResend,
  onChangeEmail,
}: OtpVerificationFormProps) {
  const {
    code, codeRef, verificationError, requiresNewCode, isSubmitting,
    hasCodeInputError, changeCode, handleResend, handleSubmit,
  } = useVerifyCode(email, onResend);
  const isBusy = isSubmitting || isResending;

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-label="Code verification"
      aria-busy={isBusy}
      className="relative isolate min-w-0 overflow-hidden rounded-paper border border-border bg-card p-6 pt-16 text-card-foreground sm:p-9 sm:pt-16"
    >
      <CardArtwork />

      <h2 className="font-serif text-[1.75rem] font-semibold leading-tight tracking-tight">
        Enter verification code
      </h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        If tickets are associated with{" "}
        <span className="break-all font-semibold text-foreground">{email}</span>, a six-digit code
        has been sent.
      </p>

      <div className="mt-6">
        <Label htmlFor="verification-code" className="text-sm font-bold">
          Verification code
        </Label>
        <p id="verification-code-hint" className="mt-2 text-sm leading-6 text-muted-foreground">
          Enter the six digits from the email. The code expires after 10 minutes.
        </p>
        <Input
          autoFocus
          ref={codeRef}
          id="verification-code"
          name="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          required
          disabled={isBusy || requiresNewCode}
          value={code}
          onChange={(event) => changeCode(event.target.value)}
          aria-invalid={hasCodeInputError}
          aria-describedby={`verification-code-hint verification-code-status${verificationError ? " verification-code-error" : ""}`}
          placeholder="000000"
          className="mt-3 h-14 text-center font-mono text-[1.5rem] tracking-[0.5em] tabular-nums aria-invalid:border-destructive"
        />
      </div>

      {verificationError && (
        <p id="verification-code-error" role="alert" className="mt-2 text-sm text-destructive">
          {verificationError.message}
        </p>
      )}

      <Button
        type="submit"
        disabled={isBusy || requiresNewCode}
        className="mt-6 min-h-12 w-full whitespace-normal px-4 py-3"
      >
        {isSubmitting
          ? "Verifying…"
          : requiresNewCode
            ? "Request a new code to continue"
            : "Verify code"}
      </Button>

      <Button
        type="button"
        variant="outline"
        disabled={isSubmitting || isResending || secondsUntilResend > 0}
        onClick={handleResend}
        aria-describedby={resendError ? "verification-resend-error" : undefined}
        className="mt-3 min-h-11 w-full whitespace-normal px-4 py-2"
      >
        {isResending
          ? "Resending…"
          : secondsUntilResend > 0
            ? `Resend code in ${secondsUntilResend}s`
            : "Resend code"}
      </Button>

      {resendError && (
        <p id="verification-resend-error" role="alert" className="mt-2 text-sm text-destructive">
          {resendError}
        </p>
      )}

      <Button
        type="button"
        variant="link"
        disabled={isSubmitting || isResending}
        onClick={onChangeEmail}
        className="mt-1 min-h-11 w-full whitespace-normal px-4 py-2"
      >
        Use a different email
      </Button>

      <p
        id="verification-code-status"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="mt-4 text-sm leading-6 text-muted-foreground"
      >
        {isSubmitting ? "Verifying…" : isResending ? "Resending…" : requestMessage}
      </p>
    </form>
  );
}
