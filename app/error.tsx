"use client";

import { RetryError } from "@/features/shared/components/ErrorPaper";
import { LandingBackdrop } from "@/features/shared/components/LandingBackdrop";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="relative isolate flex flex-1 flex-col overflow-clip">
      <LandingBackdrop />
      <RetryError retry={retry} />
    </div>
  );
}
