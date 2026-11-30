"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  ImageIcon,
  Loader2,
  Paperclip,
  RefreshCw,
} from "lucide-react";
import {
  AttachmentDownloadRequestError,
  DEFAULT_SIGNED_URL_TTL_MS,
  fetchAttachmentDownloadUrl,
  getAttachmentDownloadErrorMessage,
} from "@/features/ticket-attachments/services/attachment-download-api";
import type {
  AttachmentDownloadControlProps,
  AttachmentDownloadErrorKind,
  AttachmentDownloadListProps,
} from "@/features/ticket-attachments/types";
import {
  formatAttachmentSize,
  getAttachmentTypeLabel,
  isImageAttachmentType,
} from "@/features/ticket-attachments/utils/format";
import { cn } from "@/lib/utils";

type DownloadStatusState =
  | { attachmentId: string; status: "idle" }
  | { attachmentId: string; status: "loading" }
  | { attachmentId: string; status: "opened"; url: string }
  | { attachmentId: string; status: "popup_blocked"; url: string }
  | { attachmentId: string; status: "expired" }
  | {
      attachmentId: string;
      status: "error";
      kind: AttachmentDownloadErrorKind;
      message: string;
    };

function AttachmentIcon({ fileType }: { fileType: string }) {
  if (isImageAttachmentType(fileType)) {
    return <ImageIcon aria-hidden="true" className="size-4 shrink-0" />;
  }
  if (fileType.trim().toLowerCase() === "application/pdf") {
    return <FileText aria-hidden="true" className="size-4 shrink-0" />;
  }
  return <Paperclip aria-hidden="true" className="size-4 shrink-0" />;
}

