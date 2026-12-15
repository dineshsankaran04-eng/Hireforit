import { z } from "@/lib/config/zod";

export const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email address")
    .max(254, "That email is too long")
    .pipe(z.email("Enter a valid email address")),
  next: z.string().optional(),
});

export const codeSchema = z.object({
  email: emailSchema.shape.email,
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code from your email"),
  next: z.string().optional(),
});
