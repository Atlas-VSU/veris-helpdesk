"use client";

import { useCallback, useEffect, useRef } from "react";
import Script from "next/script";
import { CAPTCHA_LOAD_ERROR } from "@/features/submit-ticket/entities/constants";
import { TURNSTILE_ACTION } from "@/features/submit-ticket/turnstile-constants";
import type { TurnstileWidgetProps } from "@/features/submit-ticket/entities/types";

export function TurnstileWidget({ onError, onTokenChange, resetKey }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const callbacksRef = useRef({ onError, onTokenChange });
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    callbacksRef.current = { onError, onTokenChange };
  }, [onError, onTokenChange]);

  const renderWidget = useCallback(() => {
    if (!siteKey || !containerRef.current || widgetIdRef.current) return;
    if (!window.turnstile) {
      callbacksRef.current.onError(CAPTCHA_LOAD_ERROR);
      return;
    }

    widgetIdRef.current = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action: TURNSTILE_ACTION,
      "response-field": false,
      callback: (token: string) => callbacksRef.current.onTokenChange(token),
      "error-callback": () => callbacksRef.current.onError(CAPTCHA_LOAD_ERROR),
      "expired-callback": () => {
        callbacksRef.current.onTokenChange("");
        callbacksRef.current.onError("Spam protection expired. Please complete it again.");
      },
      "timeout-callback": () => {
        callbacksRef.current.onTokenChange("");
        callbacksRef.current.onError("Spam protection timed out. Please complete it again.");
      },
    });
  }, [siteKey]);

  useEffect(() => {
    if (window.turnstile) renderWidget();
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [renderWidget]);

  useEffect(() => {
    if (resetKey === 0) return;
    if (widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      callbacksRef.current.onTokenChange("");
    }
  }, [resetKey]);

  if (!siteKey) return null;

  return (
    <div>
      <Script
        id="cloudflare-turnstile"
        onError={() => callbacksRef.current.onError(CAPTCHA_LOAD_ERROR)}
        onLoad={renderWidget}
        onReady={renderWidget}
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
      />
      <div aria-label="Spam protection" ref={containerRef} />
    </div>
  );
}
