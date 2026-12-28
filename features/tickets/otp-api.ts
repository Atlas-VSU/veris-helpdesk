import type { OtpApiPayload, OtpErrorCode } from "@/features/tickets/entities/verification-types";

export function isOtpApiPayload(value: unknown): value is OtpApiPayload {
  return Boolean(value) && typeof value === "object";
}

export function getOtpErrorMessage(payload: unknown) {
  return isOtpApiPayload(payload) && typeof payload.error === "string"
    ? payload.error
    : null;
}

export function getOtpErrorCode(payload: unknown): OtpErrorCode | null {
  if (!isOtpApiPayload(payload) || typeof payload.code !== "string") return null;

  return ["OTP_WRONG", "OTP_EXPIRED", "OTP_LOCKED", "OTP_RESEND_WAIT"].includes(
    payload.code,
  )
    ? (payload.code as OtpErrorCode)
    : null;
}

function getRetryAfterSeconds(payload: unknown) {
  if (
    !isOtpApiPayload(payload) ||
    typeof payload.retryAfterSeconds !== "number" ||
    !Number.isFinite(payload.retryAfterSeconds)
  ) {
    return null;
  }

  return Math.max(0, Math.ceil(payload.retryAfterSeconds));
}

export async function requestCode(email: string) {
  const response = await fetch("/api/otp/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const retryAfterSeconds = getOtpErrorCode(payload) === "OTP_RESEND_WAIT"
      ? getRetryAfterSeconds(payload)
      : null;
    return { ok: false, status: response.status, payload, retryAfterSeconds } as const;
  }

  if (!isOtpApiPayload(payload) || typeof payload.message !== "string") {
    throw new Error("Unexpected OTP request response");
  }
  return { ok: true, message: payload.message } as const;
}
