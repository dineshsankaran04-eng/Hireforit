"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, Copy, MessageCircle, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { ProtectedAction } from "@/features/auth/components/protected-action";
import { formatInr } from "@/lib/format/price";
import { cn } from "@/lib/utils/cn";
import { openExternal } from "@/lib/utils/whatsapp";
import { submitPlan } from "../actions";
import { estimatePlan, planText, resolveOptions, type PlanOption } from "../estimate";
import type { PlanNextStep } from "../schema";

type PlannerPackage = {
  id: string;
  name: string;
  price_inr: number;
  inclusions: string[];
  package_options: PlanOption[];
};

type Props = {
  creator: { name: string; hasPhone: boolean; hasWhatsapp: boolean };
  service: { name: string; url: string };
  packages: PlannerPackage[];
  cities: { id: string; name: string }[];
  initialPackageId?: string;
  defaultCityId?: string | null;
};

function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

/**
 * The package planner (PRD module 9). The estimate shown here is for the person
 * planning; the saved and shared figure is computed again by the database.
 */
export function PackagePlanner({
  creator,
  service,
  packages,
  cities,
  initialPackageId,
  defaultCityId,
}: Props) {
  const [packageId, setPackageId] = useState(
    packages.find((p) => p.id === initialPackageId)?.id ?? packages[0]!.id,
  );
  const [durationId, setDurationId] = useState<string | null>(null);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [eventDate, setEventDate] = useState("");
  const [cityId, setCityId] = useState(defaultCityId ?? "");
  const [notes, setNotes] = useState("");
  const [pending, start] = useTransition();
  const [savedPlan, setSavedPlan] = useState(false);

  const pkg = packages.find((p) => p.id === packageId)!;
  const durations = pkg.package_options.filter((o) => o.kind === "duration");
  const addons = pkg.package_options.filter((o) => o.kind === "addon");
  const picked = resolveOptions(pkg.package_options, durationId, addonIds);
  const pickedList = [...(picked.duration ? [picked.duration] : []), ...picked.addons];
  const total = estimatePlan(pkg.price_inr, pickedList);
  const [minDate] = useState(todayInIndia);
  const formRef = useRef<HTMLFormElement>(null);
  const estimateRef = useRef<HTMLDivElement>(null);
  const [showPill, setShowPill] = useState(false);

  // On phones the estimate sits below the options. While you are picking options
  // and it is off screen, a floating pill shows the running total.
  useEffect(() => {
    const form = formRef.current;
    const estimate = estimateRef.current;
    if (!form || !estimate) return;
    let formVisible = false;
    let estimateVisible = false;
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.target === form) formVisible = e.isIntersecting;
        if (e.target === estimate) estimateVisible = e.isIntersecting;
      }
      setShowPill(formVisible && !estimateVisible);
    });
    observer.observe(form);
    observer.observe(estimate);
    return () => observer.disconnect();
  }, []);

  const choosePackage = (id: string) => {
    setPackageId(id);
    setDurationId(null);
    setAddonIds([]);
  };

  const text = () =>
    planText({
      creatorName: creator.name,
      serviceName: service.name,
      packageName: pkg.name,
      packagePrice: pkg.price_inr,
      options: pickedList.map((o) => ({ kind: o.kind, label: o.label, price: o.price_delta_inr })),
      eventDate: eventDate || null,
      cityName: cities.find((c) => c.id === cityId)?.name ?? null,
      notes: notes.trim() || null,
      total,
      url: service.url,
    });

  const submit = (next: PlanNextStep) =>
    start(async () => {
      const result = await submitPlan(
        {
          packageId,
          durationId: picked.duration?.id ?? null,
          addonIds: picked.addons.map((a) => a.id),
          eventDate,
          cityId,
          notes,
        },
        next,
      );
      if (!result.ok || !result.data) {
        toast.error(result.ok ? "Please try again." : result.error);
        return;
      }
      setSavedPlan(true);
      if (result.data.total !== total) {
        toast.info(
          `Prices changed since this page loaded. Your saved estimate is ${formatInr(result.data.total)}.`,
        );
      }
      if (result.data.href) openExternal(result.data.href);
      else if (next === "save") toast.success("Plan saved to My plans.");
    });

  const copy = async () => {
    // Copy first, while the tap still counts as a user action, then save in the background.
    try {
      await navigator.clipboard.writeText(text());
      toast.success("Plan copied. Paste it anywhere.");
    } catch {
      toast.error("Your browser blocked copying. Try Share on WhatsApp instead.");
      return;
    }
    submit("save");
  };

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
      }}
      aria-labelledby="planner-heading"
    >
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 font-bold">1. Choose a package</legend>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {packages.map((p) => (
            <label
              key={p.id}
              className={cn(
                "flex cursor-pointer flex-col gap-2 rounded-lg border p-4 transition-colors",
                p.id === packageId ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-200",
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="flex items-center gap-2 font-bold">
                  <input
                    type="radio"
                    name="package"
                    value={p.id}
                    checked={p.id === packageId}
                    onChange={() => choosePackage(p.id)}
                    className="accent-brand-500"
                  />
                  {p.name}
                </span>
                <span className="font-semibold">{formatInr(p.price_inr)}</span>
              </span>
              {p.inclusions.length ? (
                <ul className="list-disc pl-9 text-sm text-ink-800">
                  {p.inclusions.map((inc) => (
                    <li key={inc}>{inc}</li>
                  ))}
                </ul>
              ) : null}
            </label>
          ))}
        </div>
      </fieldset>

      {durations.length ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 font-bold">2. Duration</legend>
          <div className="flex flex-wrap gap-2">
            {durations.map((o) => (
              <label
                key={o.id}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold",
                  picked.duration?.id === o.id ? "border-brand-500 bg-brand-50" : "border-line",
                )}
              >
                <input
                  type="radio"
                  name="duration"
                  value={o.id}
                  checked={picked.duration?.id === o.id}
                  onChange={() => setDurationId(o.id)}
                  className="accent-brand-500"
                />
                {o.label}
                <span className="font-normal text-ink-500">
                  {o.price_delta_inr ? `+${formatInr(o.price_delta_inr)}` : "Included"}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {addons.length ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-3 font-bold">{durations.length ? "3" : "2"}. Add-ons</legend>
          <div className="flex flex-wrap gap-2">
            {addons.map((o) => {
              const on = addonIds.includes(o.id);
              return (
                <label
                  key={o.id}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold",
                    on ? "border-brand-500 bg-brand-50" : "border-line",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) =>
                      setAddonIds((ids) =>
                        e.target.checked ? [...ids, o.id] : ids.filter((id) => id !== o.id),
                      )
                    }
                    className="accent-brand-500"
                  />
                  {o.label}
                  <span className="font-normal text-ink-500">
                    {o.price_delta_inr ? `+${formatInr(o.price_delta_inr)}` : "Included"}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field id="plan-date" label="Event date (optional)">
          <Input
            id="plan-date"
            type="date"
            min={minDate}
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
        </Field>
        <Field id="plan-city" label="City (optional)">
          <Select id="plan-city" value={cityId} onChange={(e) => setCityId(e.target.value)}>
            <option value="">Choose a city</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="plan-notes" label="Special requirements (optional)" className="md:col-span-2">
          <Textarea
            id="plan-notes"
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Venue, timings, number of people, style you like…"
          />
        </Field>
      </div>

      <button
        type="button"
        aria-hidden={!showPill}
        tabIndex={-1}
        onClick={() => estimateRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
        className={cn(
          "fixed bottom-[calc(var(--nav-bottom-height)+env(safe-area-inset-bottom)+0.75rem)] left-1/2 z-30 inline-flex h-11 -translate-x-1/2 items-center gap-2 rounded-full bg-ink-900 pr-4 pl-5 text-sm font-semibold text-white shadow-lg lg:hidden",
          "transition-[translate,opacity,scale] duration-300 ease-out active:scale-95",
          showPill ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        Estimate <span className="tabular-nums">{formatInr(total)}</span>
        <ArrowDown className="size-4" aria-hidden />
      </button>

      <div
        ref={estimateRef}
        className="flex flex-col gap-4 rounded-lg bg-surface-muted p-4"
        aria-live="polite"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold">Estimated price</span>
          <span
            key={total}
            className="inline-block animate-pop-in text-2xl font-bold tabular-nums"
            data-testid="plan-estimate"
          >
            {formatInr(total)}
          </span>
        </div>
        <p className="text-sm text-ink-500">
          Creator confirms the final price. No payment is collected on HireForIt. Contact does not confirm a
          booking.
        </p>
        <div className="flex flex-wrap gap-2">
          {creator.hasWhatsapp ? (
            <ProtectedAction
              reason="Sign in to share your plan with this creator."
              onAction={() => submit("whatsapp")}
            >
              {({ onClick, disabled }) => (
                <Button type="button" variant="cta" onClick={onClick} disabled={disabled} loading={pending}>
                  <MessageCircle /> Share plan on WhatsApp
                </Button>
              )}
            </ProtectedAction>
          ) : null}
          {creator.hasPhone ? (
            <ProtectedAction reason="Sign in to call this creator." onAction={() => submit("call")}>
              {({ onClick, disabled }) => (
                <Button type="button" variant="secondary" onClick={onClick} disabled={disabled || pending}>
                  <Phone /> Call creator
                </Button>
              )}
            </ProtectedAction>
          ) : null}
          <ProtectedAction reason="Sign in to keep this plan in My plans." onAction={copy}>
            {({ onClick, disabled }) => (
              <Button type="button" variant="secondary" onClick={onClick} disabled={disabled || pending}>
                <Copy /> Copy plan
              </Button>
            )}
          </ProtectedAction>
        </div>
        {savedPlan ? (
          <p className="text-sm">
            Saved to{" "}
            <Link href="/plans" className="font-semibold text-brand-600 underline">
              My plans
            </Link>
            .
          </p>
        ) : null}
      </div>
    </form>
  );
}
