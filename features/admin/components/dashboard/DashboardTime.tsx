"use client";

import { useSyncExternalStore } from "react";
import { formatDistance } from "date-fns";
import { formatDashboardDate } from "@/features/admin/utils/dashboard";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const CLOCK_INTERVAL_MS = 60_000;

let cachedNow = 0;
let clockInterval: ReturnType<typeof setInterval> | null = null;
const clockListeners = new Set<() => void>();

function subscribeClock(listener: () => void) {
  if (cachedNow === 0) {
    cachedNow = Date.now();
  }
  clockListeners.add(listener);
  if (clockInterval === null) {
    clockInterval = setInterval(() => {
      cachedNow = Date.now();
      clockListeners.forEach((callback) => callback());
    }, CLOCK_INTERVAL_MS);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockInterval !== null) {
      clearInterval(clockInterval);
      clockInterval = null;
      cachedNow = 0;
    }
  };
}

function getClientNow(): number {
  if (cachedNow === 0) {
    cachedNow = Date.now();
  }
  return cachedNow;
}

function getServerNow(): null {
  return null;
}

interface DashboardTimeProps {
  dateTime: string;
  className?: string;
}

export function DashboardTime({ dateTime, className }: DashboardTimeProps) {
  const nowMs = useSyncExternalStore(subscribeClock, getClientNow, getServerNow);
  const formatted = formatDashboardDate(dateTime);
  const fullLabel =
    formatted === "Date unavailable" ? formatted : `${formatted} PHT`;

  let displayText = formatted;
  if (nowMs !== null) {
    const parsed = new Date(dateTime);
    if (!Number.isNaN(parsed.getTime())) {
      const ageMs = Math.abs(nowMs - parsed.getTime());
      if (ageMs <= SEVEN_DAYS_MS) {
        displayText = formatDistance(parsed, new Date(nowMs), {
          addSuffix: true,
        });
      }
    }
  }

  return (
    <time dateTime={dateTime} title={fullLabel} className={className}>
      {displayText}
    </time>
  );
}
