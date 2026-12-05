"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, fieldBase } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";
import type { ActionResult } from "@/lib/utils/action-result";
import type { Option } from "@/features/onboarding/queries";
import { startCreatorProfile } from "../actions";
import { slugify } from "../slug";

export function StartCreatorForm({ cities, defaultCityId }: { cities: Option[]; defaultCityId: string }) {
  const [state, action, pending] = useActionState<ActionResult, FormData>(startCreatorProfile, { ok: true });
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const errors = state.ok ? undefined : state.fieldErrors;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <Field
        id="cr-name"
        label="Creator or business name"
        hint="This is how customers will see you"
        error={errors?.displayName?.[0]}
      >
        <Input
          id="cr-name"
          name="displayName"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!slugEdited) setSlug(slugify(e.target.value));
          }}
          placeholder="Photography by Arun"
          aria-invalid={errors?.displayName ? true : undefined}
          required
        />
      </Field>
      <Field
        id="cr-slug"
        label="Profile address"
        hint={`Your page: /creator/${slug || "your-name"}`}
        error={errors?.slug?.[0]}
      >
        <Input
          id="cr-slug"
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlugEdited(true);
            setSlug(e.target.value.toLowerCase());
          }}
          placeholder="photography-by-arun"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={errors?.slug ? true : undefined}
          required
        />
      </Field>
      <Field id="cr-city" label="Where do you work?" error={errors?.cityId?.[0]}>
        <select
          id="cr-city"
          name="cityId"
          defaultValue={defaultCityId}
          className={cn(fieldBase, "h-12")}
          required
        >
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
        Create my creator profile
      </Button>
      <p className="text-sm text-ink-500">
        Your profile stays private as a draft until you add your work and publish it.
      </p>
    </form>
  );
}
