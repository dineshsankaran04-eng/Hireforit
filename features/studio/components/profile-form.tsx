"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Field } from "@/components/ui/field";
import { Input, Textarea, fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import { useActionForm } from "@/lib/utils/use-action-form";
import { saveProfile } from "../actions";

type Option = { id: string; name: string };
type Props = {
  cities: Option[];
  categories: Option[];
  defaults: {
    displayName: string;
    slug: string;
    bio: string;
    cityId: string;
    contactPhone: string;
    whatsappPhone: string;
    startingPrice: string;
    specialties: string;
    categoryIds: string[];
  };
};

export function ProfileForm({ cities, categories, defaults }: Props) {
  const { state, action, onSubmit, pending } = useActionForm(saveProfile);
  const [picked, setPicked] = useState<string[]>(defaults.categoryIds);
  const errors = state.ok ? undefined : state.fieldErrors;
  const err = (key: string) => errors?.[key]?.[0];

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
  }, [state]);

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      {picked.map((id) => (
        <input key={id} type="hidden" name="categories" value={id} />
      ))}
      <div className="grid gap-6 md:grid-cols-2">
        <Field id="pf-name" label="Name shown on your profile" error={err("displayName")}>
          <Input id="pf-name" name="displayName" defaultValue={defaults.displayName} required />
        </Field>
        <Field
          id="pf-slug"
          label="Profile address"
          hint="hireforit.com/creator/your-address"
          error={err("slug")}
        >
          <Input id="pf-slug" name="slug" defaultValue={defaults.slug} autoCapitalize="none" required />
        </Field>
      </div>

      <Field
        id="pf-bio"
        label="Intro"
        hint="A few lines about you and your work. At least 20 characters."
        error={err("bio")}
      >
        <Textarea id="pf-bio" name="bio" rows={4} maxLength={1000} defaultValue={defaults.bio} />
      </Field>

      <fieldset className="flex flex-col gap-3">
        <legend className="text-sm font-semibold text-ink-900">Categories</legend>
        <p className="-mt-1 text-sm text-ink-500">Pick up to 5.</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Chip
              key={c.id}
              selected={picked.includes(c.id)}
              onSelectedChange={(on) =>
                setPicked((p) => (on ? (p.length >= 5 ? p : [...p, c.id]) : p.filter((x) => x !== c.id)))
              }
            >
              {c.name}
            </Chip>
          ))}
        </div>
        {err("categories") ? (
          <p role="alert" className="text-sm text-danger">
            {err("categories")}
          </p>
        ) : null}
      </fieldset>

      <Field
        id="pf-specialties"
        label="Specialties"
        hint="Separate with commas, e.g. Candid, Pre-wedding, Drone"
        error={err("specialties")}
      >
        <Input id="pf-specialties" name="specialties" defaultValue={defaults.specialties} />
      </Field>

      <div className="grid gap-6 md:grid-cols-2">
        <Field id="pf-city" label="City" error={err("cityId")}>
          <select id="pf-city" name="cityId" defaultValue={defaults.cityId} className={cn(fieldBase, "h-12")}>
            <option value="">Choose a city</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id="pf-price"
          label="Starting price (₹)"
          hint='Shown as "Starting from ₹X"'
          error={err("startingPrice")}
        >
          <Input
            id="pf-price"
            name="startingPrice"
            inputMode="numeric"
            defaultValue={defaults.startingPrice}
            placeholder="15000"
          />
        </Field>
        <Field id="pf-phone" label="Phone for calls" error={err("contactPhone")}>
          <Input
            id="pf-phone"
            name="contactPhone"
            type="tel"
            autoComplete="tel"
            defaultValue={defaults.contactPhone}
            placeholder="98765 43210"
          />
        </Field>
        <Field
          id="pf-whatsapp"
          label="WhatsApp number"
          hint="Shown only to signed-in customers"
          error={err("whatsappPhone")}
        >
          <Input
            id="pf-whatsapp"
            name="whatsappPhone"
            type="tel"
            defaultValue={defaults.whatsappPhone}
            placeholder="98765 43210"
          />
        </Field>
      </div>

      {!state.ok && !errors ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending} className="self-start">
        Save profile
      </Button>
    </form>
  );
}
