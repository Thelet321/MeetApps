import { z } from "zod";

export const createBookingSchema = z.object({
  timeSlotId: z.string().min(1),
  couponCode: z.string().trim().optional(),
  punchCardId: z.string().optional(),
});

export type CreateBookingPayload = z.infer<typeof createBookingSchema>;
