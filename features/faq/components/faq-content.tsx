import { CardArtwork, CompactIntro } from "@/features/shared";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { faqItems } from "@/features/faq/entities/faq-items";

export function FaqContent() {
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
