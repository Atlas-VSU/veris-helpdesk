import { CardArtwork, CompactIntro } from "@/features/shared";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";

const faqItems = [
  {
    question: "How do I submit a support ticket?",
    answer:
      "Complete the submit ticket form with your contact details, service, priority, and a description of the issue. Include as much detail as possible so our support team can help you quickly.",
  },
  {
    question: "How can I check the status of my ticket?",
    answer:
      "Use the My Tickets area after verifying your email address. You can search your tickets and filter them by their current status.",
  },
  {
    question: "What do the priority levels mean?",
    answer:
      "Low is for minor issues with little or no impact. Medium is for standard requests. High is for issues affecting an important feature or multiple users. Urgent is for a system outage or critical issue requiring immediate attention.",
  },
  {
    question: "How long does it take to receive a response?",
    answer:
      "Our support team aims to respond within 6-12 hours.",
  },
  {
    question: "What file types can I attach?",
    answer:
      "Attachments should be JPG, PNG, or PDF files and must be no larger than 10MB.",
  },
  {
    question: "What should I do if I cannot access my tickets?",
    answer:
      "Start the email verification process again using the email address associated with your tickets. If you still need help, submit a new support request.",
  },
];

export default function FaqPage() {
  return (
    <main className="pb-16 max-[680px]:pt-3">
      <CompactIntro title={<>Frequently Asked <span>Questions</span></>}>
        Find quick answers about submitting and tracking your support requests.
      </CompactIntro>
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <section aria-label="Frequently asked questions" className="relative isolate overflow-hidden rounded-paper border border-border bg-card px-5 pb-4 pt-16 sm:px-9 sm:pt-9">
          <CardArtwork />
          <h2 className="mb-3 font-serif text-2xl font-bold tracking-tight sm:mr-28 sm:text-3xl">Help center</h2>
          {faqItems.map((item) => (
            <details
              className="group border-b border-border last:border-0"
              key={item.question}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 font-bold hover:text-primary sm:text-lg [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-muted-foreground motion-safe:transition-transform group-open:rotate-180" />
              </summary>
              <p className="pb-5 leading-relaxed text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </section>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <h2 className="text-lg">Still need help?</h2>
          <Link
            className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition-colors hover:bg-foreground"
            href="/submit-ticket"
          >
            Submit a ticket
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
