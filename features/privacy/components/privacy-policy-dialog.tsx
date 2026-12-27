"use client";

import { DialogArtwork } from "@/features/shared/components/DialogArtwork";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { privacyPolicy } from "@/features/privacy/entities/privacy-policy";
import { PrivacyPolicySections } from "@/features/privacy/components/privacy-policy-sections";

// Opens the policy in a pop-up so the Submit Ticket form (and its attached file) stays in place.
export function PrivacyPolicyDialog() {
  return (
    <Dialog.Root>
      <Dialog.Trigger type="button" className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {privacyPolicy.title}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-modal bg-overlay transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-modal flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden dialog-panel">
          <div className="relative shrink-0 border-b border-border">
            <DialogArtwork />
            <Dialog.Title className="px-6 py-5 pr-16 font-serif text-3xl font-medium tracking-[-0.045em] md:px-8 md:pr-20 md:text-4xl">
              {privacyPolicy.title}
            </Dialog.Title>
            <Dialog.Close
              aria-label="Close privacy policy"
              className="dialog-close absolute right-3.5 top-3.5"
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-6 py-6 md:px-8">
            <PrivacyPolicySections sectionHeading="h3" />
          </div>
          <div className="flex justify-end border-t border-[var(--palette-stone)] px-6 py-4 md:px-8">
            <Dialog.Close className="min-h-11 rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-foreground">
              Close
            </Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
