import "server-only";

import { z } from "zod";
import {
  GMAIL_CREDENTIALS_MISSING,
  GMAIL_DELIVERY_FAILED,
  sendGmailEmail,
} from "@/lib/gmail-smtp";

import type { CreateTicketInput } from "@/features/tickets/schemas/ticket";
import { priorityLabels } from "@/features/tickets/utils/ticket-list";

type NewTicketAdminAlertDetails = Pick<
  CreateTicketInput,
  "full_name" | "subject" | "priority"
> & { ticketNumber: string };

const adminEmailSchema = z.email();
const ADMIN_EMAIL_MISSING = "ADMIN_NOTIFICATION_EMAIL is missing";
const ADMIN_EMAIL_INVALID =
  "ADMIN_NOTIFICATION_EMAIL must contain one email address";
const safeFailureReasons = [
  ADMIN_EMAIL_MISSING,
  ADMIN_EMAIL_INVALID,
  GMAIL_CREDENTIALS_MISSING,
  GMAIL_DELIVERY_FAILED,
];

export function getTicketEmailFailureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : undefined;
  return (
    safeFailureReasons.find((reason) => reason === message) ??
    "Unexpected email error"
  );
}

function getAdminNotificationEmail(): string {
  const configuredEmail = process.env.ADMIN_NOTIFICATION_EMAIL?.trim();
  if (!configuredEmail) {
    throw new Error(ADMIN_EMAIL_MISSING);
  }

  const recipient = adminEmailSchema.safeParse(configuredEmail);
  if (!recipient.success) {
    throw new Error(ADMIN_EMAIL_INVALID);
  }
  return recipient.data;
}

// Builds a full link to a helpdesk page from APP_BASE_URL.
// Returns null when the base URL is missing or invalid, so emails still send without a link.
function helpdeskUrl(path: string): string | null {
  const base = process.env.APP_BASE_URL?.trim();
  if (!base) return null;
  try {
    return new URL(path, base).toString();
  } catch {
    return null;
  }
}

function clientTicketPath(ticketNumber: string): string {
  return `/tickets/${encodeURIComponent(ticketNumber)}`;
}

function adminTicketPath(ticketNumber: string): string {
  return `/admin/tickets/${encodeURIComponent(ticketNumber)}`;
}

// Adds "label: link" when a link can be built, otherwise the fallback sentence.
function linkLine(label: string, path: string, fallback: string): string {
  const url = helpdeskUrl(path);
  return url ? `${label}: ${url}` : fallback;
}

function quote(message: string): string {
  return message
    .split("\n")
    .map((line) => `> ${line}`)
    .join("\n");
}

const CLIENT_SIGN_IN_NOTE =
  "If you are not signed in, you will be asked to verify your email first.";

export async function sendTicketSubmissionConfirmation(
  to: string,
  ticketNumber: string,
): Promise<void> {
  await sendGmailEmail(
    to,
    `Veris Helpdesk received ticket ${ticketNumber}`,
    [
      `We received your request. Your ticket number is ${ticketNumber}. Keep this number for your records.`,
      linkLine(
        "Track your ticket",
        clientTicketPath(ticketNumber),
        "You can track your ticket in Veris Helpdesk.",
      ),
      CLIENT_SIGN_IN_NOTE,
    ].join("\n\n"),
  );
}

function formatAlertText(value: string | null | undefined): string {
  return value?.replace(/[\r\n]+/g, " ").trim() || "Not provided";
}

export async function sendNewTicketAdminAlert({
  ticketNumber,
  full_name,
  subject,
  priority,
}: NewTicketAdminAlertDetails): Promise<void> {
  const priorityLabel = Object.hasOwn(priorityLabels, priority)
    ? priorityLabels[priority]
    : "Unknown";

  await sendGmailEmail(
    getAdminNotificationEmail(),
    `New Veris Helpdesk ticket ${ticketNumber}`,
    [
      `A new ticket (${ticketNumber}) was submitted.`,
      [
        `Submitted by: ${formatAlertText(full_name)}`,
        `Subject: ${formatAlertText(subject)}`,
        `Priority: ${priorityLabel}`,
      ].join("\n"),
      linkLine(
        "Open the ticket",
        adminTicketPath(ticketNumber),
        "Open the ticket in the admin dashboard.",
      ),
    ].join("\n\n"),
  );
}

export async function sendAdminReplyNotice(
  ticketOwnerEmail: string,
  ticketNumber: string,
  replyBody: string,
): Promise<void> {
  await sendGmailEmail(
    ticketOwnerEmail,
    `New reply to your Veris Helpdesk ticket ${ticketNumber}`,
    [
      `The helpdesk replied to ticket ${ticketNumber}:`,
      quote(replyBody),
      linkLine(
        "View the conversation and reply",
        clientTicketPath(ticketNumber),
        "Open your ticket in Veris Helpdesk to reply.",
      ),
      CLIENT_SIGN_IN_NOTE,
    ].join("\n\n"),
  );
}

export async function sendClientReplyAdminAlert(
  ticketNumber: string,
  replyBody: string,
): Promise<void> {
  await sendGmailEmail(
    getAdminNotificationEmail(),
    `Client replied to Veris Helpdesk ticket ${ticketNumber}`,
    [
      `The client replied to ticket ${ticketNumber}:`,
      quote(replyBody),
      linkLine(
        "Open the ticket",
        adminTicketPath(ticketNumber),
        "Open the ticket in the admin dashboard to reply.",
      ),
    ].join("\n\n"),
  );
}

export type NotifiedTicketStatus = "resolved" | "closed";

export async function sendTicketStatusNotice(
  to: string,
  ticketNumber: string,
  status: NotifiedTicketStatus,
): Promise<void> {
  const body =
    status === "resolved"
      ? [
          `Your ticket ${ticketNumber} has been marked as resolved.`,
          linkLine(
            "If you still need help, reply here",
            clientTicketPath(ticketNumber),
            "If you still need help, reply to your ticket in Veris Helpdesk.",
          ),
          CLIENT_SIGN_IN_NOTE,
        ]
      : [
          `Your ticket ${ticketNumber} has been closed and can no longer receive replies.`,
          linkLine(
            "If you need more help, submit a new ticket",
            "/submit-ticket",
            "If you need more help, submit a new ticket in Veris Helpdesk.",
          ),
        ];

  await sendGmailEmail(
    to,
    `Your Veris Helpdesk ticket ${ticketNumber} was ${status}`,
    body.join("\n\n"),
  );
}
