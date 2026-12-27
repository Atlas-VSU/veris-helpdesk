import { useRef, useState, type FormEvent } from "react";
import { getOtpErrorMessage, requestCode } from "@/features/tickets/otp-api";
import { otpRequestSchema } from "@/features/tickets/schemas/otp";
import type { EmailVerificationFormProps } from "@/features/tickets/entities/verification-types";
import { REQUEST_SUCCESS_MESSAGE } from "@/features/tickets/entities/verification-constants";

function getRequestError(status: number, payload: unknown) {
  if (status === 400) {
    return getOtpErrorMessage(payload) ?? "Enter a valid email address.";
  }

  if (status === 429) {
    return "Too many verification-code requests. Please wait a few minutes and try again.";
  }

  if (status >= 500) {
    return "We couldn't send a verification code right now. Please try again.";
  }

  return "We couldn't send a verification code. Please try again.";
}

export function useRequestCode(onCodeRequested: EmailVerificationFormProps["onCodeRequested"]) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    const normalizedEmail = email.trim().toLowerCase();
    setEmail(normalizedEmail);
    const result = otpRequestSchema.safeParse({ email: normalizedEmail });

    if (!result.success) {
      setError(
        normalizedEmail.length === 0
          ? "Enter your email address."
          : "Enter a valid email address, such as name@example.com.",
      );
      emailRef.current?.focus();
      return;
    }

    setEmail(result.data.email);
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await requestCode(result.data.email);
      if (!response.ok) {
        const { retryAfterSeconds, status, payload } = response;
        if (retryAfterSeconds !== null) {
          onCodeRequested(result.data.email, REQUEST_SUCCESS_MESSAGE, retryAfterSeconds);
          return;
        }

        setError(getRequestError(status, payload));
        if (status === 400) {
          window.requestAnimationFrame(() => emailRef.current?.focus());
        }
        return;
      }

      onCodeRequested(result.data.email, response.message);
    } catch {
      setError("We couldn't reach the verification service. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeEmail(value: string) {
    setEmail(value);
    setError(null);
  }

  return { email, emailRef, error, isSubmitting, changeEmail, handleSubmit };
}
