// Defines the custom 404-style page shown when a requested route or resource cannot be found.

import Link from "next/link";
import { ErrorPaper, errorPaperActionClassName, LandingBackdrop } from "@/features/shared";
import styles from "@/features/shared/components/PublicMotion.module.css";

export default function NotFoundPage() {
  return (
    <div className={`relative isolate flex flex-1 flex-col overflow-clip ${styles.routeContent}`}>
      <LandingBackdrop />
      <ErrorPaper
        title={<>Page <span>not found</span></>}
        message="The page you requested does not exist or may have moved."
      >
        <Link className={errorPaperActionClassName} href="/">
          Return home
        </Link>
      </ErrorPaper>
    </div>
  );
}
