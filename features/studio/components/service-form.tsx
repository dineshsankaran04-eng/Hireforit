"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { createService, updateService } from "../actions";

type Props = {
  serviceId?: string;
  defaults?: {
    name: string;
    description: string;
    startingPrice: string;
    durationMinutes: string;
    published: boolean;
  };
};

/** Create or edit a service's basics. Packages and planner options are edited below it. */
export function ServiceForm({ serviceId, defaults }: Props) {
  const handler = serviceId ? updateService.bind(null, serviceId) : createService;
  const { state, action, onSubmit, pending } = useActionForm(handler);
  const errors = state.ok ? undefined : state.fieldErrors;
  const err = (key: string) => errors?.[key]?.[0];

  useEffect(() => {
    if (state.ok && state.message) toast.success(state.message);
  }, [state]);

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <Field id="sv-name" label="Service name" hint='e.g. "Wedding photography"' error={err("name")}>
        <Input id="sv-name" name="name" defaultValue={defaults?.name} required maxLength={80} />
      </Field>
      <Field id="sv-description" label="Description" error={err("description")}>
        <Textarea
          id="sv-description"
          name="description"
          rows={4}
          maxLength={2000}
          defaultValue={defaults?.description}
        />
      </Field>
      <div className="grid gap-6 md:grid-cols-2">
        <Field
          id="sv-price"
          label="Starting price (₹)"
          hint='Shown as "Starting from ₹X"'
          error={err("startingPrice")}
        >
          <Input
            id="sv-price"
            name="startingPrice"
            inputMode="numeric"
            defaultValue={defaults?.startingPrice}
            placeholder="25000"
            required
          />
        </Field>
        <Field
          id="sv-duration"
          label="Typical duration in minutes (optional)"
          hint="e.g. 240 for half a day"
          error={err("durationMinutes")}
        >
          <Input
            id="sv-duration"
            name="durationMinutes"
            inputMode="numeric"
            defaultValue={defaults?.durationMinutes}
          />
        </Field>
      </div>
      <label className="flex items-center gap-3 text-sm font-semibold text-ink-900">
        <input
          type="checkbox"
          name="publish"
          defaultChecked={defaults?.published ?? true}
          className="size-5 accent-brand-500"
        />
        Show this service on my profile
      </label>
      {!state.ok && !errors ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending} className="self-start">
        {serviceId ? "Save service" : "Create service"}
      </Button>
    </form>
  );
}
