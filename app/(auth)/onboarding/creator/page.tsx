import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StartCreatorForm } from "@/features/creators/components/start-creator-form";
import { listCities } from "@/features/onboarding/queries";
import { requireOnboardedAccount } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Become a creator", robots: { index: false } };

export default async function CreatorOnboardingPage() {
  const account = await requireOnboardedAccount("/onboarding/creator");
  if (account.creator) redirect("/studio");
  const cities = await listCities();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl">Show your work on Hireforit</h1>
        <p className="text-ink-500">
          Start with your name and profile address. You&apos;ll add your photo, portfolio, services and prices
          next.
        </p>
      </div>
      <StartCreatorForm cities={cities} defaultCityId={account.cityId ?? ""} />
    </div>
  );
}
