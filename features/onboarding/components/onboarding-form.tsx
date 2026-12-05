"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Input, fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import type { ActionResult } from "@/lib/utils/action-result";
import { saveOnboarding } from "../actions";
import type { Option } from "../queries";

type Props = {
  next: string;
  cities: Option[];
  categories: Option[];
  defaults: { fullName: string; cityId: string; interests: string[] };
};

/** Short onboarding from the designs: name, interests, city. Only the name is required. */
export function OnboardingForm({ next, cities, categories, defaults }: Props) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveOnboarding, { ok: true });
  const [picked, setPicked] = useState<string[]>(defaults.interests);
  const errors = state.ok ? undefined : state.fieldErrors;

  return (
    <form action={action} className="flex flex-col gap-8" noValidate>
      <input type="hidden" name="next" value={next} />
      {picked.map((id) => (
        <input key={id} type="hidden" name="interests" value={id} />
      ))}

      <Field
        id="ob-name"
        label="What's your full name"
        hint="Help us to identify you"
        error={errors?.fullName?.[0]}
      >
        <Input
          id="ob-name"
          name="fullName"
          autoComplete="name"
          defaultValue={defaults.fullName}
          placeholder="Enter your name"
          aria-invalid={errors?.fullName ? true : undefined}
          required
        />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold text-ink-900">Tailor your interests</legend>
        <p className="-mt-1 text-sm text-ink-500">
          And we will personalise your feed. Pick as many as you like.
        </p>
        <div className="flex flex-wrap gap-2 rounded-xl bg-brand-500 p-4">
          {categories.map((c) => (
            <Chip
              key={c.id}
              look="interest"
              selected={picked.includes(c.id)}
              onSelectedChange={(on) => setPicked((p) => (on ? [...p, c.id] : p.filter((x) => x !== c.id)))}
            >
              {c.name}
            </Chip>
          ))}
        </div>
      </fieldset>

      <Field
        id="ob-city"
        label="Your city"
        hint="We'll show creators near you first"
        error={errors?.cityId?.[0]}
      >
        <select id="ob-city" name="cityId" defaultValue={defaults.cityId} className={cn(fieldBase, "h-12")}>
          <option value="">Choose a city</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      {!state.ok && !errors ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" size="lg" block loading={pending}>
        Continue
      </Button>
    </form>
  );
}
