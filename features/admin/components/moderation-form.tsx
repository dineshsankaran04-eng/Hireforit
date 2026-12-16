"use client";

import { startTransition, useEffect, useId, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { moderate } from "../actions";
import type { Decision, ModerationKind } from "../schema";

const LABELS: Record<Decision, string> = {
  publish: "Restore",
  hide: "Hide",
  remove: "Remove",
  keep: "Keep, close reports",
  remove_photo: "Remove photo",
  suspend: "Suspend",
  restore: "Restore",
};
const DANGER = new Set<Decision>(["hide", "remove", "remove_photo", "suspend"]);

/**
 * Buttons for one moderation decision, with an optional note for the audit log.
 * The clicked button's value says which decision was made.
 */
export function ModerationForm({
  kind,
  target,
  decisions,
  label,
}: {
  kind: ModerationKind;
  target: string;
  decisions: Decision[];
  label: string;
}) {
  const { state, action, pending } = useActionForm(moderate);
  const noteId = useId();

  useEffect(() => {
    if (!state.ok) toast.error(state.error);
    else if (state.message) toast.success(state.message);
  }, [state]);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => action(formData));
  };

  if (!decisions.length) return null;
  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-col gap-2" aria-label={label}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="target" value={target} />
      <label htmlFor={noteId} className="sr-only">
        Note for the audit log (optional)
      </label>
      <Input
        id={noteId}
        name="note"
        maxLength={500}
        placeholder="Note for the audit log (optional)"
        className="h-9"
      />
      <div className="flex flex-wrap gap-2">
        {decisions.map((d) => (
          <Button
            key={d}
            type="submit"
            name="decision"
            value={d}
            size="sm"
            variant={DANGER.has(d) ? "danger" : "secondary"}
            disabled={pending}
          >
            {LABELS[d]}
          </Button>
        ))}
      </div>
    </form>
  );
}
