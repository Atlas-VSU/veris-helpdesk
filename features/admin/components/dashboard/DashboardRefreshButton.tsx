"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_DASHBOARD_REFRESH_EVENT } from "@/features/admin/utils/dashboard";
import { cn } from "@/lib/utils";

interface DashboardRefreshButtonProps {
  label?: string;
  pendingLabel?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
  syncInbox?: boolean;
}

export function DashboardRefreshButton({
  label = "Refresh",
  pendingLabel = "Refreshing...",
  variant = "outline",
  size = "default",
  className,
  syncInbox = true,
}: DashboardRefreshButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleRefresh() {
    if (syncInbox && typeof window !== "undefined") {
      window.dispatchEvent(new Event(ADMIN_DASHBOARD_REFRESH_EVENT));
    }

    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={isPending}
      aria-busy={isPending}
      onClick={handleRefresh}
      className={cn(
        "min-h-11 gap-2 px-3.5 sm:min-h-9",
        variant === "outline" &&
          "border-input bg-card text-foreground hover:bg-accent hover:text-accent-foreground",
        variant === "default" && "focus-on-brand",
        className,
      )}
    >
      <RefreshCw
        aria-hidden="true"
        className={cn("size-4 shrink-0", isPending && "motion-safe:animate-spin")}
      />
      <span>{isPending ? pendingLabel : label}</span>
    </Button>
  );
}
