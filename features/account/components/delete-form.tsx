"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { deleteAccount, deleteCreatorProfile } from "../actions";

const ACTIONS = { creator: deleteCreatorProfile, account: deleteAccount };

/**
 * A permanent delete behind two steps: open the form, then type DELETE.
 * `what` picks the server action (a key, since functions can't be passed from a page).
 */
export function DeleteForm({ what, label }: { what: keyof typeof ACTIONS; label: string }) {
  const [open, setOpen] = useState(false);
  const { state, action, onSubmit, pending } = useActionForm(ACTIONS[what]);
  const id = `confirm-delete-${what}`;
  const fieldError = state.ok ? undefined : state.fieldErrors?.confirm?.[0];

  if (!open) {
    return (
      <Button type="button" variant="secondary" className="self-start" onClick={() => setOpen(true)}>
        <Trash2 /> {label}
      </Button>
    );
  }
  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <Field id={id} label="Type DELETE to confirm" error={fieldError}>
        <Input
          id={id}
          name="confirm"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={fieldError ? `${id}-error` : undefined}
          className="max-w-xs"
          autoFocus
        />
      </Field>
      {!state.ok && !fieldError ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="danger" loading={pending}>
          <Trash2 /> {label}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
