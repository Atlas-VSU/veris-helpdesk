# Conversation File Controls — Integration Handoff (FS-10 → FS-07 & FS-08)

Gian, the reusable conversation attachment controls are ready under `@/features/ticket-attachments`. Both controls follow `docs/openapi.yaml` and reuse `features/submit-ticket/attachment-validation.ts` for client-side file validation.

## Exports (`@/features/ticket-attachments`)

| Export | Kind | Purpose |
| --- | --- | --- |
| `ReplyAttachmentPicker` | Client component | Optional single-file picker (JPG, PNG, PDF, ≤ 10 MB) for the **admin reply composer** (FS-08). |
| `AttachmentDownloadControl` | Client component | Requests a fresh signed URL from `GET /api/attachments/{attachmentId}` and renders a clickable `Open file` link (`target="_blank" rel="noopener noreferrer"`) with expiry feedback and retry. |
| `AttachmentDownloadList` | Client component | Semantic list wrapper around `AttachmentDownloadControl` with optional `emptyMessage`. |
| `groupTicketAttachments` | Helper | Splits `ticket.attachments` into `submissionAttachments` (`message_id == null`) and `attachmentsByMessageId` (`Map<string, T[]>`). |
| `fetchAttachmentDownloadUrl` | API client | Low-level fetcher for `GET /api/attachments/{attachmentId}` (used internally by `AttachmentDownloadControl`). |
| `ConversationAttachment`, `ReplyAttachmentPickerProps`, `AttachmentDownloadControlProps`, `ReplyAttachmentValidationState` | Types | Shared TypeScript contracts for both screens. |

---

## 1. FS-07 — Client Ticket Detail & Conversation Thread

Use `groupTicketAttachments` on `ticket.attachments` from `GET /api/tickets/{ticketNumber}` so original submission files stay in the ticket attachments section and reply files render inside their matching messages.

```tsx
import {
  AttachmentDownloadList,
  groupTicketAttachments,
} from "@/features/ticket-attachments";

// Inside the client ticket view (e.g. TicketDetailView):
const { submissionAttachments, attachmentsByMessageId } =
  groupTicketAttachments(ticket.attachments);

// 1) Original submission attachments (sidebar / summary card):
<AttachmentDownloadList
  attachments={submissionAttachments}
  variant="card"
  audience="client"
  ariaLabel="Ticket submission attachments"
  emptyMessage="No attachments were included with this ticket."
  onUnauthorized={() => {
    // Optional: route to /verify or show the existing session-expired state
  }}
/>

// 2) Inside each message bubble in TicketMessageThread:
const messageAttachments = message.id
  ? (attachmentsByMessageId.get(message.id) ?? [])
  : [];

{messageAttachments.length > 0 && (
  <AttachmentDownloadList
    attachments={messageAttachments}
    variant="compact"
    audience="client"
    ariaLabel="Message attachments"
    className="mt-3"
  />
)}
```

Notes for FS-07:
- `ClientThreadAttachment.id` is optional in the OpenAPI schema during rollout. If `attachment.id` is omitted or `null`, `AttachmentDownloadControl` automatically shows a non-broken `Link unavailable` state instead of sending an invalid request.
- Clients do **not** upload reply files (per `createClientTicketMessage` in `docs/openapi.yaml`), so `ReplyAttachmentPicker` is only needed in FS-08.

---

## 2. FS-08 — Admin Ticket Detail, Thread & Reply Composer

### A. Admin Reply Composer (`POST /api/admin/tickets/{ticketNumber}/messages`)

`ReplyAttachmentPicker` validates metadata (non-empty, ≤ 10 MB, JPG/PNG/PDF) and magic-byte signatures via `features/submit-ticket/attachment-validation.ts`, manages image preview URLs, rejects multi-file drops without losing an already attached file, and handles select, replace (cancel-safe), clear, and rejection feedback.

Route attachment-specific `400` errors to `ReplyAttachmentPicker` via `externalError`, show all reply/session/server/network errors near the **Send reply** button, and preserve both `body` and `attachment` whenever sending fails.

