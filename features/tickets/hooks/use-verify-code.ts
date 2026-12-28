import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  getOtpErrorCode,
  getOtpErrorMessage,
  isOtpApiPayload,
} from "@/features/tickets/otp-api";
import { otpVerifySchema } from "@/features/tickets/schemas/otp";
import type { OtpVerificationFormProps, VerificationError } from "@/features/tickets/entities/verification-types";

function getVerificationError(status: number, payload: unknown): VerificationError {
  const errorCode = getOtpErrorCode(payload);

  if (status === 400) {
    return {
      kind: "invalid-input",
      message: getOtpErrorMessage(payload) ?? "Enter a valid 6-digit code.",
    };
  }

  if (errorCode === "OTP_WRONG") {
    return {
      kind: "wrong",
      message: "That code is not correct. Check the email and try again.",
    };
  }

  if (errorCode === "OTP_EXPIRED") {
    return {
      kind: "expired",
      message: "That code has expired. Request a new code to continue.",
    };
  }

  if (errorCode === "OTP_LOCKED") {
    return {
      kind: "locked",
      message: "All five attempts have been used. Request a new code to continue.",
    };
  }

  if (status === 429) {
    return {
      kind: "rate-limit",
      message: "Too many verification attempts. Please wait a few minutes and try again.",
    };
  }

  if (status >= 500) {
    return {
      kind: "server",
      message: "We couldn't verify the code right now. Please try again.",
    };
  }

  return {
    kind: "fallback",
    message: "We couldn't verify that code. Please try again.",
  };
}

export function useVerifyCode(email: string, onResend: OtpVerificationFormProps["onResend"]) {
  const router = useRouter();
  const codeRef = useRef<HTMLInputElement>(null);
  const [code, setCode] = useState("");
  const [verificationError, setVerificationError] = useState<VerificationError | null>(null);
  const [requiresNewCode, setRequiresNewCode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleResend() {
    setVerificationError(null);
    const wasSent = await onResend();

    if (wasSent) {
      setCode("");
      setRequiresNewCode(false);
      window.requestAnimationFrame(() => codeRef.current?.focus());
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const result = otpVerifySchema.safeParse({ email, code });

    if (!result.success) {
      setVerificationError({
        kind: "invalid-input",
        message: "Enter the complete 6-digit code.",
      });
      codeRef.current?.focus();
      return;
    }

    setVerificationError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(result.data),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const nextError = getVerificationError(response.status, payload);

        setVerificationError(nextError);

        if (nextError.kind === "expired" || nextError.kind === "locked") {
          setCode("");
          setRequiresNewCode(true);
        } else if (nextError.kind === "wrong" || nextError.kind === "invalid-input") {
          window.requestAnimationFrame(() => codeRef.current?.focus());
        }
        setIsSubmitting(false);
        return;
      }

      if (
        !isOtpApiPayload(payload) ||
        payload.message !== "Verified" ||
        payload.email !== result.data.email
      ) {
        throw new Error("Unexpected OTP verification response");
      }

      router.replace("/tickets");
      router.refresh();
    } catch {
      setVerificationError({
        kind: "fallback",
        message: "We couldn't reach the verification service. Check your connection and try again.",
      });
      setIsSubmitting(false);
    }
  }

  const hasCodeInputError =
    verificationError?.kind === "wrong" || verificationError?.kind === "invalid-input";

  function changeCode(value: string) {
    setCode(value.replace(/\D/g, "").slice(0, 6));
    if (hasCodeInputError) setVerificationError(null);
  }

  return {
    code, codeRef, verificationError, requiresNewCode, isSubmitting,
    hasCodeInputError, changeCode, handleResend, handleSubmit,
  };
}
