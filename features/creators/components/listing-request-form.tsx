"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { requestListingChange } from "../listing-actions";

/** Claim ("this is me") or removal request for an unclaimed listing. */
export function ListingRequestForm({
  creatorId,
  kind,
  defaultName,
}: {
  creatorId: string;
  kind: "claim" | "remove";
  defaultName?: string;
}) {
  const { state, action, onSubmit, pending } = useActionForm(requestListingChange);
  const errors = state.ok ? undefined : state.fieldErrors;

  if (state.ok && state.message) {
    return (
      <p role="status" className="rounded-lg bg-success/10 p-4 text-ink-900">
        {state.message}
      </p>
    );
  }

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="creatorId" value={creatorId} />
      <input type="hidden" name="kind" value={kind} />
      <Field id="lr-name" label="Your name" error={errors?.name?.[0]}>
        <Input
          id="lr-name"
          name="name"
          defaultValue={defaultName}
          autoComplete="name"
          aria-invalid={errors?.name ? true : undefined}
          required
        />
      </Field>
      <Field
        id="lr-contact"
        label="How can we reach you?"
        hint={
          kind === "claim"
            ? "The phone number or Instagram account on your public page, so we can check it's you"
            : "A phone number, email or Instagram handle"
        }
        error={errors?.contact?.[0]}
      >
        <Input id="lr-contact" name="contact" aria-invalid={errors?.contact ? true : undefined} required />
      </Field>
      <Field id="lr-message" label="Anything else? (optional)" error={errors?.message?.[0]}>
        <Textarea id="lr-message" name="message" maxLength={1000} />
      </Field>
      {!state.ok && !errors ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="lg"
        block
        loading={pending}
        variant={kind === "remove" ? "secondary" : "primary"}
      >
        {kind === "claim" ? "Send claim request" : "Ask us to remove this page"}
      </Button>
    </form>
  );
}
