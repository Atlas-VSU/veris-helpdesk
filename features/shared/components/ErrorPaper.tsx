import styles from "@/features/submit-ticket/components/ticket-folder.module.css";

export const errorPaperActionClassName =
  "mt-6 min-h-11 inline-flex items-center rounded-control bg-primary px-4 py-2 text-primary-foreground hover:bg-foreground";

export function ErrorPaper({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className={styles.folder}>
        <div className={styles.paper}>
          <h1 className="text-primary text-[clamp(1.75rem,5vw,3rem)] font-bold">
            {title}
          </h1>
          <p className="mt-4 text-muted-foreground">{message}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
