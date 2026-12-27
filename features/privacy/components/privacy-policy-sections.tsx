import { privacyPolicy } from "@/features/privacy/entities/privacy-policy";

// The policy body, shared by the /privacy page and the Submit Ticket pop-up.
// The title is left to the caller, which also picks the section heading level
// (h2 under the page's h1, h3 under the pop-up's h2).
export function PrivacyPolicySections({ sectionHeading: SectionHeading = "h2" }: { sectionHeading?: "h2" | "h3" }) {
  return (
    <>
      {SectionHeading === "h3" && <p className="font-semibold text-primary">{privacyPolicy.status}</p>}
      <p className="mt-2 text-sm text-muted-foreground">{privacyPolicy.updatedLabel}</p>
      <p className="mt-6 leading-7 text-foreground">{privacyPolicy.introduction}</p>

      <div className="mt-6 divide-y divide-border">
        {privacyPolicy.sections.map((section, index) => (
          <section key={section.heading} className="scroll-mt-26 py-6" id={SectionHeading === "h2" ? `section-${index + 1}` : undefined}>
            <SectionHeading className="font-serif text-[clamp(1.25rem,2.2vw,1.625rem)] leading-snug font-semibold text-primary">
              {section.heading}
            </SectionHeading>
            <p className="mt-3 max-w-[72ch] leading-7 text-foreground">{section.body}</p>
          </section>
        ))}
      </div>

      <p className="border-t border-border pt-6 text-sm text-muted-foreground">
        {privacyPolicy.contact.label}
      </p>
    </>
  );
}
