// privacy/ — Contains the public privacy page explaining how client data, ticket information, and uploaded files are handled.

import { PrivacyBackButton } from "@/features/privacy/components/privacy-back-button";
import { PrivacyPolicySections } from "@/features/privacy/components/privacy-policy-sections";
import { privacyPolicy } from "@/features/privacy/data/privacy-policy";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16 text-[var(--palette-charcoal-olive)]">
      <div className="rounded-3xl border border-[var(--palette-stone)] bg-[var(--palette-warm-white)] p-6 shadow-soft md:p-10">
        <h1 className="mb-4 font-serif text-4xl font-semibold text-[var(--palette-dark-olive)]">
          {privacyPolicy.title}
        </h1>
        <PrivacyPolicySections />
        <PrivacyBackButton className="mt-4 inline-flex rounded-md bg-[var(--palette-dark-olive)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--palette-moss)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--palette-moss)] focus-visible:ring-offset-2">
          {privacyPolicy.contact.actionLabel}
        </PrivacyBackButton>
      </div>
    </main>
  );
}
