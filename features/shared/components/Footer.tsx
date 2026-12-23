import Link from "next/link";
import styles from "./PublicMotion.module.css";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-background pt-10 pb-6">
      <div className="mx-auto grid w-[92%] max-w-6xl gap-x-6 gap-y-7 sm:grid-cols-[1fr_auto]">
        <Link
          href="/"
          aria-label="VERIS Helpdesk home"
          className={`${styles.footerBrand} w-fit font-serif text-2xl tracking-tight text-primary underline-offset-4 hover:underline`}
        >
          VERIS Helpdesk
        </Link>

        <nav
          aria-label="Footer navigation"
          className={`${styles.footerNav} flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground`}
        >
          <Link
            href="/privacy"
            className="underline-offset-4 hover:underline"
          >
            Privacy &amp; Policy
          </Link>

          <Link
            href="/faq"
            className="underline-offset-4 hover:underline"
          >
            FAQ
          </Link>

          <Link
            href="/admin/login"
            className="underline-offset-4 hover:underline"
          >
            Admin Portal
          </Link>
        </nav>

        <div className={`${styles.footerLower} flex flex-col items-center justify-between gap-3 border-t border-border pt-5 text-center sm:col-span-2 sm:flex-row-reverse`}>
          <a href="#" className="text-sm underline-offset-4 hover:underline">
            Back to top &uarr;
          </a>
          <p className="text-xs">
            &copy; {new Date().getFullYear()} VERIS Systems. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
