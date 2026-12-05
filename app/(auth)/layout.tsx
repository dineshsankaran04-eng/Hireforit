import Link from "next/link";
import { Logo } from "@/components/navigation/logo";

/** Sign-in and onboarding frame: purple brand panel beside a white card (stacked on mobile). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="flex flex-col justify-between gap-6 bg-brand-500 px-6 pt-6 pb-10 text-white lg:p-12">
        <Logo onDark />
        <div className="flex flex-col gap-2">
          <p className="text-3xl leading-tight font-bold lg:text-4xl">Find trusted creators near you</p>
          <p className="text-lg font-semibold">
            <span className="opacity-80">— just </span>
            <span className="text-accent-400">Hireforit.</span>
          </p>
        </div>
        <p className="hidden text-sm text-white/80 lg:block">
          See real work and starting prices, then contact creators directly. No payments or bookings through
          us.
        </p>
      </aside>
      <main
        id="main"
        className="-mt-6 rounded-t-xl bg-surface px-6 py-8 lg:mt-0 lg:grid lg:place-items-center lg:rounded-none lg:p-12"
      >
        <div className="mx-auto w-full max-w-md">{children}</div>
        <p className="mx-auto mt-8 max-w-md text-center text-sm text-ink-500 lg:hidden">
          <Link href="/" className="font-semibold text-brand-500">
            Keep browsing without an account
          </Link>
        </p>
      </main>
    </div>
  );
}
