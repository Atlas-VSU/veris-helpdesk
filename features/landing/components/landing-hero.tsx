import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DraggableCutouts } from "@/features/shared";
import styles from "./landing.module.css";

export function LandingHero() {
  return (
    <section className={styles.stage}>
      <div className={styles.copy}>
        <h1>
          How can <span className="block text-primary">we help?</span>
        </h1>
        <p className="mt-5 max-w-[56ch] text-[clamp(1rem,1.3vw,1.1875rem)] leading-[1.55] text-pretty">
          Submit a ticket to report an issue. If you already have a ticket, check its status or reply to the team.
        </p>
        <div className={styles.actions}>
          <Link
            href="/submit-ticket"
            className="rounded-panel bg-primary px-6 py-3 text-primary-foreground hover:bg-foreground"
          >
            Submit a ticket
          </Link>
          <Link
            href="/tickets"
            className="group flex min-h-11 items-center gap-2 text-primary underline-offset-4 hover:underline"
          >
            View my tickets
            <ArrowRight
              aria-hidden="true"
              size={18}
              className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
      <DraggableCutouts side="left" />
      <DraggableCutouts side="right" />
    </section>
  );
}
