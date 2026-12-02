"use client";

import { useEffect, useRef, useState } from "react";
import {
  hasAcceptedAttachmentSignature,
  validateAttachmentMetadata,
} from "@/features/submit-ticket/attachment-validation";
import type { ReplyAttachmentValidationState } from "@/features/ticket-attachments/types";
import { isImageAttachmentType } from "@/features/ticket-attachments/utils/format";

type RejectedFileState = {
  fileName: string | null;
  error: string;
  resetKey: number | undefined;
};

type PreviewState = {
  file: File;
  url: string;
};

export type UseReplyAttachmentOptions = {
  value: File | null;
  onChange: (file: File | null) => void;
  onValidationStateChange?: (state: ReplyAttachmentValidationState) => void;
  resetKey?: number;
};

const SIGNATURE_MISMATCH_ERROR = "The file contents do not match its declared type.";
export const MULTIPLE_FILES_ERROR = "Choose one file at a time";

export function useReplyAttachment({
  value,
  onChange,
  onValidationStateChange,
  resetKey,
}: UseReplyAttachmentOptions) {
  const [isValidating, setIsValidating] = useState(false);
  const [validatingFileName, setValidatingFileName] = useState<string | null>(null);
  const [rejectedState, setRejectedState] = useState<RejectedFileState | null>(null);
  const [previewState, setPreviewState] = useState<PreviewState | null>(null);
  const [inputResetCount, setInputResetCount] = useState(0);
  const validationIdRef = useRef(0);

  useEffect(() => {
    const objectUrl = previewState?.url;
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [previewState]);

  const activeRejection =
    rejectedState && rejectedState.resetKey === resetKey ? rejectedState : null;
  const activePreviewUrl =
    value && previewState?.file === value ? previewState.url : null;

  function emitValidationState(next: ReplyAttachmentValidationState) {
    onValidationStateChange?.(next);
  }

  async function selectFile(file: File | null) {
    if (!file) return;

    const validationId = ++validationIdRef.current;
    const metadataError = validateAttachmentMetadata(file);

    if (metadataError) {
      setIsValidating(false);
      setValidatingFileName(null);
      setPreviewState(null);
      setRejectedState({ fileName: file.name, error: metadataError, resetKey });
      setInputResetCount((count) => count + 1);
      onChange(null);
      emitValidationState({
        isValidating: false,
        error: metadataError,
        rejectedFileName: file.name,
      });
      return;
    }

    setIsValidating(true);
    setValidatingFileName(file.name);
    setRejectedState(null);
    emitValidationState({
      isValidating: true,
      error: null,
      rejectedFileName: null,
    });

    let hasValidSignature = false;
    try {
      hasValidSignature = await hasAcceptedAttachmentSignature(file);
    } catch {
      hasValidSignature = false;
    }

    if (validationId !== validationIdRef.current) {
      return;
    }

    setIsValidating(false);
    setValidatingFileName(null);

    if (!hasValidSignature) {
      setPreviewState(null);
      setRejectedState({
        fileName: file.name,
        error: SIGNATURE_MISMATCH_ERROR,
        resetKey,
      });
      setInputResetCount((count) => count + 1);
      onChange(null);
      emitValidationState({
        isValidating: false,
        error: SIGNATURE_MISMATCH_ERROR,
        rejectedFileName: file.name,
      });
      return;
    }

    setRejectedState(null);
    setPreviewState(
      isImageAttachmentType(file.type)
        ? { file, url: URL.createObjectURL(file) }
        : null,
    );
    onChange(file);
    emitValidationState({
      isValidating: false,
      error: null,
      rejectedFileName: null,
    });
  }

  function rejectMultipleFiles() {
    // Preserve any existing valid attachment while alerting the user to drop one file at a time.
    setRejectedState({
      fileName: null,
      error: MULTIPLE_FILES_ERROR,
      resetKey,
    });
    emitValidationState({
      isValidating: false,
      error: MULTIPLE_FILES_ERROR,
      rejectedFileName: null,
    });
  }

  function clearFile() {
    validationIdRef.current += 1;
    setIsValidating(false);
    setValidatingFileName(null);
    setRejectedState(null);
    setPreviewState(null);
    setInputResetCount((count) => count + 1);
    onChange(null);
    emitValidationState({
      isValidating: false,
      error: null,
      rejectedFileName: null,
    });
  }

  function dismissRejection() {
    setRejectedState(null);
    setInputResetCount((count) => count + 1);
    emitValidationState({
      isValidating: false,
      error: null,
      rejectedFileName: null,
    });
  }

  return {
    isValidating,
    validatingFileName,
    validationError: activeRejection?.error ?? null,
    rejectedFileName: activeRejection?.fileName ?? null,
    previewUrl: activePreviewUrl,
    inputKey: `${resetKey ?? 0}-${inputResetCount}`,
    selectFile,
    rejectMultipleFiles,
    clearFile,
    dismissRejection,
  };
}
