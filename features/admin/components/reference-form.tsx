"use client";

import { useEffect, useId } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActionForm } from "@/lib/utils/use-action-form";
import { saveCategory, saveCity } from "../actions";

type Row = {
  id?: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  icon?: string | null;
  state?: string;
};

const ACTIONS = { category: saveCategory, city: saveCity };

/** One editable row (or the "add" row) for a category or a city. */
export function ReferenceForm({ kind, row }: { kind: keyof typeof ACTIONS; row?: Row }) {
  const { state, action, onSubmit, pending } = useActionForm(ACTIONS[kind]);
  const id = useId();
  const errors = state.ok ? {} : (state.fieldErrors ?? {});

  useEffect(() => {
    if (!state.ok) toast.error(state.error);
    else if (state.message) toast.success(state.message);
  }, [state]);

  const field = (name: string, label: string, value: string | number | undefined, className = "") => {
    const error = (errors as Record<string, string[] | undefined>)[name]?.[0];
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        <label htmlFor={`${id}-${name}`} className="text-xs font-bold text-ink-500">
          {label}
        </label>
        <Input
          id={`${id}-${name}`}
          name={name}
          defaultValue={value}
          className="h-9"
          inputMode={name === "sortOrder" ? "numeric" : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-${name}-error` : undefined}
        />
        {error ? (
          <span id={`${id}-${name}-error`} className="text-xs text-danger">
            {error}
          </span>
        ) : null}
      </div>
    );
  };

  return (
    <form action={action} onSubmit={onSubmit} className="flex flex-wrap items-end gap-3" noValidate>
      {row?.id ? <input type="hidden" name="id" value={row.id} /> : null}
      {field("name", "Name", row?.name, "min-w-36 flex-1")}
      {kind === "city" ? field("state", "State", row?.state, "min-w-32 flex-1") : null}
      {field("slug", "Address", row?.slug, "min-w-32 flex-1")}
      {kind === "category" ? field("icon", "Icon", row?.icon ?? "", "w-28") : null}
      {field("sortOrder", "Order", row?.sort_order ?? 0, "w-20")}
      <label className="flex h-9 items-center gap-2 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={row?.is_active ?? true} className="size-4" />
        Shown
      </label>
      <Button type="submit" size="sm" variant={row?.id ? "secondary" : "primary"} loading={pending}>
        {row?.id ? "Save" : "Add"}
      </Button>
    </form>
  );
}
