import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function AdminPortalBrand({
  compact = false,
  collapsed = false,
}: {
  compact?: boolean;
  collapsed?: boolean;
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar
        aria-hidden="true"
        className={cn("after:hidden", compact ? "size-8" : "size-9")}
      >
        <AvatarImage src="/veris-icon.png" alt="" />
        <AvatarFallback className="bg-primary font-serif text-sm font-bold text-primary-foreground">
          V
        </AvatarFallback>
      </Avatar>
      <span
        className={cn(
          "flex min-w-0 flex-col overflow-x-clip text-left",
          collapsed && "sr-only",
        )}
      >
        <span
          className={cn(
            "whitespace-nowrap font-serif font-bold text-foreground",
            compact ? "text-1/2xl/none" : "text-1/2xl/none",
          )}
        >
          VERIS
        </span>{" "}
        <span
          className={cn(
            "whitespace-nowrap font-sans font-normal text-muted-foreground",
            compact ? "text-[11px]/none" : "text-xs/none",
          )}
        >
          Management Portal
        </span>
      </span>
    </span>
  );
}
