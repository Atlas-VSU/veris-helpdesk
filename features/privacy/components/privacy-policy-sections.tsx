import { privacyPolicy } from "@/features/privacy/data/privacy-policy";

// The policy body, shared by the /privacy page and the Submit Ticket pop-up.
// The title is left to the caller, which also picks the section heading level
// (h2 under the page's h1, h3 under the pop-up's h2).
export function PrivacyPolicySections({ sectionHeading: SectionHeading = "h2" }: { sectionHeading?: "h2" | "h3" }) {
  return (
    <>
      <p className="w-fit rounded-full bg-[var(--palette-clay)]/20 px-3 py-1 text-sm font-medium text-[var(--palette-dark-olive)]">
        {privacyPolicy.status}
      </p>
      <p className="mt-2 text-sm text-[var(--palette-gray-olive)]">{privacyPolicy.updatedLabel}</p>
      <p className="mt-6 leading-7 text-[var(--palette-dark-olive)]">{privacyPolicy.introduction}</p>

      <div className="mt-10 space-y-8">
        {privacyPolicy.sections.map((section) => (
          <section key={section.heading}>
            <SectionHeading className="font-serif text-xl font-semibold text-[var(--palette-dark-olive)]">
              {section.heading}
            </SectionHeading>
            <p className="mt-2 leading-7 text-[var(--palette-dark-olive)]">{section.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-10 border-t border-[var(--palette-stone)] pt-6 text-sm text-[var(--palette-gray-olive)]">
        {privacyPolicy.contact.label}
      </p>
    </>
  );
}
