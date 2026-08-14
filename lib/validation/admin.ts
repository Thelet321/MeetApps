import { z } from "zod";

export const categorySchema = z.enum(["CERAMICS", "GEL_POLISH", "COCKTAILS"]);

export const serviceFormSchema = z.object({
  category: categorySchema,
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  priceShekels: z.coerce.number().positive(),
  durationMinutes: z.coerce.number().int().min(15, "משך השירות חייב להיות לפחות 15 דקות"),
});

// Category is intentionally not editable — existing TimeSlots snapshot the
// category at creation time, so changing it later would desync them.
export const serviceUpdateFormSchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional(),
  priceShekels: z.coerce.number().positive(),
  durationMinutes: z.coerce.number().int().min(15, "משך השירות חייב להיות לפחות 15 דקות"),
});

export const slotFormSchema = z.object({
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  capacity: z.coerce.number().int().positive(),
  repeatWeeks: z.coerce.number().int().min(1).max(26).default(1),
});

export const couponFormSchema = z.object({
  code: z.string().trim().min(3).toUpperCase(),
  discountType: z.enum(["PERCENT", "FIXED_AGOROT"]),
  discountValue: z.coerce.number().positive(),
  categoryRestriction: z.union([categorySchema, z.literal("")]).optional(),
  maxUses: z.coerce.number().int().positive().optional().or(z.literal("").transform(() => undefined)),
  validUntil: z.string().optional(),
});

export const punchCardTypeFormSchema = z.object({
  category: categorySchema,
  name: z.string().trim().min(2),
  sessionCount: z.coerce.number().int().positive(),
  priceShekels: z.coerce.number().positive(),
  validityDays: z.coerce.number().int().positive().optional().or(z.literal("").transform(() => undefined)),
});

// Category is intentionally not editable — existing PunchCards snapshot the
// category via their PunchCardType relation, matching the same rule for
// services (see serviceUpdateFormSchema above).
export const punchCardTypeUpdateFormSchema = z.object({
  name: z.string().trim().min(2),
  sessionCount: z.coerce.number().int().positive(),
  priceShekels: z.coerce.number().positive(),
  validityDays: z.coerce.number().int().positive().optional().or(z.literal("").transform(() => undefined)),
});

export const subscriptionTypeFormSchema = z.object({
  category: categorySchema,
  name: z.string().trim().min(2),
  sessionsPerWeek: z.coerce.number().int().positive(),
  durationDays: z.coerce.number().int().positive(),
  priceShekels: z.coerce.number().positive(),
});

// Category is intentionally not editable — same rule as services/punch-card-types.
export const subscriptionTypeUpdateFormSchema = z.object({
  name: z.string().trim().min(2),
  sessionsPerWeek: z.coerce.number().int().positive(),
  durationDays: z.coerce.number().int().positive(),
  priceShekels: z.coerce.number().positive(),
});

export const issuePunchCardFormSchema = z.object({
  punchCardTypeId: z.string().min(1),
  customerName: z.string().trim().min(2),
  customerPhone: z.string().trim().regex(/^0\d{8,9}$/),
});

export const issueSubscriptionFormSchema = z.object({
  subscriptionTypeId: z.string().min(1),
  customerName: z.string().trim().min(2),
  customerPhone: z.string().trim().regex(/^0\d{8,9}$/),
});
