import { z } from "@/lib/config/zod";

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(1, "Tell us your name").max(80, "Keep it under 80 characters"),
  cityId: z.uuid("Choose a city").or(z.literal("")).optional(),
  interests: z.array(z.uuid()).max(20).default([]),
  next: z.string().optional(),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
