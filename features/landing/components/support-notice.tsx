import { Clock3 } from "lucide-react";

export function SupportNotice() {
  return (
    <div className="mx-auto mt-4 flex w-[92%] max-w-6xl flex-wrap items-center justify-center gap-2 border-y py-8 text-center text-primary sm:text-lg">
      <Clock3 aria-hidden="true" className="size-5 shrink-0" />
      <p>
        <strong>Expected response time:</strong> Within 6-12 hours.
      </p>
    </div>
  );
}
