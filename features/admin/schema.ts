import { z } from "@/lib/config/zod";

/** What an admin can decide about each kind of content. */
export const DECISIONS = {
  experience: ["publish", "hide", "remove", "keep"],
  experience_photo: ["remove_photo", "keep"],
  portfolio_item: ["publish", "hide", "remove", "keep"],
  creator: ["suspend", "restore", "keep"],
  account: ["suspend", "restore"],
} as const;

export type ModerationKind = keyof typeof DECISIONS;
export type Decision = (typeof DECISIONS)[ModerationKind][number];

export const moderationSchema = z
  .object({
    kind: z.enum(["experience", "experience_photo", "portfolio_item", "creator", "account"]),
    target: z.uuid(),
    decision: z.enum(["publish", "hide", "remove", "keep", "remove_photo", "suspend", "restore"]),
    note: z.string().trim().max(500, "Keep the note under 500 characters.").optional(),
  })
  .refine((v) => (DECISIONS[v.kind] as readonly string[]).includes(v.decision), {
    message: "That action doesn't apply here.",
    path: ["decision"],
  });

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens.")
  .max(60);
const sortOrder = z.coerce.number().int("Use a whole number.").min(0).max(9999);

export const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a name.").max(60),
  slug,
  icon: z
    .string()
    .trim()
    .max(40)
    .regex(/^[a-z0-9-]*$/, "Use a lucide icon name, like camera.")
    .optional(),
  sortOrder,
  isActive: z.boolean(),
});

export const citySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter a name.").max(60),
  state: z.string().trim().min(2, "Enter the state.").max(60),
  slug,
  sortOrder,
  isActive: z.boolean(),
});
