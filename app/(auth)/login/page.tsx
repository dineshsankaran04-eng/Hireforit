import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInPanel } from "@/features/auth/components/sign-in-panel";
import { getCurrentAccount } from "@/lib/auth/session";
import { safeNextPath } from "@/lib/auth/safe-next";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const errors: Record<string, string> = {
  link: "That sign-in link has expired or was already used. Request a new code below.",
  google: "Google sign-in isn't available right now. Please use email instead.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);
  const account = await getCurrentAccount();
  // Already signed in: new people finish onboarding first, like after a fresh sign-in.
  if (account) redirect(account.onboarded ? next : `/onboarding?next=${encodeURIComponent(next)}`);

  const errorKey = typeof params.error === "string" ? params.error : undefined;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl">Welcome</h1>
        <p className="text-ink-500">Sign in or create your account. It takes less than a minute.</p>
      </div>
      <SignInPanel next={next} error={errorKey ? errors[errorKey] : undefined} />
      <p className="hidden text-center text-sm text-ink-500 lg:block">
        <Link href="/" className="font-semibold text-brand-500">
          Keep browsing without an account
        </Link>
      </p>
    </div>
  );
}
