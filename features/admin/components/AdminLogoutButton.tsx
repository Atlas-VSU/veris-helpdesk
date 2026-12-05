"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AdminLogoutButtonProps = {
  className?: string;
  onLogoutSuccess?: () => void;
};

export function AdminLogoutButton({
  className,
  onLogoutSuccess,
}: AdminLogoutButtonProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  // Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === "undefined") return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    let pressedOutside = false;

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!isLoggingOut && pressedOutside && isOutside(event) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);

    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isLoggingOut]);

  function openConfirmDialog() {
    if (isLoggingOut) return;
    setLogoutError(null);
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  function closeConfirmDialog() {
    if (isLoggingOut) return;
    setLogoutError(null);
    dialogRef.current?.close();
  }

  async function handleConfirmLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setLogoutError(null);

    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      if (!response.ok) {
        setLogoutError("Unable to sign out. Please try again.");
        setIsLoggingOut(false);
        return;
      }

      dialogRef.current?.close();
      onLogoutSuccess?.();
      router.replace("/admin/login");
      router.refresh();
    } catch {
      setLogoutError(
        "Unable to sign out. Check your connection and try again.",
      );
      setIsLoggingOut(false);
    }
  }

  const closedByProp = {
    closedby: isLoggingOut ? "none" : "any",
  } as Record<string, string>;

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={openConfirmDialog}
        disabled={isLoggingOut}
        className={cn(
          "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60 duration-fast",
          className,
        )}
      >
        <LogOut aria-hidden="true" className="size-4 shrink-0" />
        <span>Logout</span>
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        {...closedByProp}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
          }
        }}
        onCancel={(event) => {
          if (isLoggingOut) {
            event.preventDefault();
          } else {
            setLogoutError(null);
          }
        }}
        onClose={() => {
          if (dialogRef.current) {
            dialogRef.current.returnValue = "";
          }
        }}
        className="m-auto w-[min(calc(100vw-2rem),26rem)] rounded-[var(--radius-panel)] border border-border bg-popover p-0 text-popover-foreground shadow-float"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive text-destructive-foreground"
              >
                <LogOut className="size-5" />
              </span>
              <div>
                <h1
                  id={titleId}
                  className="font-serif text-lg font-bold leading-snug text-foreground"
                >
                  Log out of VERIS Admin?
                </h1>
                <p
                  id={descriptionId}
                  className="mt-1 text-sm leading-relaxed text-muted-foreground"
                >
                  You will be signed out of the admin portal and need to sign in
                  again to manage tickets.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeConfirmDialog}
              disabled={isLoggingOut}
              aria-label="Close logout confirmation"
              className="inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>

          {logoutError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive bg-card px-3.5 py-3 text-xs font-medium text-foreground"
            >
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive text-destructive-foreground"
              >
                <AlertCircle className="size-3" />
              </span>
              <span className="leading-5">{logoutError}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              autoFocus
              disabled={isLoggingOut}
              onClick={closeConfirmDialog}
              className="min-h-11 border-input bg-card px-4 text-foreground hover:bg-accent hover:text-accent-foreground sm:min-h-9"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isLoggingOut}
              aria-busy={isLoggingOut}
              onClick={() => void handleConfirmLogout()}
              className="focus-on-brand min-h-11 gap-2 bg-destructive px-4 font-semibold text-destructive-foreground hover:bg-destructive/90 sm:min-h-9"
            >
              {isLoggingOut ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="size-4 motion-safe:animate-spin"
                  />
                  <span>Logging out...</span>
                </>
              ) : (
                <>
                  <LogOut aria-hidden="true" className="size-4" />
                  <span>Log out</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
