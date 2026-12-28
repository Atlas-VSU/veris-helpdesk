"use client";

import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type {
  RejectedAttachment,
  TicketFormData,
  TicketFormErrors,
  TicketSuccessStateProps,
} from "@/features/submit-ticket/entities/types";
import {
  hasAcceptedAttachmentSignature,
  validateAttachmentMetadata,
} from "@/features/submit-ticket/attachment-validation";
import {
  clearTicketFormDraft,
  getTicketFormDraftServerSnapshot,
  getTicketFormDraftSnapshot,
  subscribeToTicketFormDraft,
  writeTicketFormDraft,
} from "@/features/submit-ticket/draft-storage";

import { createTicketSchema } from "@/features/tickets/schemas/ticket";
import { CAPTCHA_LOAD_ERROR, FIELD_ORDER, MAX_SUBJECT_LENGTH } from "@/features/submit-ticket/entities/constants";
import { submitTicketAction } from "../actions";

const initialErrors: TicketFormErrors = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
  ? {}
  : { captcha: "Spam protection is unavailable. Please try again later." };

export function useSubmitTicket() {
  const { formData, saved } = useSyncExternalStore(
    subscribeToTicketFormDraft,
    getTicketFormDraftSnapshot,
    getTicketFormDraftServerSnapshot,
  );
  const [errors, setErrors] = useState<TicketFormErrors>(initialErrors);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [rejectedAttachment, setRejectedAttachment] = useState<RejectedAttachment | null>(null);
  const [isValidatingAttachment, setIsValidatingAttachment] = useState(false);
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Omit<TicketSuccessStateProps, "onSubmitAnother"> | null>(null);
  const submissionPending = useRef(false);
  const attachmentPreviewUrlRef = useRef<string | null>(null);
  const fileValidationIdRef = useRef(0);

  function clearAttachmentPreview() {
    if (attachmentPreviewUrlRef.current) {
      URL.revokeObjectURL(attachmentPreviewUrlRef.current);
      attachmentPreviewUrlRef.current = null;
    }
    setAttachmentPreviewUrl(null);
  }

  function setAttachmentPreview(file: File) {
    if (attachmentPreviewUrlRef.current) URL.revokeObjectURL(attachmentPreviewUrlRef.current);

    const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
    attachmentPreviewUrlRef.current = previewUrl;
    setAttachmentPreviewUrl(previewUrl);
  }

  useEffect(() => () => {
    if (attachmentPreviewUrlRef.current) URL.revokeObjectURL(attachmentPreviewUrlRef.current);
  }, []);

  function updateFormData(updater: (current: TicketFormData) => TicketFormData) {
    const next = updater(getTicketFormDraftSnapshot().formData);
    writeTicketFormDraft(next);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target;
    updateFormData((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name as keyof TicketFormErrors];
      return next;
    });
  }

  function handleSelectChange(name: "userType" | "service" | "priority", value: string | null) {
    updateFormData((current) => ({ ...current, [name]: value ?? "" } as TicketFormData));
    setErrors((current) => {
      if (!(name in current)) return current;
      const next = { ...current };
      delete next[name as keyof TicketFormErrors];
      return next;
    });
  }

  function handleConsentChange(event: ChangeEvent<HTMLInputElement>) {
    const { checked } = event.target;
    updateFormData((current) => ({ ...current, consent: checked }));
    setErrors((current) => {
      if (!current.consent) return current;
      const next = { ...current };
      delete next.consent;
      return next;
    });
  }

  async function handleFileChange(file: File) {
    const validationId = ++fileValidationIdRef.current;

    const attachmentError = validateAttachmentMetadata(file);
    if (attachmentError) {
      setIsValidatingAttachment(false);
      setAttachment(null);
      setRejectedAttachment({ name: file.name, error: attachmentError });
      clearAttachmentPreview();
      setErrors((current) => ({ ...current, attachment: attachmentError }));
      return;
    }

    setIsValidatingAttachment(true);
    let hasValidSignature = false;
    try {
      hasValidSignature = await hasAcceptedAttachmentSignature(file);
    } catch {
      hasValidSignature = false;
    }

    if (validationId !== fileValidationIdRef.current) return;
    setIsValidatingAttachment(false);

    if (!hasValidSignature) {
      const signatureError = "The file contents do not match its declared type.";
      setAttachment(null);
      setRejectedAttachment({ name: file.name, error: signatureError });
      clearAttachmentPreview();
      setErrors((current) => ({ ...current, attachment: signatureError }));
      return;
    }

    setRejectedAttachment(null);
    setAttachment(file);
    setAttachmentPreview(file);
    setErrors((current) => {
      if (!current.attachment) return current;
      const next = { ...current };
      delete next.attachment;
      return next;
    });
  }

  function handleDropFile(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (submissionPending.current) return;

    const files = event.dataTransfer.files;
    if (files.length > 1) {
      setErrors((current) => ({ ...current, attachment: "Choose one file at a time. No files were added." }));
      return;
    }
    if (files.length === 1) void handleFileChange(files[0]);
  }

  function handleClearFile() {
    fileValidationIdRef.current += 1;
    setIsValidatingAttachment(false);
    setAttachment(null);
    setRejectedAttachment(null);
    clearAttachmentPreview();
    setErrors((current) => {
      if (!current.attachment) return current;
      const next = { ...current };
      delete next.attachment;
      return next;
    });
  }

  function handleCaptchaTokenChange(token: string) {
    setCaptchaToken(token);
    if (!token) return;
    setErrors((current) => {
      if (!current.captcha) return current;
      const next = { ...current };
      delete next.captcha;
      return next;
    });
  }

  function handleCaptchaError(message: string) {
    setCaptchaToken("");
    setErrors((current) => ({ ...current, captcha: message }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submissionPending.current || isValidatingAttachment) return;

    const nextErrors: TicketFormErrors = {};
    const trimmedEmail = formData.email.trim();

    if (!formData.fullName.trim()) nextErrors.fullName = "Full name is required.";
    if (!trimmedEmail) {
      nextErrors.email = "Email address is required.";
    } else if (!createTicketSchema.shape.email.safeParse(trimmedEmail).success) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (!formData.service) nextErrors.service = "Please select a service.";
    if (!formData.subject.trim()) {
      nextErrors.subject = "Subject is required.";
    } else if (formData.subject.trim().length > MAX_SUBJECT_LENGTH) {
      nextErrors.subject = `Subject must be ${MAX_SUBJECT_LENGTH} characters or fewer.`;
    }
    if (!formData.description.trim()) nextErrors.description = "Description is required.";
    if (!formData.priority) nextErrors.priority = "Please select a priority.";
    if (!formData.consent) nextErrors.consent = "You must agree to the privacy policy.";
    if (!captchaToken) nextErrors.captcha = errors.captcha ?? "Please complete the spam protection check.";
    if (rejectedAttachment) {
      nextErrors.attachment = rejectedAttachment.error;
    } else if (attachment) {
      const attachmentError = validateAttachmentMetadata(attachment);
      if (attachmentError) nextErrors.attachment = attachmentError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalid = FIELD_ORDER.find(({ key }) => Boolean(nextErrors[key]));
      if (firstInvalid && typeof document !== "undefined") {
        const target = document.getElementById(firstInvalid.id);
        target?.focus({ preventScroll: false });
        target?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
          block: "center",
        });
      }
      return;
    }

    submissionPending.current = true;
    setIsSubmitting(true);
    setError(null);
    setErrors({});
    setConfirmation(null);

    try {
      const submissionSnapshot = Object.fromEntries(
        Object.entries(formData).map(([key, value]) => [
          key,
          typeof value === "string" ? value.trim() : value,
        ]),
      ) as TicketFormData;
      const formDataObj = new FormData(event.currentTarget);
      formDataObj.delete("attachment");
      if (attachment) formDataObj.set("attachment", attachment);
      formDataObj.set("cf-turnstile-response", captchaToken);

      Object.entries(submissionSnapshot).forEach(([key, value]) => {
        formDataObj.set(
          key,
          typeof value === "boolean" ? (value ? "on" : "") : value,
        );
      });

      const result = await submitTicketAction(formDataObj);

      if (result.error) {
        setError(result.error);
        setCaptchaToken("");
        setCaptchaResetKey((current) => current + 1);
      } else if (
        result.success === true &&
        typeof result.ticketNumber === "string" &&
        result.ticketNumber.trim().length > 0
      ) {
        if (getTicketFormDraftSnapshot().formData === formData) clearTicketFormDraft();
        const { email, subject, service, priority, description } = submissionSnapshot;
        setConfirmation({
          ticketNumber: result.ticketNumber.trim(),
          email,
          subject,
          service,
          priority,
          description,
        });
      } else {
        setError("We couldn't confirm your submission. Please contact support before submitting again.");
      }
    } catch (err) {
      console.error("Submission error:", err);
      setError("An unexpected error occurred. Please try again.");
      setCaptchaToken("");
      setCaptchaResetKey((current) => current + 1);
    } finally {
      submissionPending.current = false;
      setIsSubmitting(false);
    }
  }

  function handleMakeAnotherTicket() {
    if (submissionPending.current) return;

    clearTicketFormDraft();
    handleClearFile();
    setCaptchaToken("");
    setCaptchaResetKey((current) => current + 1);
    setError(null);
    setErrors(errors.captcha === CAPTCHA_LOAD_ERROR ? { captcha: CAPTCHA_LOAD_ERROR } : initialErrors);
    setConfirmation(null);
  }

  const hasDraftFields = Boolean(
    formData.fullName.trim() ||
    formData.email.trim() ||
    formData.userType !== "subscriber" ||
    formData.service ||
    formData.subject.trim() ||
    formData.description.trim() ||
    formData.priority !== "low" ||
    formData.consent,
  );

  return {
    formData,
    errors,
    attachmentPreviewUrl,
    fileName: attachment?.name ?? rejectedAttachment?.name ?? "",
    fileSize: attachment?.size ?? null,
    hasDraftContent: hasDraftFields || Boolean(attachment || rejectedAttachment),
    draftStatus: hasDraftFields ? (saved ? "Draft saved" : "Draft not saved. Keep this page open.") : null,
    isAttachmentRejected: Boolean(rejectedAttachment),
    isValidatingAttachment,
    captchaResetKey,
    isSubmitting,
    error,
    confirmation,
    onInputChange: handleInputChange,
    onSelectChange: handleSelectChange,
    onConsentChange: handleConsentChange,
    onFileChange: handleFileChange,
    onDropFile: handleDropFile,
    onClearFile: handleClearFile,
    onCaptchaError: handleCaptchaError,
    onCaptchaTokenChange: handleCaptchaTokenChange,
    onSubmit: handleSubmit,
    onCancel: handleMakeAnotherTicket,
  };
}
