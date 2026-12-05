import type { ConversationAttachment } from "@/features/ticket-attachments/types";

const FILE_TYPE_LABELS: Record<string, string> = {
  "image/jpeg": "JPG",
  "image/png": "PNG",
  "application/pdf": "PDF",
};

export function formatAttachmentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;

  const units = ["KB", "MB", "GB"];
  let size = bytes / 1024;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const precision = size >= 10 ? 0 : 1;
  return `${size.toFixed(precision)} ${units[unitIndex]}`;
}

export function getAttachmentTypeLabel(fileType: string): string {
  const normalized = fileType.trim().toLowerCase();
  if (normalized in FILE_TYPE_LABELS) {
    return FILE_TYPE_LABELS[normalized];
  }

  const subtype = normalized.split("/")[1]?.split(";")[0]?.trim();
  return subtype ? subtype.toUpperCase() : "FILE";
}

export function isImageAttachmentType(fileType: string): boolean {
  return fileType.trim().toLowerCase().startsWith("image/");
}

export type GroupedTicketAttachments<T extends ConversationAttachment> = {
  submissionAttachments: T[];
  attachmentsByMessageId: Map<string, T[]>;
};

export function groupTicketAttachments<T extends ConversationAttachment>(
  attachments: readonly T[],
  messageIds?: ReadonlySet<string>,
): GroupedTicketAttachments<T> {
  const submissionAttachments: T[] = [];
  const attachmentsByMessageId = new Map<string, T[]>();

  for (const attachment of attachments) {
    const messageId = attachment.message_id?.trim();
    if (!messageId || (messageIds && !messageIds.has(messageId))) {
      submissionAttachments.push(attachment);
      continue;
    }

    const existing = attachmentsByMessageId.get(messageId);
    if (existing) {
      existing.push(attachment);
    } else {
      attachmentsByMessageId.set(messageId, [attachment]);
    }
  }

  return { submissionAttachments, attachmentsByMessageId };
}
