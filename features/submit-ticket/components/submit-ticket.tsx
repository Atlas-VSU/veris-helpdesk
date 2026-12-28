"use client";

import { useEffect, useRef } from "react";
import { CompactIntro } from "@/features/shared";
import styles from "@/features/submit-ticket/components/ticket-folder.module.css";
import { AlertCircle } from "lucide-react";
import { useSubmitTicket } from "@/features/submit-ticket/hooks/use-submit-ticket";
import { TicketForm } from "@/features/submit-ticket/components/ticket-form";
import { TicketSuccessState } from "@/features/submit-ticket/components/ticket-success-state";

export function SubmitTicket() {
  const { confirmation, error, ...form } = useSubmitTicket();

  const alertRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      alertRef.current?.focus({ preventScroll: true });
      alertRef.current?.scrollIntoView({ block: "center" });
    }
  }, [error]);

  if (confirmation) {
    return (
      <div className="pt-12">
        <TicketSuccessState {...confirmation} onSubmitAnother={form.onCancel} />
      </div>
    );
  }

  return (
    <>
      <CompactIntro title={<>Submit a <span>Ticket</span></>}>
        Describe the issue and include any details that will help us reproduce it.
      </CompactIntro>

      {error && (
        <div
          className="mx-auto mb-6 flex max-w-3xl items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm font-medium text-destructive"
          ref={alertRef}
          role="alert"
          tabIndex={-1}
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className={styles.folder}>
        <TicketForm {...form} />
      </div>
    </>
  );
}
