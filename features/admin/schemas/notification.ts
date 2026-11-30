import { z } from "zod";
import { ticketNumberSchema } from "@/features/tickets/schemas/ticket";

export const notificationIdSchema = z.string().uuid("Invalid notification ID");

export const notificationReadInputSchema = z
  .object({
    is_read: z.literal(true, {
      error: "is_read must be true",
    }),
  })
  .strict();

export const adminNotificationSchema = z.object({
  id: notificationIdSchema,
  message: z.string().min(1),
  is_read: z.boolean(),
  created_at: z.string().datetime({ offset: true }),
  ticket_number: ticketNumberSchema.nullable(),
});

export const adminNotificationsListResponseSchema = z.object({
  data: z.array(adminNotificationSchema).max(50),
});

export const adminNotificationReadResponseSchema = z.object({
  data: adminNotificationSchema.extend({
    is_read: z.literal(true),
  }),
});

export type NotificationReadInput = z.infer<typeof notificationReadInputSchema>;
export type ValidatedAdminNotification = z.infer<typeof adminNotificationSchema>;
