import type { Prisma } from "@/app/generated/prisma/client";

/**
 * A booking still holds a seat if it's confirmed, or if it's an unexpired
 * payment hold. Shared between the read-only availability display and the
 * atomic booking transaction (lib/bookings/holds.ts) so both agree on what
 * counts as "occupied" — an inconsistency here would let the browse page
 * show a seat as free that the transaction would then reject, or vice versa.
 */
export function activeBookingFilter(now: Date = new Date()): Prisma.BookingWhereInput {
  return {
    OR: [
      { status: "CONFIRMED" },
      { status: "PENDING_PAYMENT", holdExpiresAt: { gt: now } },
    ],
  };
}
