"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ImageFrame } from "@/components/ui/image-frame";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { mediaUrl } from "@/lib/media/url";
import type { ActionResult } from "@/lib/utils/action-result";
import { addPortfolioImage, deletePortfolioItem, movePortfolioItem, updateCaption } from "../actions";
import { ImageUploadButton } from "./image-upload-button";

export type PortfolioItem = {
  id: string;
  thumb_path: string;
  width: number;
  height: number;
  caption: string | null;
  status: string;
};

export function PortfolioManager({ items }: { items: PortfolioItem[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState<string | null>(null);

  function run(task: () => Promise<ActionResult>) {
    start(async () => {
      const result = await task();
      if (!result.ok) toast.error(result.error);
      else if (result.message) toast.success(result.message);
      setConfirming(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <ImageUploadButton
          kind="portfolio"
          label="Add photos"
          variant="primary"
          multiple
          action={addPortfolioImage}
          inputId="portfolio-upload"
        />
        <p className="text-sm text-ink-500">
          {items.length} of 60 photos. JPEG, PNG, WebP or HEIC; resized on your device before upload.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No photos yet"
          description="Add at least 3 of your best photos. They appear on your profile and in Explore."
        />
      ) : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4" aria-label="Your portfolio">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="flex flex-col gap-2"
              aria-label={item.caption ?? `Photo ${index + 1}`}
            >
              <div className="relative">
                <ImageFrame
                  src={mediaUrl(item.thumb_path)!}
                  alt={item.caption ?? `Portfolio photo ${index + 1}`}
                  ratio="1/1"
                />
                {item.status !== "published" ? (
                  <Badge tone="warning" className="absolute top-2 left-2">
                    Hidden by HireForIt
                  </Badge>
                ) : null}
              </div>
              <Input
                aria-label={`Caption for photo ${index + 1}`}
                defaultValue={item.caption ?? ""}
                maxLength={200}
                placeholder="Add a caption"
                className="h-10 text-sm"
                onBlur={(e) => {
                  if (e.target.value.trim() !== (item.caption ?? ""))
                    run(() => updateCaption(item.id, e.target.value));
                }}
              />
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move photo ${index + 1} earlier`}
                  disabled={pending || index === 0}
                  onClick={() => run(() => movePortfolioItem(item.id, "up"))}
                >
                  <ArrowUp />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move photo ${index + 1} later`}
                  disabled={pending || index === items.length - 1}
                  onClick={() => run(() => movePortfolioItem(item.id, "down"))}
                >
                  <ArrowDown />
                </Button>
                {confirming === item.id ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    className="ml-auto"
                    loading={pending}
                    onClick={() => run(() => deletePortfolioItem(item.id))}
                  >
                    Confirm remove
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="ml-auto"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => setConfirming(item.id)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
