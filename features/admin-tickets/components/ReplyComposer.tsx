import { useState } from "react";
import { ReplyAttachmentPicker, type ReplyAttachmentValidationState } from "@/features/ticket-attachments";
import { replyBodySchema } from "@/features/tickets/schemas/reply";
import { WorkspaceError } from "../services/workspace";

type Props = {
  busy: boolean;
  closed: boolean;
  runAction: (action: () => Promise<void>, report: (message: string) => void) => Promise<void>;
  send: (body: string, file: File | null) => Promise<void>;
  refresh: () => Promise<void>;
};

export function ReplyComposer({ busy, closed, runAction, send, refresh }: Props) {
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [validation, setValidation] = useState<ReplyAttachmentValidationState>({ isValidating: false, error: null, rejectedFileName: null });
  const [resetKey, reset] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const parsed = replyBodySchema.safeParse(body);
  const disabled = busy || closed || needsRefresh || validation.isValidating || !!validation.error || !parsed.success;

  async function reload() {
    await refresh();
    setNeedsRefresh(false);
  }

  return <section className="space-y-3 rounded-lg border p-5">
    <h2 className="text-xl font-semibold">Reply to client</h2>
    {closed && <p>Reopen this ticket to send a reply.</p>}
    <form className="space-y-3" onSubmit={event => {
      event.preventDefault();
      if (disabled || !parsed.success) return;
      void runAction(async () => {
        setError("");
        setNotice("");
        try { await send(parsed.data, file); }
        catch (cause) {
          if (!(cause instanceof WorkspaceError) || cause.status >= 500) {
            setNeedsRefresh(true);
            setNotice("Check the conversation before retrying. Your reply may have been saved.");
          }
          throw cause;
        }
        setBody("");
        setFile(null);
        reset(n => n + 1);
        setNotice("Reply saved.");
        setNeedsRefresh(true);
        await reload();
      }, setError);
    }}>
      <label className="block">Message
        <textarea className="mt-1 block min-h-28 w-full rounded border p-3" value={body} disabled={closed || busy}
          onChange={event => setBody(event.target.value)} />
      </label>
      {body && !parsed.success && <p>{parsed.error.issues[0].message}</p>}
      <ReplyAttachmentPicker value={file} onChange={setFile} onValidationStateChange={setValidation} resetKey={resetKey} disabled={closed || busy} />
      <button disabled={disabled} className="rounded bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50">Send reply</button>
    </form>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    <button className="text-sm underline" disabled={busy} onClick={() => void runAction(async () => {
      setError("");
      await reload();
      setNotice("Conversation refreshed.");
    }, setError)}>Refresh conversation</button>
  </section>;
}
