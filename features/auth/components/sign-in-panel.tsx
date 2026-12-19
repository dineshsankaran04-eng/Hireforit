import Link from "next/link";
import { EmailSignIn } from "./email-sign-in";
import { GoogleButton } from "./google-button";

/** Google + email sign-in, used on the login page and in the sign-in dialog. */
export function SignInPanel({ next, error }: { next: string; error?: string }) {
  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <p role="alert" className="rounded-md bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      ) : null}
      <GoogleButton next={next} />
      <div className="flex items-center gap-3 text-xs font-semibold text-ink-500 uppercase">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <EmailSignIn next={next} />
      <p className="text-xs text-ink-500">
        By continuing you agree to HireForIt&apos;s{" "}
        <Link href="/terms" className="underline hover:text-ink-900">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline hover:text-ink-900">
          privacy policy
        </Link>
        . New here? Signing in creates your account.
      </p>
    </div>
  );
}
