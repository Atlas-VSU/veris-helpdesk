import Link from "next/link";
import { ErrorPaper, errorPaperActionClassName } from "@/features/shared/components/ErrorPaper";

export default function AdminNotFound() {
  return (
    <ErrorPaper
      title={<>Page <span>not found</span></>}
      message="This admin page does not exist or is not available yet."
    >
      <Link className={errorPaperActionClassName} href="/admin/dashboard">
        Back to dashboard
      </Link>
    </ErrorPaper>
  );
}