export function AttachmentDownloadControl({
  attachment,
  variant = "card",
  audience,
  onUnauthorized,
  signedUrlTtlMs = DEFAULT_SIGNED_URL_TTL_MS,
  className,
}: AttachmentDownloadControlProps) {
  const normalizedId = attachment.id?.trim() ?? "";
  const [downloadState, setDownloadState] = useState<DownloadStatusState>({
    attachmentId: normalizedId,
    status: "idle",
  });
  const abortControllerRef = useRef<AbortController | null>(null);
  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (expiryTimerRef.current) {
        clearTimeout(expiryTimerRef.current);
      }
    };
  }, [normalizedId]);

  const activeState: DownloadStatusState =
    downloadState.attachmentId === normalizedId
      ? downloadState
      : { attachmentId: normalizedId, status: "idle" };

  const isLoading = activeState.status === "loading";
  const isCompact = variant === "compact";
  const typeLabel = getAttachmentTypeLabel(attachment.file_type);
  const sizeLabel = formatAttachmentSize(attachment.file_size);

  function clearExpiryTimer() {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }
  }

  async function requestSignedLink() {
    if (!normalizedId || isLoading) {
      return;
    }

    clearExpiryTimer();
    abortControllerRef.current?.abort();

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setDownloadState({ attachmentId: normalizedId, status: "loading" });

    try {
      const data = await fetchAttachmentDownloadUrl(normalizedId, controller.signal);

      if (controller.signal.aborted) {
        return;
      }

      const ttlMs = Math.max(0, signedUrlTtlMs);
      expiryTimerRef.current = setTimeout(() => {
        setDownloadState((current) =>
          current.attachmentId === normalizedId &&
          (current.status === "opened" || current.status === "popup_blocked")
            ? { attachmentId: normalizedId, status: "expired" }
            : current,
        );
      }, ttlMs);

      const openedWindow =
        typeof window !== "undefined"
          ? window.open(data.url, "_blank", "noopener,noreferrer")
          : null;

      if (openedWindow) {
        setDownloadState({
          attachmentId: normalizedId,
          status: "opened",
          url: data.url,
        });
      } else {
        setDownloadState({
          attachmentId: normalizedId,
          status: "popup_blocked",
          url: data.url,
        });
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      const kind: AttachmentDownloadErrorKind =
        error instanceof AttachmentDownloadRequestError ? error.kind : "server";

      if (kind === "unauthorized") {
        onUnauthorized?.();
      }

      setDownloadState({
        attachmentId: normalizedId,
        status: "error",
        kind,
        message: getAttachmentDownloadErrorMessage(kind, audience),
      });
    }
  }

  const errorMessage =
    activeState.status === "error" ? activeState.message : null;
  const politeStatusMessage =
    activeState.status === "expired"
      ? "This temporary download link has expired. Request a fresh link to open the file."
      : activeState.status === "popup_blocked"
        ? "Your browser blocked opening the file automatically. Use the temporary link below or request a new one."
        : null;

  return (
    <div
      className={cn(
        "min-w-0 rounded-xl border border-border bg-card text-card-foreground",
        isCompact ? "p-2.5 sm:p-3" : "p-3 sm:p-3.5",
        activeState.status === "error" && "border-destructive/50",
        activeState.status === "expired" && "border-warning/60",
        className,
      )}
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground",
              isCompact ? "size-8" : "size-9",
            )}
          >
            <AttachmentIcon fileType={attachment.file_type} />
          </span>

          <div className="min-w-0">
            <p
              className={cn(
                "break-words font-semibold text-foreground",
                isCompact ? "text-xs sm:text-sm" : "text-sm",
              )}
              title={attachment.file_name}
            >
              {attachment.file_name}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {typeLabel} · {sizeLabel}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!normalizedId ? (
            <span className="inline-flex min-h-9 items-center rounded-lg bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
              Link unavailable
            </span>
          ) : (
            <button
              type="button"
              disabled={isLoading}
              aria-busy={isLoading ? "true" : undefined}
              onClick={() => void requestSignedLink()}
              className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-input bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors duration-fast hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
            >
              {isLoading ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="size-3.5 animate-spin motion-reduce:animate-none"
                  />
                  <span>
                    Preparing link...
                    <span className="sr-only"> for {attachment.file_name}</span>
                  </span>
                </>
              ) : activeState.status === "expired" ? (
                <>
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  <span>
                    Request new link
                    <span className="sr-only"> for {attachment.file_name}</span>
                  </span>
                </>
              ) : activeState.status === "error" ? (
                <>
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  <span>
                    Try again
                    <span className="sr-only"> for {attachment.file_name}</span>
                  </span>
                </>
              ) : (
                <>
                  <Download aria-hidden="true" className="size-3.5 text-primary" />
                  <span>
                    Open file
                    <span className="sr-only"> {attachment.file_name}</span>
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {activeState.status === "opened" && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
          <span>Temporary link opened in a new tab.</span>
          <button
            type="button"
            onClick={() => void requestSignedLink()}
            className="inline-flex min-h-7 items-center gap-1 rounded-md px-1.5 font-semibold text-link underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <RefreshCw aria-hidden="true" className="size-3" />
            <span>
              Request new link
              <span className="sr-only"> for {attachment.file_name}</span>
            </span>
          </button>
        </div>
      )}

      {activeState.status === "popup_blocked" && (
        <div className="mt-2.5 flex flex-col gap-2 rounded-lg border border-warning/50 bg-warning-muted px-3 py-2 text-xs text-warning-foreground">
          <div className="flex items-start gap-1.5">
            <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{politeStatusMessage}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={activeState.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 font-semibold text-primary-foreground transition-colors duration-fast hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <ExternalLink aria-hidden="true" className="size-3.5" />
              <span>
                Open temporary link
                <span className="sr-only"> for {attachment.file_name}</span>
              </span>
            </a>
            <button
              type="button"
              onClick={() => void requestSignedLink()}
              className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-input bg-card px-2.5 py-1 font-semibold text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <RefreshCw aria-hidden="true" className="size-3" />
              <span>
                Request new link
                <span className="sr-only"> for {attachment.file_name}</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {activeState.status === "expired" && (
        <div className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-warning/50 bg-warning-muted px-3 py-2 text-xs text-warning-foreground">
          <Clock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span>{politeStatusMessage}</span>
        </div>
      )}

      {/* Persistent status and alert containers keep announcements reliable across state changes. */}
      <div
        role="status"
        className="sr-only"
      >
        {politeStatusMessage ?? ""}
      </div>

      <div
        role="alert"
        className={cn(
          "text-xs font-medium text-destructive",
          errorMessage
            ? "mt-2.5 flex items-start gap-1.5 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2"
            : "sr-only",
        )}
      >
        {errorMessage && (
          <>
            <AlertCircle aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span>{errorMessage}</span>
          </>
        )}
      </div>
    </div>
  );
}

export function AttachmentDownloadList({
  attachments,
  variant = "card",
  audience,
  onUnauthorized,
  signedUrlTtlMs,
  emptyMessage,
  ariaLabel = "Attachments",
  className,
}: AttachmentDownloadListProps) {
  if (attachments.length === 0) {
    if (!emptyMessage) return null;
    return (
      <p className={cn("text-sm leading-6 text-muted-foreground", className)}>
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul
      role="list"
      aria-label={ariaLabel}
      className={cn(variant === "compact" ? "space-y-2" : "space-y-3", className)}
    >
      {attachments.map((attachment, index) => (
        <li
          key={attachment.id ?? `${attachment.file_name}-${attachment.file_size}-${index}`}
        >
          <AttachmentDownloadControl
            attachment={attachment}
            variant={variant}
            audience={audience}
            onUnauthorized={onUnauthorized}
            signedUrlTtlMs={signedUrlTtlMs}
          />
        </li>
      ))}
    </ul>
  );
}
