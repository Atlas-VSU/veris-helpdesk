import { z } from "zod";

function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const attachmentDownloadDataSchema = z.object({
  id: z.string().uuid(),
  file_name: z.string(),
  file_type: z.string(),
  file_size: z.number().int().nonnegative(),
  url: z
    .string()
    .url()
    .refine(isSafeHttpUrl, "Download URL must use http or https."),
});

export const attachmentDownloadResponseSchema = z.object({
  data: attachmentDownloadDataSchema,
});
