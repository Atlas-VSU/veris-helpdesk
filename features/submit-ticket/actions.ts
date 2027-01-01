"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { recordNewTicketNotification } from "@/lib/notifications";
import { getSupabaseServerClient } from "@/lib/supabase-server";
import { ticketSubmissionRateLimit } from "@/lib/rate-limit";
import {
  getTicketEmailFailureReason,
  sendNewTicketAdminAlert,
  sendTicketSubmissionConfirmation,
} from "@/lib/ticket-email";
import { createTicketSchema } from "@/features/tickets/schemas/ticket";
import {
  hasAcceptedAttachmentSignature,
  sanitizeAttachmentFile,
  validateAttachmentMetadata,
} from "@/features/submit-ticket/attachment-validation";
import { verifyTurnstileToken } from "@/features/submit-ticket/turnstile";
import type { SubmitTicketActionResult } from "@/features/submit-ticket/types/types";

export async function submitTicketAction(
  formData: FormData,
): Promise<SubmitTicketActionResult> {
  // 0. Rate limit ticket submissions by client IP
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "127.0.0.1";

  if (ticketSubmissionRateLimit) {
    try {
      const { success } = await ticketSubmissionRateLimit.limit(ip);
      if (!success) {
        return {
          error: "Too many ticket submissions. Please try again later.",
        };
      }
    } catch {
      console.error("Ticket submission rate limiting failed.");
      // If Redis fails, allow the request to pass through to not break functionality
    }
  }

  const supabase = getSupabaseServerClient();

  const rawData = {
    full_name: formData.get("fullName") as string,
    email: formData.get("email") as string,
    user_type: formData.get("userType") as string,
    service: formData.get("service") as string,
    subject: formData.get("subject") as string,
    description: formData.get("description") as string,
    priority: formData.get("priority") as string,
    consent_given: formData.get("consent") === "on",
  };

  // 1. Validate ticket fields (Zod)
  const parsed = createTicketSchema.safeParse(rawData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message || "Invalid ticket data." };
  }
  const ticketDataParsed = parsed.data;

  // 2. Verify the Turnstile token before creating any ticket data.
  const captchaToken = formData.get("cf-turnstile-response");
  if (typeof captchaToken !== "string" || !captchaToken.trim()) {
    return {
      error: "Please complete the spam protection check.",
      captchaError: true,
    };
  }
  if (!(await verifyTurnstileToken(captchaToken))) {
    return {
      error: "We could not verify the spam protection check. Please try again.",
      captchaError: true,
    };
  }

  // 3. Validate file (size, declared type, and file signature)
  const attachmentEntry = formData.get("attachment");
  const file = attachmentEntry instanceof File ? attachmentEntry : null;
  const hasFile = Boolean(file && (file.size > 0 || file.name.length > 0));

  if (hasFile && file) {
    const validationError = validateAttachmentMetadata(file);
    if (validationError) return { error: validationError };

    if (!(await hasAcceptedAttachmentSignature(file))) {
      return { error: "The file contents do not match its declared type." };
    }
  }

  // 4. Insert ticket to database
  const { data: ticketData, error: ticketError } = await supabase
    .from("tickets")
    .insert({
      full_name: ticketDataParsed.full_name,
      email: ticketDataParsed.email,
      user_type: ticketDataParsed.user_type,
      service: ticketDataParsed.service,
      subject: ticketDataParsed.subject,
      description: ticketDataParsed.description,
      priority: ticketDataParsed.priority,
      consent_given: ticketDataParsed.consent_given,
      status: "new",
      ticket_number: "PENDING", // Overwritten by database trigger
    })
    .select("id, ticket_number")
    .single();

  if (ticketError) {
    console.error("Error creating ticket.");
    return { error: "Failed to create ticket." };
  }

  const ticketId = ticketData.id;
  const ticketNumber = ticketData.ticket_number;

  // 5. Upload file to storage
  if (hasFile && file) {
    const timestamp = Date.now();
    const upload = sanitizeAttachmentFile(file);
    const storagePath = `${ticketId}/${timestamp}_${upload.name}`;

    const { error: uploadError } = await supabase.storage
      .from("attachments")
      .upload(storagePath, upload, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Error uploading ticket attachment.");

      // Delete the ticket to prevent duplicate tickets on failure
      await supabase.from("tickets").delete().eq("id", ticketId);

      return { error: "Failed to upload attachment. Please try again." };
    }

    // 6. Insert attachment record
    const { error: attachmentError } = await supabase
      .from("attachments")
      .insert({
        ticket_id: ticketId,
        file_name: upload.name,
        file_type: file.type,
        file_size: file.size,
        storage_path: storagePath,
      });

    if (attachmentError) {
      console.error("Error creating ticket attachment record.");
      await supabase.storage.from("attachments").remove([storagePath]);
      await supabase.from("tickets").delete().eq("id", ticketId);
      return { error: "Failed to save attachment info. Please try again." };
    }
  }

  try {
    await recordNewTicketNotification({ ticketId, ticketNumber });
  } catch {
    console.error("Failed to record new ticket notification.");
  }

  const submitterEmail = ticketDataParsed.email;
  after(async () => {
    await Promise.all([
      sendTicketSubmissionConfirmation(submitterEmail, ticketNumber).catch(
        (error: unknown) => {
          console.error(
            "Failed to send ticket submission confirmation.",
            getTicketEmailFailureReason(error),
          );
        },
      ),
      sendNewTicketAdminAlert({
        ticketNumber,
        full_name: ticketDataParsed.full_name,
        subject: ticketDataParsed.subject,
        priority: ticketDataParsed.priority,
      }).catch((error: unknown) => {
        console.error(
          "Failed to send new ticket admin alert.",
          getTicketEmailFailureReason(error),
        );
      }),
    ]);
  });

  return { success: true, ticketNumber };
}
