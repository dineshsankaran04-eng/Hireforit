import { z } from "@/lib/config/zod";

/** A claim ("this is me") or removal request for an unclaimed listing. */
export const listingRequestSchema = z.object({
  creatorId: z.uuid(),
  kind: z.enum(["claim", "remove"]),
  name: z.string().trim().min(2, "Please enter your name").max(80, "Keep it under 80 characters"),
  contact: z
    .string()
    .trim()
    .min(5, "Add a phone number, email or Instagram handle we can reach you on")
    .max(120, "Keep it under 120 characters"),
  message: z.string().trim().max(1000, "Keep it under 1,000 characters").optional(),
});
