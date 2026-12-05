"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { privacyPolicy } from "@/features/privacy/data/privacy-policy";
import { PrivacyPolicySections } from "@/features/privacy/components/privacy-policy-sections";

// Opens the policy in a pop-up so the Submit Ticket form (and its attached file) stays in place.
export function PrivacyPolicyDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger type="button" className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {privacyPolicy.title}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-modal bg-black/30 transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-modal flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl border border-[var(--palette-stone)] bg-[var(--palette-warm-white)] text-[var(--palette-charcoal-olive)] shadow-float transition-[opacity,transform] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--palette-stone)] px-6 py-5 md:px-8">
            <Dialog.Title className="font-serif text-2xl font-semibold text-[var(--palette-dark-olive)] md:text-3xl">
              {privacyPolicy.title}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close privacy policy"
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-[var(--palette-dark-olive)] hover:bg-[var(--palette-stone)]/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-6 py-6 md:px-8">
            <PrivacyPolicySections sectionHeading="h3" />
          </div>
          <div className="flex justify-end border-t border-[var(--palette-stone)] px-6 py-4 md:px-8">
            <Dialog.Close className="rounded-md bg-[var(--palette-dark-olive)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--palette-moss)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--palette-moss)] focus-visible:ring-offset-2">
              Close
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
