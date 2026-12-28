"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import type { BackRouter } from "@/features/privacy/entities/types";

// Go back to the page the visitor came from. If the policy was opened directly
// (no earlier page in this tab), go to the home page instead.
export function returnToPreviousPage(router: BackRouter, historyLength: number) {
  if (historyLength > 1) router.back();
  else router.push("/");
}

export function PrivacyBackButton({ children, className }: { children: ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => returnToPreviousPage(router, window.history.length)}
    >
      {children}
    </button>
  );
}
