"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ImageFrame } from "@/components/ui/image-frame";
import { ImageUploadButton } from "@/features/studio/components/image-upload-button";
import { mediaUrl } from "@/lib/media/url";
import { addExperiencePhoto, deleteExperience, removeExperiencePhoto } from "../actions";
import type { ExperiencePhoto } from "../queries";

/** The author's controls on their experience: photos, edit and delete. */
export function ExperienceOwnerTools({
  experienceId,
  photos,
}: {
  experienceId: string;
  photos: ExperiencePhoto[];
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();

  const remove = (photoId: string) =>
    start(async () => {
      const result = await removeExperiencePhoto(experienceId, photoId);
      if (!result.ok) return void toast.error(result.error);
      toast.success("Photo removed");
      router.refresh();
    });

  return (
    <section
      aria-labelledby="your-photos-heading"
      className="flex flex-col gap-4 rounded-lg bg-surface-muted p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="your-photos-heading" className="text-lg font-bold">
          Your photos ({photos.length} of 6)
        </h2>
        {photos.length < 6 ? (
          <ImageUploadButton
            kind="experiences"
            inputId="experience-photo-upload"
            label="Add photos"
            multiple
            action={addExperiencePhoto.bind(null, experienceId)}
          />
        ) : null}
      </div>
      {photos.length ? (
        <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {photos.map((p) => (
            <li key={p.id} className="relative">
              <ImageFrame src={mediaUrl(p.thumb_path)!} alt="" ratio="1/1" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                disabled={pending}
                aria-label="Remove this photo"
                className="absolute top-1 right-1 grid size-8 place-items-center rounded-full bg-surface text-ink-900 shadow"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">Photos help others see the work. Add up to 6.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary" size="sm">
          <Link href={`/experiences/${experienceId}/edit`}>
            <Pencil aria-hidden /> Edit
          </Link>
        </Button>
        {confirming ? (
          <Button
            type="button"
            variant="danger"
            size="sm"
            loading={pending}
            onClick={() =>
              start(async () => {
                const result = await deleteExperience(experienceId);
                if (!result.ok) return void toast.error(result.error);
                toast.success("Experience deleted");
                router.push("/account");
              })
            }
          >
            Confirm delete
          </Button>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden /> Delete
          </Button>
        )}
      </div>
    </section>
  );
}
