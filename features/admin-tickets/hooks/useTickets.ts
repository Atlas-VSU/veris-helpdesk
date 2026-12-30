// features/admin-tickets/hooks/useTickets.ts
// Hook for fetching and managing live ticket data with loading/error states.

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminTicketsApiError, fetchAdminTickets } from "../services/api";
import type { AdminTicketListItem, AdminTicketsQuery } from "../types";

interface UseTicketsOptions {
  pageSize?: number;
}

interface UseTicketsReturn {
  tickets: AdminTicketListItem[];
  total: number;
  isLoading: boolean;
  error: string | null;
  fetchTickets: (query: AdminTicketsQuery) => Promise<void>;
  setTickets: (tickets: AdminTicketListItem[]) => void;
  setTotal: (total: number) => void;
}

export function useTickets(options: UseTicketsOptions = {}): UseTicketsReturn {
  const { pageSize = 10 } = options;
  const router = useRouter();

  const [tickets, setTickets] = useState<AdminTicketListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const fetchTickets = useCallback(
    async (query: AdminTicketsQuery) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const requestId = ++requestIdRef.current;
      setIsLoading(true);
      setError(null);

      try {
        const res = await fetchAdminTickets(
          {
            ...query,
            pageSize: query.pageSize ?? pageSize,
          },
          controller.signal,
        );

        if (requestId !== requestIdRef.current) return;

        setTickets(res.data);
        setTotal(res.total);
        setError(null);
        setIsLoading(false);
      } catch (err) {
        if (controller.signal.aborted || requestId !== requestIdRef.current) {
          return;
        }

        if (err instanceof AdminTicketsApiError && err.status === 401) {
          setTickets([]);
          setTotal(0);
          setIsLoading(false);
          router.replace("/admin/login");
          router.refresh();
          return;
        }

        const message =
          err instanceof AdminTicketsApiError
            ? err.message
            : "We couldn't load tickets right now. Please try again.";

        setTickets([]);
        setTotal(0);
        setError(message);
        setIsLoading(false);
      }
    },
    [pageSize, router],
  );

  return {
    tickets,
    total,
    isLoading,
    error,
    fetchTickets,
    setTickets,
    setTotal,
  };
}
