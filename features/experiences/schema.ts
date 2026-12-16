import { z } from "@/lib/config/zod";

const optionalId = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.uuid().optional());

/** Fields of the share/edit experience form. */
export const experienceSchema = z.object({
  title: z.string().trim().min(3, "Give it a short title (3 characters or more).").max(100),
  body: z
    .string()
    .trim()
    .min(20, "Tell people a little more (20 characters or more).")
    .max(2000, "Keep it under 2,000 characters."),
  rating: z.preprocess(
    (v) => (v === "" || v == null ? undefined : v),
    z.coerce.number().int().min(1).max(5).optional(),
  ),
  serviceId: optionalId,
  cityId: optionalId,
});

/** Sharing also needs the consent box ticked. */
export const newExperienceSchema = experienceSchema.extend({
  consent: z.literal("on", { error: "Please confirm this is your own, honest experience." }),
});

export const reportReasons = [
  { value: "spam", label: "Spam or advertising" },
  { value: "fake", label: "Fake or misleading" },
  { value: "offensive", label: "Offensive or abusive" },
  { value: "privacy", label: "Shares private information" },
  { value: "other", label: "Something else" },
] as const;

export const reportTargets = ["experience", "experience_photo", "portfolio_item", "creator"] as const;
export type ReportTarget = (typeof reportTargets)[number];

export const reportSchema = z.object({
  targetType: z.enum(reportTargets),
  targetId: z.uuid(),
  reason: z.enum(reportReasons.map((r) => r.value) as [string, ...string[]]),
  details: z.string().trim().max(500).optional(),
});
