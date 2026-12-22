// privacy/ — Contains the public privacy page explaining how client data, ticket information, and uploaded files are handled.

import { PrivacyBackButton } from "@/features/privacy/components/privacy-back-button";
import { PrivacyPolicySections } from "@/features/privacy/components/privacy-policy-sections";
import { privacyPolicy } from "@/features/privacy/data/privacy-policy";

import { CompactIntro } from "@/features/shared";

export default function PrivacyPage() {
  const contents = (
    <ul className="mt-3 grid gap-0.5 leading-snug">
      {privacyPolicy.sections.map(({ heading }, index) => (
        <li key={heading}>
          <a className="block py-2 underline-offset-4 hover:text-primary hover:underline" href={`#section-${index + 1}`}>{heading}</a>
        </li>
      ))}
    </ul>
  );

  return (
    <main>
      <CompactIntro title={<>Privacy <span>Policy</span></>}>
        {privacyPolicy.status}
      </CompactIntro>
      <div className="mx-auto grid w-[92%] max-w-6xl items-start gap-6 pb-20 min-[960px]:grid-cols-[15rem_minmax(0,1fr)] min-[960px]:gap-12">
        <nav aria-label="On this page" className="sticky top-26 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto border-l border-border py-2 pr-3 pl-4 min-[960px]:block">
          <p className="font-bold text-primary">On this page</p>
          {contents}
        </nav>
        <details className="rounded-2xl border border-border bg-card px-5 py-4 min-[960px]:hidden">
          <summary className="cursor-pointer font-bold text-primary">On this page</summary>
          <nav aria-label="On this page">{contents}</nav>
        </details>
        <article aria-label={privacyPolicy.title} className="min-w-0 rounded-paper border border-border bg-card p-[clamp(20px,4vw,44px)] text-[1.0625rem] leading-[1.7] shadow-soft [overflow-wrap:anywhere]">
          <PrivacyPolicySections />
          <PrivacyBackButton className="mt-5 inline-flex min-h-11 items-center rounded-full bg-primary px-6 font-semibold text-primary-foreground hover:bg-foreground">
            {privacyPolicy.contact.actionLabel}
          </PrivacyBackButton>
        </article>
      </div>
    </main>
  );
}
