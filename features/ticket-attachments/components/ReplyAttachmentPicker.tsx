"use client";

import { ChangeEvent, DragEvent, useId, useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  FileText,
  ImageIcon,
  Loader2,
  Paperclip,
  RefreshCw,
  X,
} from "lucide-react";
import { Label } from "@/components/ui/label";
import { ACCEPTED_ATTACHMENT_INPUT_TYPES } from "@/features/submit-ticket/attachment-validation";
import { useReplyAttachment } from "@/features/ticket-attachments/hooks/use-reply-attachment";
import type { ReplyAttachmentPickerProps } from "@/features/ticket-attachments/types";
import {
  formatAttachmentSize,
  getAttachmentTypeLabel,
  isImageAttachmentType,
} from "@/features/ticket-attachments/utils/format";
import { cn } from "@/lib/utils";

export type SingleFileSelectionResult =
  | { status: "empty" }
  | { status: "multiple" }
  | { status: "single"; file: File };

export function getSingleFileFromList(
  files: FileList | readonly File[] | null | undefined,
): SingleFileSelectionResult {
  if (!files || files.length === 0) {
    return { status: "empty" };
  }

  if (files.length > 1) {
    return { status: "multiple" };
  }

  const file = "item" in files ? files.item(0) : files[0];
  return file ? { status: "single", file } : { status: "empty" };
}

