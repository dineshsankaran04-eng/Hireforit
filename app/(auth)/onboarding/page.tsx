import type { Metadata } from "next";
import { OnboardingForm } from "@/features/onboarding/components/onboarding-form";
import { listCategories, listCities, listMyInterestIds } from "@/features/onboarding/queries";
import { requireAccount } from "@/lib/auth/guards";
import { safeNextPath } from "@/lib/auth/safe-next";

export const metadata: Metadata = { title: "Welcome", robots: { index: false } };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : undefined);
  const account = await requireAccount(`/onboarding?next=${encodeURIComponent(next)}`);
  const [cities, categories, interests] = await Promise.all([
    listCities(),
    listCategories(),
    listMyInterestIds(account.id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl">{account.onboarded ? "Your details" : "Welcome to Hireforit"}</h1>
        <p className="text-ink-500">A few quick details so we can show you the right creators.</p>
      </div>
      <OnboardingForm
        next={next}
        cities={cities}
        categories={categories}
        defaults={{ fullName: account.fullName ?? "", cityId: account.cityId ?? "", interests }}
      />
    </div>
  );
}
