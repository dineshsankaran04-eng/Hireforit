import { z } from "@/lib/config/zod";
import { SLUG_PATTERN } from "@/features/creators/slug";

/**
 * Normalises a phone number to international format for tel: and wa.me links.
 * Indian numbers can be typed as "98765 43210", "098765 43210" or "+91 98765 43210".
 * Returns null when the input isn't a usable number.
 */
export function normalisePhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const digits = trimmed.replace(/[^\d]/g, "");
  if (trimmed.startsWith("+")) return /^[1-9]\d{9,14}$/.test(digits) ? `+${digits}` : null;
  if (/^0?[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(-10)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  return null;
}

const optionalPhone = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (!value) return null;
    const phone = normalisePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Enter a 10-digit mobile number, e.g. 98765 43210" });
      return z.NEVER;
    }
    return phone;
  });

const rupees = (label: string) =>
  z.coerce
    .number({ message: `Enter ${label} in rupees` })
    .int("Use whole rupees")
    .min(0, "Can't be negative")
    .max(10_000_000, "That's more than ₹1,00,00,000");

const optionalRupees = (label: string) =>
  z.preprocess((v) => (v === "" || v === null ? null : v), rupees(label).nullable());

/** Splits a comma or new-line separated list into clean, unique items. */
export function splitList(input: string, maxItems: number, maxLength: number): string[] {
  return [
    ...new Set(
      input
        .split(/[\n,]/)
        .map((s) => s.trim().replace(/\s+/g, " "))
        .filter(Boolean)
        .map((s) => s.slice(0, maxLength)),
    ),
  ].slice(0, maxItems);
}

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Use at least 2 characters").max(60, "Keep it under 60 characters"),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Use at least 3 characters")
    .max(40, "Keep it under 40 characters")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single dashes"),
  bio: z.string().trim().max(1000, "Keep it under 1,000 characters"),
  cityId: z.union([z.uuid(), z.literal("")]),
  contactPhone: optionalPhone,
  whatsappPhone: optionalPhone,
  startingPrice: optionalRupees("a starting price"),
  specialties: z
    .string()
    .max(600)
    .transform((s) => splitList(s, 10, 40)),
  categories: z.array(z.uuid()).max(5, "Pick up to 5 categories"),
});

export const serviceSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters").max(80, "Keep it under 80 characters"),
  description: z.string().trim().max(2000, "Keep it under 2,000 characters"),
  startingPrice: rupees("a starting price"),
  durationMinutes: z.preprocess(
    (v) => (v === "" || v === null ? null : v),
    z.coerce.number().int().min(15, "At least 15 minutes").max(20160, "At most 14 days").nullable(),
  ),
  publish: z.boolean(),
});

export const packageSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters").max(60, "Keep it under 60 characters"),
  price: rupees("the package price"),
  inclusions: z
    .string()
    .max(2000)
    .transform((s) => splitList(s, 20, 120)),
  options: z
    .array(
      z.object({
        kind: z.enum(["duration", "addon"]),
        label: z.string().trim().min(2, "Name each option").max(60),
        priceDelta: rupees("the extra price"),
        isDefault: z.boolean(),
      }),
    )
    .max(12, "Up to 12 options per package"),
});

export type PackageOptionInput = z.infer<typeof packageSchema>["options"][number];
