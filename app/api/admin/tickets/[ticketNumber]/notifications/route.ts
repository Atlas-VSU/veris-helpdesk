import { NextResponse } from "next/server";
import { ticketNotificationsReadInputSchema } from "@/features/admin/schemas/notification";
import { ticketNumberSchema } from "@/features/tickets/schemas/ticket";
import { getAdminSession } from "@/lib/admin-auth";
import { errorResponse, handleApiError, parseJsonBody } from "@/lib/api-error";
import {
  markLatestTicketNotificationUnread,
  markTicketNotificationsRead,
} from "@/lib/notifications";

const privateHeaders = { "Cache-Control": "private, no-store" };

export async function PATCH(
  request: Request,
  context: { params: Promise<{ ticketNumber: string }> },
) {
  if (!(await getAdminSession())) {
    return errorResponse(401, "Unauthorized", { headers: privateHeaders });
  }

  const { ticketNumber } = await context.params;
  const parsedTicketNumber = ticketNumberSchema.safeParse(ticketNumber);
  if (!parsedTicketNumber.success) {
    return errorResponse(400, "Invalid ticket number", { headers: privateHeaders });
  }

  try {
    const body = await parseJsonBody(request);
    const result = ticketNotificationsReadInputSchema.safeParse(body);
    if (!result.success) {
      return errorResponse(400, "Invalid notification update", {
        headers: privateHeaders,
      });
    }

    if (result.data.is_read) {
      const updated = await markTicketNotificationsRead(parsedTicketNumber.data);
      if (!updated) {
        return errorResponse(404, "Ticket not found", { headers: privateHeaders });
      }
      return NextResponse.json({ data: updated }, { headers: privateHeaders });
    }

    const unreadResult = await markLatestTicketNotificationUnread(
      parsedTicketNumber.data,
    );
    if (unreadResult.status === "ticket_not_found") {
      return errorResponse(404, "Ticket not found", { headers: privateHeaders });
    }
    if (unreadResult.status === "notification_not_found") {
      return errorResponse(404, "Notification not found", {
        headers: privateHeaders,
      });
    }

    return NextResponse.json({ data: unreadResult.data }, { headers: privateHeaders });
  } catch (error) {
    return handleApiError(error, {
      context: "Admin ticket notification update error",
      fallbackMessage: "Unable to update notifications",
      headers: privateHeaders,
    });
  }
}