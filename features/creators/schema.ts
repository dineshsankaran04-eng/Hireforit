import { z } from "@/lib/config/zod";
import { SLUG_PATTERN } from "./slug";

export const startCreatorSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters").max(60, "Keep it under 60 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Use at least 3 characters")
    .max(40, "Keep it under 40 characters")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single dashes"),
  cityId: z.uuid("Choose your city"),
});
