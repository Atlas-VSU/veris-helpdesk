import {
  adminNotificationReadResponseSchema,
  adminNotificationsListResponseSchema,
  notificationIdSchema,
} from "@/features/admin/schemas/notification";
import type { AdminNotification } from "@/types/database";

export type NotificationRequestErrorKind =
  | "unauthorized"
  | "not_found"
  | "bad_request"
  | "network"
  | "server";

export class NotificationRequestError extends Error {
  constructor(
    public readonly kind: NotificationRequestErrorKind,
    public readonly status?: number,
  ) {
    super(`Admin notification request failed: ${kind}`);
    this.name = "NotificationRequestError";
  }
}

function classifyHttpError(status: number): NotificationRequestError {
  if (status === 401) {
    return new NotificationRequestError("unauthorized", status);
  }
  if (status === 404) {
    return new NotificationRequestError("not_found", status);
  }
  if (status === 400) {
    return new NotificationRequestError("bad_request", status);
  }
  return new NotificationRequestError("server", status);
}

export async function fetchAdminNotifications(
  signal?: AbortSignal,
): Promise<AdminNotification[]> {
  let response: Response;

  try {
    response = await fetch("/api/admin/notifications", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new NotificationRequestError("network");
  }

  if (!response.ok) {
    throw classifyHttpError(response.status);
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = adminNotificationsListResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new NotificationRequestError("server", response.status);
  }

  return parsed.data.data;
}

export async function markNotificationAsRead(
  notificationId: string,
): Promise<AdminNotification> {
  const parsedId = notificationIdSchema.safeParse(notificationId);
  if (!parsedId.success) {
    throw new NotificationRequestError("bad_request", 400);
  }

  let response: Response;

  try {
    response = await fetch(
      `/api/admin/notifications/${encodeURIComponent(parsedId.data)}`,
      {
        method: "PATCH",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_read: true }),
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new NotificationRequestError("network");
  }

  if (!response.ok) {
    throw classifyHttpError(response.status);
  }

  const payload: unknown = await response.json().catch(() => null);
  const parsed = adminNotificationReadResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new NotificationRequestError("server", response.status);
  }

  return parsed.data.data;
}

export async function deleteNotificationById(
  notificationId: string,
): Promise<void> {
  const parsedId = notificationIdSchema.safeParse(notificationId);
  if (!parsedId.success) {
    throw new NotificationRequestError("bad_request", 400);
  }

  let response: Response;

  try {
    response = await fetch(
      `/api/admin/notifications/${encodeURIComponent(parsedId.data)}`,
      {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
      },
    );
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new NotificationRequestError("network");
  }

  if (response.status === 204) {
    return;
  }

  if (!response.ok) {
    throw classifyHttpError(response.status);
  }

  // Contract specifies 204 No Content on successful delete; accept 2xx defensively.
}
