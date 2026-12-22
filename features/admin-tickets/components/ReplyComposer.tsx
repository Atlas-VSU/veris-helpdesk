"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquareReply,
  RefreshCw,
  Send,
  TriangleAlert,
} from "lucide-react";
import {
  ReplyAttachmentPicker,
  type ReplyAttachmentValidationState,
} from "@/features/ticket-attachments";
import { replyBodySchema } from "@/features/tickets/schemas/reply";
import { cn } from "@/lib/utils";
import { WorkspaceError } from "../services/workspace";

type Props = {
  busy: boolean;
  closed: boolean;
  runAction: (
    action: () => Promise<void>,
    report: (message: string) => void,
  ) => Promise<void>;
  send: (body: string, file: File | null) => Promise<void>;
  refresh: () => Promise<void>;
};

const MAX_REPLY_CHARS = 5000;

export function ReplyComposer({
  busy,
  closed,
  runAction,
  send,
  refresh,
}: Props) {
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<ReplyAttachmentValidationState>({
    isValidating: false,
    error: null,
    rejectedFileName: null,
  });
  const [resetKey, reset] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsRefresh, setNeedsRefresh] = useState(false);

  const parsed = replyBodySchema.safeParse(body);
  const trimmedLength = body.trim().length;
  const bodyError =
    body && !parsed.success ? parsed.error.issues[0]?.message ?? "" : "";
  const hasBodyError = Boolean(bodyError);
  const disabled =
    busy ||
    closed ||
    needsRefresh ||
    validation.isValidating ||
    !!validation.error ||
    !parsed.success;

  async function reload() {
    await refresh();
    setNeedsRefresh(false);
  }

  return (
    <section
      aria-labelledby="reply-composer-heading"
      className="rounded-paper border border-border bg-card p-5 text-card-foreground sm:p-6"
    >
      <div className="flex items-start gap-3 border-b border-border pb-4">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
        >
          <MessageSquareReply className="size-4" />
        </span>
        <div className="min-w-0">
          <h2
            id="reply-composer-heading"
            className="tracking-tight text-lg font-bold leading-tight text-foreground"
          >
            Reply to client
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Posted to the conversation thread and emailed to the requester.
          </p>
        </div>
      </div>

      {closed && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/55 bg-warning-muted px-3.5 py-3 text-sm text-foreground">
          <Lock
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-warning-foreground"
          />
          <p>This ticket is closed. Reopen this ticket to send a reply.</p>
        </div>
      )}

      <form
        className="mt-4 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (disabled || !parsed.success) return;
          void runAction(async () => {
            setError("");
            setNotice("");
            try {
              await send(parsed.data, file);
            } catch (cause) {
              if (!(cause instanceof WorkspaceError) || cause.status >= 500) {
                setNeedsRefresh(true);
                setNotice(
                  "Check the conversation before retrying. Your reply may have been saved.",
                );
              }
              throw cause;
            }
            setBody("");
            setFile(null);
            reset((n) => n + 1);
            setNotice("Reply saved.");
            setNeedsRefresh(true);
            await reload();
          }, setError);
        }}
      >
        <div>
          <label className="block">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-foreground">
                Message
              </span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  trimmedLength > MAX_REPLY_CHARS
                    ? "font-semibold text-destructive"
                    : "text-muted-foreground",
                )}
              >
                {trimmedLength.toLocaleString()} / {MAX_REPLY_CHARS.toLocaleString()}
              </span>
            </span>
            <textarea
              rows={5}
              value={body}
              disabled={closed || busy}
              aria-invalid={hasBodyError ? "true" : undefined}
              placeholder={
                closed
                  ? "Reopen this ticket to write a reply…"
                  : "Write a clear, helpful update for the client…"
              }
              onChange={(event) => setBody(event.target.value)}
              className={cn(
                "mt-1.5 block min-h-32 w-full resize-y rounded-control border bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground sm:text-base",
                hasBodyError ? "border-destructive" : "border-input",
              )}
            />
          </label>
          {bodyError && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-destructive">
              <AlertCircle
                aria-hidden="true"
                className="size-3.5 shrink-0"
              />
              <span>{bodyError}</span>
            </p>
          )}
        </div>

        <ReplyAttachmentPicker
          value={file}
          onChange={setFile}
          onValidationStateChange={setValidation}
          resetKey={resetKey}
          disabled={closed || busy}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <button
            type="submit"
            disabled={disabled}
            className="focus-on-brand inline-flex min-h-control items-center justify-center gap-2 rounded-control bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-[background-color,box-shadow] duration-fast hover:bg-primary/95 hover:shadow-[inset_0_0_0_1px_var(--foreground)] active:shadow-[inset_0_0_0_2px_var(--foreground)] disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none"
          >
            {busy ? (
              <>
                <Loader2
                  aria-hidden="true"
                  className="size-4 motion-safe:animate-spin"
                />
                <span>Sending…</span>
              </>
            ) : (
              <>
                <Send aria-hidden="true" className="size-4" />
                <span>Send reply</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void runAction(async () => {
                setError("");
                await reload();
                setNotice("Conversation refreshed.");
              }, setError)
            }
            className={cn(
              "inline-flex min-h-control items-center justify-center gap-1.5 rounded-control border px-3.5 py-2 text-sm font-semibold transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-ring disabled:border-border disabled:bg-muted disabled:text-muted-foreground",
              needsRefresh
                ? "border-warning bg-warning-muted text-foreground hover:bg-accent"
                : "border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-4", busy && "motion-safe:animate-spin")}
            />
            <span>Refresh conversation</span>
          </button>
        </div>
      </form>

      {notice && (
        <div
          role="status"
          className={cn(
            "mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm text-foreground",
            needsRefresh
              ? "border-warning/60 bg-warning-muted"
              : "border-primary/30 bg-success-muted",
          )}
        >
          {needsRefresh ? (
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-warning-foreground"
            />
          ) : (
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
          )}
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/45 bg-destructive/5 px-3.5 py-3 text-sm font-medium text-destructive"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <span>{error}</span>
        </div>
      )}
    </section>
  );
}
