"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import type { MediaKind } from "@/lib/media/keys";
import { imageSizes } from "@/lib/media/sizes";
import { acceptAttribute, resizeImage } from "@/lib/media/resize";
import type { ActionResult } from "@/lib/utils/action-result";

type Props = {
  kind: MediaKind;
  label: string;
  /** Receives FormData with "display" and "thumb" files. */
  action: (formData: FormData) => Promise<ActionResult<unknown>>;
  multiple?: boolean;
  square?: boolean;
  variant?: ButtonProps["variant"];
  inputId?: string;
};

/** Picks photos, resizes them in the browser, then sends them to a server action one by one. */
export function ImageUploadButton({
  kind,
  label,
  action,
  multiple,
  square,
  variant = "secondary",
  inputId,
}: Props) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [progress, setProgress] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const list = [...files].slice(0, multiple ? 20 : 1);
    let added = 0;
    for (const [index, file] of list.entries()) {
      setProgress(list.length > 1 ? `Uploading ${index + 1} of ${list.length}…` : "Uploading…");
      try {
        const resized = await resizeImage(file, imageSizes[kind], { square });
        const ext = (b: Blob) => (b.type === "image/webp" ? "webp" : "jpg");
        const form = new FormData();
        form.set("display", resized.display, `display.${ext(resized.display)}`);
        form.set("thumb", resized.thumb, `thumb.${ext(resized.thumb)}`);
        const result = await action(form);
        if (!result.ok) {
          toast.error(result.error);
          break;
        }
        added += 1;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "That photo couldn't be uploaded.");
        break;
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    if (added) {
      toast.success(added > 1 ? `${added} photos added` : square ? "Photo updated" : "Photo added");
      router.refresh();
    }
  }

  return (
    <>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept={acceptAttribute}
        multiple={multiple}
        className="sr-only"
        aria-label={label}
        onChange={(e) => void upload(e.target.files)}
      />
      <Button
        type="button"
        variant={variant}
        loading={progress !== null}
        onClick={() => input.current?.click()}
      >
        {progress === null ? <ImagePlus /> : null}
        {progress ?? label}
      </Button>
    </>
  );
}
