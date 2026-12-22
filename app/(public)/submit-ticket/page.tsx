"use client";

import { CompactIntro } from "@/features/shared";
import styles from "@/features/submit-ticket/components/ticket-folder.module.css";
import { AlertCircle } from "lucide-react";
import { useSubmitTicket } from "@/features/submit-ticket/hooks/use-submit-ticket";
import { TicketForm } from "@/features/submit-ticket/components/ticket-form";
import { TicketSuccessState } from "@/features/submit-ticket/components/ticket-success-state";

export default function SubmitTicketPage() {
  const {
    formData,
    errors,
    attachmentPreviewUrl,
    fileName,
    fileSize,
    fileInputKey,
    hasDraftContent,
    isAttachmentRejected,
    isValidatingAttachment,
    isSubmitting,
    hasSubmitted,
    ticketNumber,
    submittedData,
    error,
    handleInputChange,
    handleSelectChange,
    handleConsentChange,
    handleFileChange,
    handleDropFile,
    handleClearFile,
    captchaResetKey,
    handleCaptchaError,
    handleCaptchaTokenChange,
    handleSubmit,
    handleMakeAnotherTicket,
  } = useSubmitTicket();

  const content = hasSubmitted && ticketNumber && submittedData ? (
    <div className="pt-12">
      <TicketSuccessState
        ticketNumber={ticketNumber}
        email={submittedData.email}
        subject={submittedData.subject}
        service={submittedData.service}
        priority={submittedData.priority}
        description={submittedData.description}
        onSubmitAnother={handleMakeAnotherTicket}
      />
    </div>
  ) : (
    <>
      <CompactIntro title={<>Submit a <span>Ticket</span></>}>
        Describe the issue and include any details that will help us reproduce it.
      </CompactIntro>

      {error && (
        <div
          className="mx-auto mb-6 flex max-w-3xl items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className={styles.folder}>
        <TicketForm
          formData={formData}
          errors={errors}
          attachmentPreviewUrl={attachmentPreviewUrl}
          fileName={fileName}
          fileSize={fileSize}
          fileInputKey={fileInputKey}
          hasDraftContent={hasDraftContent}
          isAttachmentRejected={isAttachmentRejected}
          isValidatingAttachment={isValidatingAttachment}
          isSubmitting={isSubmitting}
          onCancel={handleMakeAnotherTicket}
          onConsentChange={handleConsentChange}
          onFileChange={handleFileChange}
          onClearFile={handleClearFile}
          onDropFile={handleDropFile}
          captchaResetKey={captchaResetKey}
          onCaptchaError={handleCaptchaError}
          onCaptchaTokenChange={handleCaptchaTokenChange}
          onInputChange={handleInputChange}
          onSelectChange={handleSelectChange}
          onSubmit={handleSubmit}
        />
      </div>
    </>
  );

  return (
    <main className="px-4 pb-16 sm:px-6">
      {content}
    </main>
  );
}
