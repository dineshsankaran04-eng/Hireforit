"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { createExperience, updateExperience } from "../actions";

type Option = { id: string; name: string };

type Props = {
  creatorName: string;
  services: Option[];
  cities: Option[];
  /** Share a new experience about this creator… */
  creatorId?: string;
  /** …or edit an existing one. */
  experienceId?: string;
  defaults?: { title: string; body: string; rating: string; serviceId: string; cityId: string };
};

/** Share or edit an experience. Photos are added on the experience's page afterwards. */
export function ExperienceForm({ creatorName, services, cities, creatorId, experienceId, defaults }: Props) {
  const handler = experienceId
    ? updateExperience.bind(null, experienceId)
    : createExperience.bind(null, creatorId ?? "");
  const { state, action, onSubmit, pending } = useActionForm(handler);
  const errors = state.ok ? undefined : state.fieldErrors;
  const err = (key: string) => errors?.[key]?.[0];

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <Field id="ex-title" label="Title" hint='e.g. "Captured every candid moment"' error={err("title")}>
        <Input id="ex-title" name="title" defaultValue={defaults?.title} required maxLength={100} />
      </Field>
      <Field
        id="ex-body"
        label={`Your experience with ${creatorName}`}
        hint="What went well, what could be better, and anything others should know."
        error={err("body")}
      >
        <Textarea id="ex-body" name="body" rows={6} maxLength={2000} defaultValue={defaults?.body} required />
      </Field>
      <div className="grid gap-6 md:grid-cols-3">
        <Field id="ex-rating" label="Rating (optional)" error={err("rating")}>
          <Select id="ex-rating" name="rating" defaultValue={defaults?.rating ?? ""}>
            <option value="">No rating</option>
            <option value="5">5 – Excellent</option>
            <option value="4">4 – Good</option>
            <option value="3">3 – Okay</option>
            <option value="2">2 – Poor</option>
            <option value="1">1 – Very poor</option>
          </Select>
        </Field>
        <Field id="ex-service" label="Service (optional)" error={err("serviceId")}>
          <Select id="ex-service" name="serviceId" defaultValue={defaults?.serviceId ?? ""}>
            <option value="">Not sure / other</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="ex-city" label="Where (optional)" error={err("cityId")}>
          <Select id="ex-city" name="cityId" defaultValue={defaults?.cityId ?? ""}>
            <option value="">Prefer not to say</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {experienceId ? null : (
        <div className="flex flex-col gap-2">
          <label className="flex items-start gap-3 text-sm text-ink-900">
            <input
              type="checkbox"
              name="consent"
              required
              aria-describedby={err("consent") ? "ex-consent-error" : undefined}
              className="mt-0.5 size-5 shrink-0 accent-brand-500"
            />
            <span>
              This is my own, honest experience. I have the right to share any photos I add, and I agree they
              can be shown publicly on HireForIt with my first name.
            </span>
          </label>
          {err("consent") ? (
            <p id="ex-consent-error" role="alert" className="text-sm text-danger">
              {err("consent")}
            </p>
          ) : null}
        </div>
      )}
      {!state.ok && !errors ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" loading={pending} className="self-start">
        {experienceId ? "Save changes" : "Share experience"}
      </Button>
    </form>
  );
}
