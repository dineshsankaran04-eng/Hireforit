import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardBody } from "@/components/ui/card";
import { listCategories, listCities } from "@/features/onboarding/queries";
import { uploadAvatar } from "@/features/studio/actions";
import { ImageUploadButton } from "@/features/studio/components/image-upload-button";
import { ProfileForm } from "@/features/studio/components/profile-form";
import { formatPhoneForInput } from "@/features/studio/format";
import { PublishCard } from "@/features/studio/components/publish-card";
import { getMyCreatorProfile } from "@/features/studio/queries";
import { requireCreator } from "@/lib/auth/guards";
import { mediaUrl } from "@/lib/media/url";

export const metadata: Metadata = { title: "Profile" };

export default async function StudioProfilePage() {
  const { creator } = await requireCreator("/studio/profile");
  const [profile, cities, categories] = await Promise.all([
    getMyCreatorProfile(creator.id),
    listCities(),
    listCategories(),
  ]);
  if (!profile) return null;
  const avatar = mediaUrl(profile.avatar_path);

  return (
    <>
      <PageHeader title="Profile" description="What customers see at the top of your page." />
      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <Card>
          <CardBody className="gap-8">
            <div className="flex items-center gap-4">
              <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-50 text-3xl font-bold text-brand-500">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame)
                  <img src={avatar} alt="Your profile photo" className="size-full object-cover" />
                ) : (
                  profile.display_name.charAt(0).toUpperCase()
                )}
              </div>
              <div className="flex flex-col gap-2">
                <ImageUploadButton
                  kind="avatars"
                  square
                  label={avatar ? "Change photo" : "Add profile photo"}
                  action={uploadAvatar}
                  inputId="avatar-upload"
                />
                <p className="text-xs text-ink-500">
                  A clear photo of you or your logo. Cropped to a square.
                </p>
              </div>
            </div>
            <ProfileForm
              cities={cities}
              categories={categories}
              defaults={{
                displayName: profile.display_name,
                slug: profile.slug,
                bio: profile.bio ?? "",
                cityId: profile.city_id ?? "",
                contactPhone: formatPhoneForInput(profile.contact_phone),
                whatsappPhone: formatPhoneForInput(profile.whatsapp_phone),
                startingPrice: profile.starting_price_inr?.toString() ?? "",
                specialties: profile.specialties.join(", "),
                categoryIds: profile.categoryIds,
              }}
            />
          </CardBody>
        </Card>
        <div>
          <PublishCard status={profile.status} slug={profile.slug} gaps={profile.gaps} />
        </div>
      </div>
    </>
  );
}
