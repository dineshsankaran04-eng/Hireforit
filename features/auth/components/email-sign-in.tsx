"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ActionResult } from "@/lib/utils/action-result";
import { sendEmailCode, verifyEmailCode, type EmailStepState } from "../actions";

/**
 * Email sign-in in two steps, matching the OTP screens in the designs:
 * 1) enter email, 2) enter the 6-digit code we email (or tap the link in it).
 */
export function EmailSignIn({ next }: { next: string }) {
  const [sendState, sendAction, sending] = useActionState<EmailStepState, FormData>(sendEmailCode, {
    ok: false,
    error: "",
  });
  const [verifyState, verifyAction, verifying] = useActionState<ActionResult, FormData>(verifyEmailCode, {
    ok: true,
  });
  const [changeEmail, setChangeEmail] = useState(false);

  const sentTo = sendState.ok && !changeEmail ? sendState.data?.email : undefined;

  if (sentTo) {
    return (
      <form action={verifyAction} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1">
          <p className="text-lg font-bold text-ink-900">Enter the code</p>
          <p className="text-sm text-ink-500">
            We sent a 6-digit code to <span className="font-semibold text-ink-900">{sentTo}</span>. You can
            also tap the link in that email.
          </p>
        </div>
        <input type="hidden" name="email" value={sentTo} />
        <input type="hidden" name="next" value={next} />
        <Field
          id="login-code"
          label="6-digit code"
          error={!verifyState.ok ? (verifyState.fieldErrors?.code?.[0] ?? verifyState.error) : undefined}
        >
          <Input
            id="login-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            placeholder="••••••"
            className="text-center text-2xl tracking-[0.5em]"
            aria-invalid={!verifyState.ok || undefined}
            aria-describedby={!verifyState.ok ? "login-code-error" : undefined}
            autoFocus
            required
          />
        </Field>
        <Button type="submit" size="lg" block loading={verifying}>
          Continue
        </Button>
        <div className="flex justify-between text-sm">
          <button type="button" className="font-semibold text-brand-500" onClick={() => setChangeEmail(true)}>
            Use a different email
          </button>
          <button
            type="submit"
            formAction={sendAction}
            formNoValidate
            className="font-semibold text-brand-500"
          >
            Resend code
          </button>
        </div>
      </form>
    );
  }

  const emailError =
    !sendState.ok && sendState.error ? (sendState.fieldErrors?.email?.[0] ?? sendState.error) : undefined;

  return (
    <form
      action={(fd) => {
        setChangeEmail(false);
        sendAction(fd);
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      <input type="hidden" name="next" value={next} />
      <Field
        id="login-email"
        label="Email"
        error={emailError}
        hint="We'll email you a code to sign in. No password needed."
      >
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "login-email-error" : "login-email-hint"}
          required
        />
      </Field>
      <Button type="submit" size="lg" block loading={sending}>
        Continue with email
      </Button>
    </form>
  );
}