export function ReplyAttachmentPicker({
  value,
  onChange,
  onValidationStateChange,
  externalError = null,
  disabled = false,
  resetKey,
  label = "Attachment",
  name = "attachment",
  className,
}: ReplyAttachmentPickerProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const errorId = `${inputId}-error`;

  const {
    isValidating,
    validatingFileName,
    validationError,
    rejectedFileName,
    previewUrl,
    inputKey,
    selectFile,
    rejectMultipleFiles,
    clearFile,
    dismissRejection,
  } = useReplyAttachment({
    value,
    onChange,
    onValidationStateChange,
    resetKey,
  });

  const displayError = validationError ?? (externalError?.trim() || null);
  const hasError = Boolean(displayError);
  const describedBy = hasError ? `${helpId} ${errorId}` : helpId;

  function openFilePicker() {
    if (disabled || isValidating) return;
    if (inputRef.current) {
      // Allow re-selecting the same filename after fixing or dismissing a rejection.
      inputRef.current.value = "";
      inputRef.current.click();
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const selection = getSingleFileFromList(event.target.files);
    if (selection.status === "empty") {
      // Keep the current attachment intact if the user cancels the OS dialog during Replace.
      return;
    }
    if (selection.status === "multiple") {
      rejectMultipleFiles();
      return;
    }
    void selectFile(selection.file);
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    if (disabled || isValidating) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (disabled || isValidating) return;
    event.preventDefault();
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (disabled || isValidating) return;
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled || isValidating) return;

    const selection = getSingleFileFromList(event.dataTransfer.files);
    if (selection.status === "multiple") {
      rejectMultipleFiles();
      return;
    }
    if (selection.status === "single") {
      void selectFile(selection.file);
    }
  }

  const containerStateClass = disabled
    ? "border-border bg-muted text-muted-foreground"
    : isDragging
      ? "border-primary bg-primary/5 ring-2 ring-ring/25"
      : hasError
        ? "border-destructive/70 bg-destructive/5"
        : value
          ? "border-border bg-card"
          : "border-dashed border-border bg-muted/35";

  const isSelectedImage = value ? isImageAttachmentType(value.type) : false;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <Label htmlFor={inputId} className="text-sm font-semibold text-foreground">
          {label}{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <p id={helpId} className="text-xs text-muted-foreground">
          1 file · JPG, PNG, or PDF · up to 10 MB
        </p>
      </div>

      <input
        ref={inputRef}
        key={inputKey}
        id={inputId}
        name={name}
        type="file"
        tabIndex={-1}
        accept={ACCEPTED_ATTACHMENT_INPUT_TYPES}
        disabled={disabled || isValidating}
        aria-invalid={hasError ? "true" : "false"}
        aria-describedby={describedBy}
        onChange={handleInputChange}
        className="sr-only"
      />

      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "rounded-xl border p-3 transition-colors duration-fast",
          containerStateClass,
        )}
      >
        {isValidating ? (
          <div
            aria-busy="true"
            className="flex min-h-11 items-center gap-2.5 text-sm font-medium text-muted-foreground"
          >
            <Loader2
              aria-hidden="true"
              className="size-4 shrink-0 animate-spin motion-reduce:animate-none"
            />
            <span className="truncate">
              Verifying {validatingFileName ?? "file"}...
            </span>
          </div>
        ) : value ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              {previewUrl ? (
                <Image
                  src={previewUrl}
                  alt={`Preview of ${value.name}`}
                  width={48}
                  height={48}
                  unoptimized
                  className="size-12 shrink-0 rounded-lg border border-border bg-muted/40 object-cover"
                />
              ) : (
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  {isSelectedImage ? (
                    <ImageIcon aria-hidden="true" className="size-5" />
                  ) : (
                    <FileText aria-hidden="true" className="size-5" />
                  )}
                </span>
              )}

              <div className="min-w-0">
                <p
                  className="truncate text-sm font-semibold text-foreground"
                  title={value.name}
                >
                  {value.name}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {getAttachmentTypeLabel(value.type)} · {formatAttachmentSize(value.size)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={disabled}
                aria-describedby={describedBy}
                onClick={openFilePicker}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:bg-muted disabled:text-muted-foreground"
              >
                <RefreshCw aria-hidden="true" className="size-3.5" />
                <span>
                  Replace<span className="sr-only"> {value.name}</span>
                </span>
              </button>

              <button
                type="button"
                disabled={disabled}
                onClick={clearFile}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-3 py-1.5 text-xs font-semibold text-destructive transition-colors duration-fast hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
              >
                <X aria-hidden="true" className="size-3.5" />
                <span>
                  Remove<span className="sr-only"> {value.name}</span>
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={disabled}
                aria-describedby={describedBy}
                onClick={openFilePicker}
                className="inline-flex min-h-9 shrink-0 items-center gap-2 rounded-lg border border-input bg-card px-3 py-1.5 text-sm font-semibold text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
              >
                <Paperclip aria-hidden="true" className="size-4 text-primary" />
                <span>{hasError ? "Choose another file" : "Attach file"}</span>
              </button>

              <span className="text-xs text-muted-foreground">
                {isDragging
                  ? "Drop file here to attach"
                  : disabled
                    ? "Attachments are disabled for this reply."
                    : "or drag and drop a file here"}
              </span>
            </div>

            {rejectedFileName && (
              <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-destructive/30 bg-card px-2.5 py-1 text-xs font-semibold text-destructive">
                <span className="max-w-44 truncate" title={rejectedFileName}>
                  {rejectedFileName}
                </span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={dismissRejection}
                  className="inline-flex size-6 shrink-0 items-center justify-center rounded-md hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <X aria-hidden="true" className="size-3.5" />
                  <span className="sr-only">Dismiss rejected file {rejectedFileName}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Persistent alert container so screen readers reliably announce newly populated rejections. */}
      <div
        className={cn(
          "text-xs font-medium text-destructive",
          hasError ? "flex items-start justify-between gap-2 pt-0.5" : "sr-only",
        )}
      >
        <div id={errorId} role="alert" className="flex items-start gap-1.5">
          {hasError && (
            <>
              <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              <span>{displayError}</span>
            </>
          )}
        </div>

        {validationError && !rejectedFileName && (
          <button
            type="button"
            disabled={disabled}
            onClick={dismissRejection}
            className="inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-xs font-semibold text-destructive underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
