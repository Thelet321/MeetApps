import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^0\d{8,9}$/, "מספר טלפון ישראלי לא תקין (למשל 0501234567)");

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, "יש להזין שם מלא"),
    phone: phoneSchema,
    email: z.email("כתובת אימייל לא תקינה"),
    password: z.string().min(8, "הסיסמה חייבת להכיל לפחות 8 תווים"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "הסיסמאות אינן תואמות",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה"),
  password: z.string().min(1, "יש להזין סיסמה"),
});

export const forgotPasswordSchema = z.object({
  email: z.email("כתובת אימייל לא תקינה"),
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
