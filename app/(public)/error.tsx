// Defines the error boundary UI shown when an unexpected runtime error occurs within this route segment or its children.
'use client';

import { ErrorPaper, errorPaperActionClassName } from "@/features/shared";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <ErrorPaper
      title="Something went wrong"
      message="We could not complete your request. Please try again."
    >
      <button
        className={errorPaperActionClassName}
        type="button"
        onClick={() => retry()}
      >
        Try again
      </button>
    </ErrorPaper>
  );
}
