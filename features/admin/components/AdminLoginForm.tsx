"use client";

import { useSyncExternalStore } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminLogin } from "@/features/admin/hooks/use-admin-login";

const emptySubscribe = () => () => {};

export function AdminLoginForm() {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const {
    email,
    setEmail,
    password,
    setPassword,
    error,
    isSubmitting,
    emailRef,
    passwordRef,
    handleSubmit,
  } = useAdminLogin();

  const isButtonDisabled = !isHydrated || isSubmitting;

  return (
    <form
      noValidate
      method="post"
      onSubmit={handleSubmit}
      aria-label="Admin sign in"
      aria-busy={isSubmitting}
    >
      {error && (
        <div
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm font-medium text-destructive"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="admin-email" className="text-sm font-semibold">
            Email address
          </Label>
          <Input
            ref={emailRef}
            id="admin-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="admin@veris.org"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
            aria-invalid={error ? true : undefined}
            className="min-h-12 bg-background"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="admin-password" className="text-sm font-semibold">
            Password
          </Label>
          <Input
            ref={passwordRef}
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
            aria-invalid={error ? true : undefined}
            className="min-h-12 bg-background"
            required
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isButtonDisabled}
        className="mt-7 min-h-12 w-full font-bold"
      >
        {isSubmitting ? (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            Signing in...
          </>
        ) : (
          "Sign in"
        )}
      </Button>
    </form>
  );
}
