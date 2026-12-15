"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { ActionResult } from "./action-result";

/**
 * Like `useActionState`, but keeps what the person typed when the server returns
 * an error. React resets uncontrolled form fields after a `<form action>` submission,
 * which would wipe the form on every validation error. Use `onSubmit` on the form
 * (and keep `action` for no-JavaScript fallback).
 */
export function useActionForm<T = undefined>(
  handler: (prev: ActionResult<T>, formData: FormData) => Promise<ActionResult<T>>,
) {
  const [state, dispatch, pending] = useActionState<ActionResult<T>, FormData>(handler, { ok: true });
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  };
  return { state, action: dispatch, onSubmit, pending };
}
