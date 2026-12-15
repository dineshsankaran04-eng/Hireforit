import { z } from "@/lib/config/zod";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep it under ${max} characters`)
    .transform((v) => v || null)
    .nullable()
    .optional();

/** What the planner sends. Prices are never accepted: the database computes them. */
export const planSchema = z.object({
  packageId: z.uuid(),
  durationId: z.uuid().nullable().optional(),
  addonIds: z.array(z.uuid()).max(12).default([]),
  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  cityId: z
    .uuid()
    .nullable()
    .optional()
    .or(z.literal("").transform(() => null)),
  notes: optionalText(1000),
});
export type PlanInput = z.input<typeof planSchema>;

export const planNextSteps = ["save", "whatsapp", "call"] as const;
export type PlanNextStep = (typeof planNextSteps)[number];
