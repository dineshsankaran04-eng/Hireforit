"use client";

import { useId, useTransition, type FormEvent } from "react";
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
  // `action` is the no-JavaScript fallback. With JavaScript the result is shown as a
  // toast from here, because a decision often removes this card from the list.
  const { action } = useActionForm(moderate);
  const [pending, start] = useTransition();
  const noteId = useId();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    start(async () => {
      const result = await moderate({ ok: true }, formData);
      if (!result.ok) toast.error(result.error);
      else toast.success(result.message ?? "Done");
    });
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
