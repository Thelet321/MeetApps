import { prisma } from "@/lib/db";
import { activeBookingFilter } from "@/lib/bookings/availability";
import type { Category } from "@/app/generated/prisma/client";

/** The coupon field at checkout is only shown while at least one active coupon exists. */
export async function hasActiveCoupons(): Promise<boolean> {
  return (await prisma.coupon.count({ where: { active: true } })) > 0;
}

/** Shared by every "back to home" / category-routing link across the site. */
export const categoryHref: Record<Category, string> = {
  CERAMICS: "/ceramics",
  GEL_POLISH: "/gel-polish",
  COCKTAILS: "/cocktails",
};

export const categorySlug: Record<Category, string> = {
  CERAMICS: "ceramics",
  GEL_POLISH: "gel-polish",
  COCKTAILS: "cocktails",
};

export async function getServices(category: Category) {
  return prisma.service.findMany({
    where: { category, active: true },
    orderBy: { priceAgorot: "asc" },
  });
}

export interface CalendarSlot {
  id: string;
  category: Category;
  startAt: Date;
  endAt: Date;
  capacity: number;
  availableSeats: number;
  isPast: boolean;
  /** Set when the viewer passed to getSlotsInRange already has an active (confirmed or awaiting-payment) booking on this slot. */
  myBookingId?: string;
  myBookingStatus?: "CONFIRMED" | "PENDING_PAYMENT";
  service: { id: string; name: string; priceAgorot: number; durationMinutes: number };
}

function myBookingFields(
  activeBookings: { id: string; customerId: string; status: string }[],
  viewerCustomerId?: string,
): Pick<CalendarSlot, "myBookingId" | "myBookingStatus"> {
  const mine = viewerCustomerId ? activeBookings.find((b) => b.customerId === viewerCustomerId) : undefined;
  if (!mine) return {};
  return { myBookingId: mine.id, myBookingStatus: mine.status === "CONFIRMED" ? "CONFIRMED" : "PENDING_PAYMENT" };
}

/** Slots for one week of the browse calendar — see components/WeekCalendar.tsx. */
export async function getSlotsInRange(
  category: Category,
  rangeStart: Date,
  rangeEnd: Date,
  viewerCustomerId?: string,
): Promise<CalendarSlot[]> {
  const slots = await prisma.timeSlot.findMany({
    where: { category, status: "OPEN", startAt: { gte: rangeStart, lt: rangeEnd } },
    include: {
      bookings: { where: activeBookingFilter() },
      service: true,
    },
    orderBy: { startAt: "asc" },
  });

  const now = new Date();
  return slots.map((slot) => ({
    id: slot.id,
    category: slot.category,
    startAt: slot.startAt,
    endAt: slot.endAt,
    capacity: slot.capacity,
    availableSeats: Math.max(0, slot.capacity - slot.bookings.length),
    isPast: slot.startAt < now,
    ...myBookingFields(slot.bookings, viewerCustomerId),
    service: {
      id: slot.service.id,
      name: slot.service.name,
      priceAgorot: slot.service.priceAgorot,
      durationMinutes: slot.service.durationMinutes,
    },
  }));
}

export async function getPunchCardTypes(category: Category) {
  return prisma.punchCardType.findMany({
    where: { category, active: true },
    orderBy: { priceAgorot: "asc" },
  });
}

export async function getSubscriptionTypes(category: Category) {
  return prisma.subscriptionType.findMany({
    where: { category, active: true },
    orderBy: { priceAgorot: "asc" },
  });
}
