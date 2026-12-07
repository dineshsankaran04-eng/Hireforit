"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ImageFrame } from "@/components/ui/image-frame";
import { mediaUrl } from "@/lib/media/url";
import { cn } from "@/lib/utils/cn";
import { setServiceImages } from "../actions";

type Item = { id: string; thumb_path: string; caption: string | null };

/** Choose which portfolio photos illustrate this service. */
export function ServiceImages({
  serviceId,
  items,
  linked,
}: {
  serviceId: string;
  items: Item[];
  linked: string[];
}) {
  const [picked, setPicked] = useState<string[]>(linked);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (!items.length)
    return <p className="text-sm text-ink-500">Add portfolio photos first, then link them here.</p>;
  return (
    <div className="flex flex-col gap-4">
      <ul className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {items.map((item, i) => {
          const on = picked.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={on}
                aria-label={item.caption ?? `Portfolio photo ${i + 1}`}
                onClick={() => setPicked((p) => (on ? p.filter((x) => x !== item.id) : [...p, item.id]))}
                className={cn("block w-full rounded-lg ring-offset-2", on && "ring-4 ring-brand-500")}
              >
                <ImageFrame src={mediaUrl(item.thumb_path)!} alt="" ratio="1/1" />
              </button>
            </li>
          );
        })}
      </ul>
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        loading={pending}
        onClick={() =>
          start(async () => {
            const result = await setServiceImages(serviceId, picked);
            if (result.ok) {
              toast.success("Photos linked");
              router.refresh();
            } else toast.error(result.error);
          })
        }
      >
        Save linked photos
      </Button>
    </div>
  );
}
