import { attachmentIdSchema } from "@/features/tickets/schemas/ticket";
import { attachmentDownloadResponseSchema } from "@/features/ticket-attachments/schemas/attachment-download";
import type {
  AttachmentAudience,
  AttachmentDownloadData,
  AttachmentDownloadErrorKind,
} from "@/features/ticket-attachments/types";

export const DEFAULT_SIGNED_URL_TTL_MS = 55 * 60 * 1000;

export class AttachmentDownloadRequestError extends Error {
  constructor(
    public readonly kind: AttachmentDownloadErrorKind,
    public readonly status?: number,
  ) {
    super(`Attachment download request failed: ${kind}`);
    this.name = "AttachmentDownloadRequestError";
  }
}

export function getAttachmentDownloadErrorMessage(
  kind: AttachmentDownloadErrorKind,
  audience?: AttachmentAudience,
): string {
  switch (kind) {
    case "missing_id":
      return "This file link is not available yet.";
    case "unauthorized":
      if (audience === "admin") {
        return "Your admin session expired. Sign in again, then request a new link.";
      }
      if (audience === "client") {
        return "Your verification session expired. Verify your email again to download this file.";
      }
      return "Your session expired. Sign in or verify your email again to download this file.";
    case "unavailable":
      return "This file is unavailable or you no longer have access to it. You can request the link again.";
    case "network":
      return "Connection interrupted while requesting the download link. Check your network and try again.";
    case "server":
      return "We couldn't generate a download link right now. Please try again.";
  }
}

export async function fetchAttachmentDownloadUrl(
  attachmentId: string,
  signal?: AbortSignal,
): Promise<AttachmentDownloadData> {
  const parsedId = attachmentIdSchema.safeParse(attachmentId);
  if (!parsedId.success) {
    throw new AttachmentDownloadRequestError("unavailable", 400);
  }

  let response: Response;

  try {
    response = await fetch(`/api/attachments/${encodeURIComponent(parsedId.data)}`, {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    throw new AttachmentDownloadRequestError("network");
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new AttachmentDownloadRequestError("unauthorized", response.status);
    }

    if (response.status === 400 || response.status === 404) {
      throw new AttachmentDownloadRequestError("unavailable", response.status);
    }

    throw new AttachmentDownloadRequestError("server", response.status);
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = attachmentDownloadResponseSchema.safeParse(payload);

  if (!parsed.success) {
    throw new AttachmentDownloadRequestError("server", response.status);
  }

  return parsed.data.data;
}
