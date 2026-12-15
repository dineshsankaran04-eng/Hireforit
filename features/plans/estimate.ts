import { formatInr } from "@/lib/format/price";

/**
 * Package planner maths and wording, shared by the browser (live estimate, Copy plan)
 * and the server (WhatsApp message). The saved estimate itself is always computed by
 * the database (saved_plans_prepare), so a browser can never set its own price.
 */

export type PlanOption = {
  id: string;
  kind: string;
  label: string;
  price_delta_inr: number;
  is_default: boolean;
};

/** Duration options: pick one (the default when none is picked). Add-ons: pick any. */
export function resolveOptions(options: PlanOption[], durationId: string | null, addonIds: string[]) {
  const durations = options.filter((o) => o.kind === "duration");
  const duration =
    durations.find((o) => o.id === durationId) ?? durations.find((o) => o.is_default) ?? durations[0] ?? null;
  const addons = options.filter((o) => o.kind === "addon" && addonIds.includes(o.id));
  return { duration, addons };
}

export function estimatePlan(packagePrice: number, picked: { price_delta_inr: number }[]): number {
  return picked.reduce((sum, o) => sum + o.price_delta_inr, packagePrice);
}

export type PlanSummary = {
  creatorName: string;
  serviceName: string;
  packageName: string;
  packagePrice: number;
  options: { kind: string; label: string; price: number }[];
  eventDate: string | null;
  cityName: string | null;
  notes: string | null;
  total: number;
  url?: string;
};

const delta = (price: number) => (price ? ` (+${formatInr(price)})` : " (included)");

export function formatEventDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y!, m! - 1, d!)));
}

/** The plain-text plan used for WhatsApp and Copy plan. */
export function planText(p: PlanSummary): string {
  const duration = p.options.find((o) => o.kind === "duration");
  const addons = p.options.filter((o) => o.kind === "addon");
  const lines = [
    `Hi ${p.creatorName}, I'd like to enquire about this plan from HireForIt:`,
    "",
    `Service: ${p.serviceName}`,
    `Package: ${p.packageName} (${formatInr(p.packagePrice)})`,
    duration ? `Duration: ${duration.label}${delta(duration.price)}` : null,
    addons.length ? `Add-ons: ${addons.map((a) => `${a.label}${delta(a.price)}`).join(", ")}` : null,
    p.eventDate ? `Event date: ${formatEventDate(p.eventDate)}` : null,
    p.cityName ? `City: ${p.cityName}` : null,
    p.notes ? `Requirements: ${p.notes}` : null,
    "",
    `Estimated price: ${formatInr(p.total)} (you confirm the final price)`,
    p.url ?? null,
  ];
  return lines.filter((l): l is string => l !== null).join("\n");
}

/** The snapshot the database stores with each saved plan (saved_plans_prepare). */
export type PlanSnapshot = {
  creator?: { name?: string; slug?: string };
  service?: { name?: string; slug?: string };
  package?: { name?: string; price?: number };
  city?: string | null;
  options?: { label: string; kind: string; price: number }[];
};

export function summaryFromSnapshot(
  snapshot: PlanSnapshot,
  plan: { event_date: string | null; notes: string | null; estimated_total_inr: number },
  url?: string,
): PlanSummary {
  return {
    creatorName: snapshot.creator?.name ?? "there",
    serviceName: snapshot.service?.name ?? "Service",
    packageName: snapshot.package?.name ?? "Package",
    packagePrice: snapshot.package?.price ?? 0,
    options: snapshot.options ?? [],
    eventDate: plan.event_date,
    cityName: snapshot.city ?? null,
    notes: plan.notes,
    total: plan.estimated_total_inr,
    url,
  };
}

export function servicePath(snapshot: PlanSnapshot): string | null {
  return snapshot.creator?.slug && snapshot.service?.slug
    ? `/creator/${snapshot.creator.slug}/services/${snapshot.service.slug}`
    : null;
}
