export type RequestedCode = {
  email: string;
  message: string;
};

export type EmailVerificationFormProps = {
  onCodeRequested: (email: string, message: string, retryAfterSeconds?: number) => void;
};

export type VerificationErrorKind =
  | "invalid-input"
  | "wrong"
  | "expired"
  | "locked"
  | "rate-limit"
  | "server"
  | "fallback";

export type VerificationError = {
  kind: VerificationErrorKind;
  message: string;
};

export type OtpVerificationFormProps = {
  email: string;
  requestMessage: string;
  secondsUntilResend: number;
  isResending: boolean;
  resendError: string | null;
  onResend: () => Promise<boolean>;
  onChangeEmail: () => void;
};

export type OtpErrorCode =
  | "OTP_WRONG"
  | "OTP_EXPIRED"
  | "OTP_LOCKED"
  | "OTP_RESEND_WAIT";

export type OtpApiPayload = {
  message?: unknown;
  email?: unknown;
  error?: unknown;
  code?: unknown;
  retryAfterSeconds?: unknown;
};
