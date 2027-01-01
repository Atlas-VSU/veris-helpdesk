export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "application/pdf",
] as const;

export const ACCEPTED_ATTACHMENT_INPUT_TYPES = ACCEPTED_ATTACHMENT_TYPES.join(",");

const attachmentExtensions: Record<(typeof ACCEPTED_ATTACHMENT_TYPES)[number], string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "application/pdf": [".pdf"],
};

// Only call after validating the MIME type and file signature.
export function sanitizeAttachmentFile(file: File): File {
  const base = file.name.slice(Math.max(file.name.lastIndexOf("/"), file.name.lastIndexOf("\\")) + 1).trim();
  const dot = base.lastIndexOf(".");
  const originalExtension = dot < 0 ? "" : base.slice(dot);
  const extensions = attachmentExtensions[file.type as keyof typeof attachmentExtensions];
  const extension = extensions.includes(originalExtension.toLowerCase())
    ? originalExtension
    : extensions[0];

  // Leave room for the UUID prefix and extension in a single storage component.
  let stem = (dot < 0 ? base : base.slice(0, dot))
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/\.{2,}/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, 200)
    .replace(/[.]+$/, "") || "attachment";
  if (/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)/i.test(stem)) {
    stem = "file_" + stem;
  }

  const name = stem + extension;
  return name === file.name ? file : new File([file], name, {
    type: file.type,
    lastModified: file.lastModified,
  });
}

export function validateAttachmentMetadata(file: File) {
  if (file.size === 0) {
    return "The selected file is empty. Please choose a valid JPG, PNG, or PDF file.";
  }

  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return "File size exceeds the 10 MB limit.";
  }

  if (!ACCEPTED_ATTACHMENT_TYPES.includes(file.type as (typeof ACCEPTED_ATTACHMENT_TYPES)[number])) {
    return "Please upload a JPG, PNG, or PDF file.";
  }

  return null;
}

export async function hasAcceptedAttachmentSignature(file: File) {
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());

  if (file.type === "image/jpeg") {
    return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
  }

  if (file.type === "image/png") {
    return [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (byte, index) => header[index] === byte,
    );
  }

  if (file.type === "application/pdf") {
    return [0x25, 0x50, 0x44, 0x46].every((byte, index) => header[index] === byte);
  }

  return false;
}

export async function validateAttachmentFile(file: File): Promise<string | null> {
  const metadataError = validateAttachmentMetadata(file);
  if (metadataError) {
    return metadataError;
  }

  if (!(await hasAcceptedAttachmentSignature(file))) {
    return "The file contents do not match its declared type.";
  }

  return null;
}

