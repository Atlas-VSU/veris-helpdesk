export type ConversationAttachment = {
  id?: string | null;
  message_id?: string | null;
  file_name: string;
  file_type: string;
  file_size: number;
};

export type AttachmentDownloadData = {
  id: string;
  file_name: string;
  file_type: string;
  file_size: number;
  url: string;
};

export type AttachmentDownloadErrorKind =
  | "missing_id"
  | "unauthorized"
  | "unavailable"
  | "network"
  | "server";

export type AttachmentAudience = "admin" | "client";

export type ReplyAttachmentValidationState = {
  isValidating: boolean;
  error: string | null;
  rejectedFileName: string | null;
};

export type ReplyAttachmentPickerProps = {
  /** Currently accepted file controlled by the reply composer. */
  value: File | null;
  /** Called with the validated File, or null when cleared or rejected. */
  onChange: (file: File | null) => void;
  /** Notifies the composer of async signature checks or rejection errors so Send can be gated. */
  onValidationStateChange?: (state: ReplyAttachmentValidationState) => void;
  /** Optional server-side attachment error returned by POST /api/admin/tickets/{ticketNumber}/messages. */
  externalError?: string | null;
  /** Disable interactions while submitting a reply or when the ticket is closed. */
  disabled?: boolean;
  /** Increment to force-clear internal rejected/input state after a successful reply send. */
  resetKey?: number;
  /** Optional visible label override (defaults to "Attachment"). */
  label?: string;
  /** Input name attribute (defaults to "attachment" to match AdminReplyInput). */
  name?: string;
  className?: string;
};

export type AttachmentDownloadControlProps = {
  attachment: ConversationAttachment;
  /**
   * "card" fits sidebar/submission attachment sections;
   * "compact" fits inline inside client/admin conversation message bubbles.
   */
  variant?: "card" | "compact";
  /** Tailors 401 session-expired guidance copy for admin vs client screens. */
  audience?: AttachmentAudience;
  /** Optional hook invoked when GET /api/attachments/{attachmentId} returns 401. */
  onUnauthorized?: () => void;
  /** Optional override for signed URL client expiry timer in ms (defaults to 55 minutes). */
  signedUrlTtlMs?: number;
  className?: string;
};

export type AttachmentDownloadListProps = {
  attachments: readonly ConversationAttachment[];
  variant?: "card" | "compact";
  audience?: AttachmentAudience;
  onUnauthorized?: () => void;
  signedUrlTtlMs?: number;
  emptyMessage?: string;
  ariaLabel?: string;
  className?: string;
};
