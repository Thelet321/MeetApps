import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^0\d{8,9}$/, "מספר טלפון ישראלי לא תקין (למשל 0501234567)");

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "יש להזין שם מלא"),
    phone: phoneSchema,
    // Lowercased so "Foo@Example.com" and "foo@example.com" are treated as
    // the same address everywhere (signup dedup, login lookup, password
    // reset) — SQLite's unique index on Customer.email is case-sensitive by
    // default, so without this a customer could accidentally end up with
    // two accounts differing only in email case, or get locked out by
    // typing their own email with different capitalization than they signed
    // up with.
    email: z.email("כתובת אימייל לא תקינה").toLowerCase(),
    password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים"),
    confirmPassword: z.string(),
    // The checkbox posts "on" when ticked and nothing at all when not.
    acceptTerms: z.literal("on", { error: "יש לאשר את התקנון ומדיניות הפרטיות כדי להירשם" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "הסיסמאות אינן תואמות",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה").toLowerCase(),
  password: z.string().min(1, "יש להזין סיסמה"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה").toLowerCase(),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    newPassword: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "הסיסמאות אינן תואמות",
    path: ["confirmPassword"],
  });