```tsx
"use client";

import { FormEvent, useState } from "react";
import {
  ReplyAttachmentPicker,
  type ReplyAttachmentValidationState,
} from "@/features/ticket-attachments";

const ATTACHMENT_ERROR_MESSAGES = new Set([
  "The selected file is empty. Please choose a valid JPG, PNG, or PDF file.",
  "File size exceeds the 10 MB limit.",
  "Please upload a JPG, PNG, or PDF file.",
  "The file contents do not match its declared type.",
  "Only one attachment is allowed.",
]);

function isAttachmentErrorMessage(message: string): boolean {
  return ATTACHMENT_ERROR_MESSAGES.has(message);
}

export function AdminReplyComposer({
  ticketNumber,
  isClosed,
  onReplySaved,
  onOpenReauthModal,
}: {
  ticketNumber: string;
  isClosed: boolean;
  onReplySaved: (savedReply: unknown) => void;
  /**
   * Optional callback to open an in-place sign-in modal without unmounting the composer.
   * Do NOT redirect the current tab to `/admin/login` on 401 — unmounting the composer
   * discards both the draft text and the in-memory `File` attachment.
   */
  onOpenReauthModal?: () => void;
}) {
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<File | null>(null);
  const [attachmentResetKey, setAttachmentResetKey] = useState(0);
  const [attachmentValidation, setAttachmentValidation] =
    useState<ReplyAttachmentValidationState>({
      isValidating: false,
      error: null,
      rejectedFileName: null,
    });
  const [replyError, setReplyError] = useState<string | null>(null);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [serverAttachmentError, setServerAttachmentError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting || isClosed || attachmentValidation.isValidating) return;

    setIsSubmitting(true);
    setReplyError(null);
    setNeedsReauth(false);
    setServerAttachmentError(null);

    try {
      // Always send multipart/form-data per adminCreateTicketMessage (even for text-only replies).
      const formData = new FormData();
      formData.set("body", body);
      if (attachment) {
        formData.set("attachment", attachment);
      }

      const response = await fetch(
        `/api/admin/tickets/${encodeURIComponent(ticketNumber)}/messages`,
        {
          method: "POST",
          credentials: "same-origin",
          body: formData,
        },
      );

      if (response.status === 201) {
        const { data } = await response.json();
        // Clear the draft only after the server confirms the reply was saved.
        setBody("");
        setAttachment(null);
        setAttachmentResetKey((key) => key + 1);
        onReplySaved(data);
        return;
      }

      const payload = await response.json().catch(() => null);
      const serverMessage =
        typeof payload?.error === "string" && payload.error.trim().length > 0
          ? payload.error.trim()
          : null;

      // Preserve the draft (`body` and `attachment`) on every failure status.
      if (response.status === 400) {
        const message = serverMessage ?? "Unable to send reply. Please check your input.";
        if (isAttachmentErrorMessage(message)) {
          setServerAttachmentError(message);
        } else {
          setReplyError(message);
        }
        return;
      }

      if (response.status === 401) {
        // Keep the composer mounted so both `body` and the selected `File` survive sign-in.
        // Re-authenticate in place (modal) or in a new tab instead of redirecting this tab.
        setNeedsReauth(true);
        setReplyError(
          "Your admin session expired. Sign in again in a new tab so your draft and attachment stay intact, then return here to send.",
        );
        onOpenReauthModal?.();
        return;
      }

      if (response.status === 404) {
        setReplyError("This ticket is unavailable and cannot receive replies.");
        return;
      }

      setReplyError(
        "We couldn't confirm whether your reply was saved. Refresh the thread to check before sending again.",
      );
    } catch {
      // Preserve the draft on network errors, and ask the admin to check the thread first
      // because the server may have saved the reply before the response was lost.
      setReplyError(
        "Connection interrupted while sending your reply. Your draft is still here—check the thread to see if it was saved before sending again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={body}
        onChange={(event) => {
          setBody(event.target.value);
          if (replyError) setReplyError(null);
        }}
        disabled={isSubmitting || isClosed}
        placeholder={isClosed ? "This ticket is closed." : "Write a reply..."}
      />

      <ReplyAttachmentPicker
        value={attachment}
        onChange={(nextFile) => {
          setAttachment(nextFile);
          setServerAttachmentError(null);
        }}
        onValidationStateChange={setAttachmentValidation}
        externalError={serverAttachmentError}
        disabled={isSubmitting || isClosed}
        resetKey={attachmentResetKey}
      />

      <div className="space-y-2">
        {replyError && (
          <div role="alert" className="space-y-1 text-sm font-medium text-destructive">
            <p>{replyError}</p>
            {needsReauth && (
              <a
                href="/admin/login"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block underline underline-offset-4"
              >
                Sign in in a new tab
              </a>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting || isClosed || attachmentValidation.isValidating}
        >
          {isSubmitting ? "Sending..." : "Send reply"}
        </button>
      </div>
    </form>
  );
}
```

> **Keeping drafts across `401` sign-in:** Avoid calling `router.push("/admin/login")` from the composer when a reply returns `401`—navigating away unmounts the component and drops both `body` and the in-memory `File` object (`sessionStorage` cannot serialize `File` instances). Instead, keep the composer mounted and let the admin re-authenticate in a new tab (or an in-place modal) so the updated `admin_session` cookie applies immediately when they click **Send reply** again.

### B. Admin Ticket Attachments & Thread

Use the same `groupTicketAttachments` + `AttachmentDownloadList` pattern as FS-07 with `audience="admin"`. When an admin reply returns HTTP `201`, append the returned `data.attachments` entries (each already includes `id` and `message_id`) directly to the ticket's attachments list so the newly uploaded file is immediately downloadable without reloading the page.

---

## Behavior Reference

| Scenario | Control behavior |
| --- | --- |
| Rejected file (empty, > 10 MB, wrong MIME, spoofed magic bytes) | Clears `value` (`onChange(null)`), displays the exact error string from `features/submit-ticket/attachment-validation.ts` in an alert, and lets the admin dismiss or choose another file. |
| Dropping multiple files | Rejects the drop, preserves any currently attached valid file, and shows `"Choose one file at a time"` in the alert region. |
| Replace cancelled in OS picker | Keeps the previously selected valid file intact. |
| Authorized download (`200`) | Requests a fresh signed link (`cache: "no-store"`), renders a clickable `<a target="_blank" rel="noopener noreferrer">Open file</a>` link (auto-focused for keyboard users), and provides a **Request new link** button. |
| Link expires (55 min client TTL, inside 60 min server TTL) | Removes the expired link and shows an explicit expired notice with a **Request new link** button. |
| `401` Unauthorized | Shows audience-tailored session-expired message, invokes `onUnauthorized?.()`, and keeps **Try again** available. |
| `400` / `404` / `500` / Network error | Displays safe user-facing feedback and a **Try again** button to re-request `GET /api/attachments/{attachmentId}`. |
