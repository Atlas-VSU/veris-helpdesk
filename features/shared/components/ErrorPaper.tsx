export const errorPaperActionClassName =
  "mt-6 inline-flex min-h-11 cursor-pointer items-center rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

export function ErrorPaper({
  title,
  message,
  children,
}: {
  title: React.ReactNode;
  message: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 flex-col items-center overflow-y-auto px-5 py-12 text-center">
      <div className="my-auto">
        <h1 className="text-[clamp(2.25rem,5.2vw,5rem)] leading-[1.02] font-semibold tracking-[-0.055em] text-balance [&_span]:text-primary">
          {title}
        </h1>
        <p className="mx-auto mt-5 max-w-[56ch] text-[clamp(1rem,1.3vw,1.1875rem)] leading-[1.55] text-pretty">
          {message}
        </p>
        {children}
      </div>
    </main>
  );
}

export function RetryError({ retry }: { retry: () => void }) {
  return (
    <ErrorPaper
      title={<>Something <span>went wrong</span></>}
      message="We could not complete your request. Please try again."
    >
      <button className={errorPaperActionClassName} type="button" onClick={() => retry()}>
        Try again
      </button>
    </ErrorPaper>
  );
}
