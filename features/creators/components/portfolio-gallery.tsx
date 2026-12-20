"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ImageFrame } from "@/components/ui/image-frame";
import { cn } from "@/lib/utils/cn";

export type GalleryPhoto = {
  id: string;
  thumb: string;
  full: string;
  width: number;
  height: number;
  alt: string;
  caption: string | null;
};

/**
 * Portfolio masonry with a full-screen viewer. Tap a photo to open it, swipe
 * sideways (or use the arrow keys and buttons) to move through the set, and close
 * with the button, Escape or the back gesture of the dialog. Without JavaScript each
 * thumbnail still links to the full-size photo.
 */
export function PortfolioGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = React.useState<number | null>(null);

  return (
    <>
      <ul className="columns-2 gap-3 md:columns-3 xl:columns-4 [&>li]:mb-3">
        {photos.map((p, i) => (
          <li key={p.id} className="break-inside-avoid">
            <figure className="flex flex-col gap-1">
              <a
                href={p.full}
                target="_blank"
                rel="noopener"
                className="pressable block rounded-lg"
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  setOpen(i);
                }}
              >
                <ImageFrame src={p.thumb} alt={p.alt} width={p.width} height={p.height} priority={i < 4} />
              </a>
              {p.caption ? <figcaption className="text-sm text-ink-500">{p.caption}</figcaption> : null}
            </figure>
          </li>
        ))}
      </ul>
      <DialogPrimitive.Root open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        {open !== null ? <Viewer photos={photos} start={open} /> : null}
      </DialogPrimitive.Root>
    </>
  );
}

function Viewer({ photos, start }: { photos: GalleryPhoto[]; start: number }) {
  const track = React.useRef<HTMLDivElement>(null);
  const [index, setIndex] = React.useState(start);

  // Jump (without animating) to the photo that was tapped.
  React.useLayoutEffect(() => {
    const el = track.current;
    if (el) el.scrollLeft = start * el.clientWidth;
  }, [start]);

  const go = (to: number) => {
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(photos.length - 1, to));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  const onScroll = () => {
    const el = track.current;
    if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  const photo = photos[index] ?? photos[start];

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink-900 data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        aria-describedby={undefined}
        className="fixed inset-0 z-50 flex flex-col text-white outline-none data-[state=open]:animate-pop-in"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1);
          if (e.key === "ArrowLeft") go(index - 1);
        }}
      >
        <div className="flex items-center justify-between gap-4 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
          <DialogPrimitive.Title className="text-sm font-semibold text-white tabular-nums" aria-live="polite">
            Photo {index + 1} of {photos.length}
          </DialogPrimitive.Title>
          <DialogPrimitive.Close
            className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition-[background-color,scale] hover:bg-white/20 active:scale-90"
            aria-label="Close photos"
          >
            <X className="size-5" aria-hidden />
          </DialogPrimitive.Close>
        </div>

        <div
          ref={track}
          onScroll={onScroll}
          className="rail flex min-h-0 flex-1 overflow-x-auto overscroll-contain"
          tabIndex={-1}
        >
          {photos.map((p, i) => (
            <div
              key={p.id}
              className="grid h-full w-full shrink-0 snap-center snap-always place-items-center px-2"
              aria-hidden={i !== index}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- pre-resized image (see ImageFrame) */}
              <img
                src={Math.abs(i - index) <= 1 ? p.full : p.thumb}
                alt={p.alt}
                width={p.width}
                height={p.height}
                className="max-h-full max-w-full rounded-md object-contain select-none"
                draggable={false}
                loading={Math.abs(i - index) <= 1 ? "eager" : "lazy"}
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p className="min-h-5 flex-1 text-sm text-white/80">{photo?.caption}</p>
          <div className="hidden gap-2 sm:flex">
            <NavButton label="Previous photo" disabled={index === 0} onClick={() => go(index - 1)}>
              <ChevronLeft className="size-5" aria-hidden />
            </NavButton>
            <NavButton
              label="Next photo"
              disabled={index === photos.length - 1}
              onClick={() => go(index + 1)}
            >
              <ChevronRight className="size-5" aria-hidden />
            </NavButton>
          </div>
        </div>
        <Dots count={photos.length} index={index} />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function NavButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition-[background-color,scale,opacity] hover:bg-white/20 active:scale-90 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** Position dots for small sets; larger sets rely on the "Photo n of m" title. */
function Dots({ count, index }: { count: number; index: number }) {
  if (count < 2 || count > 12) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-[max(4.25rem,calc(env(safe-area-inset-bottom)+3.5rem))] flex justify-center gap-1.5 sm:hidden"
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded-full bg-white transition-[width,opacity] duration-300 ease-out",
            i === index ? "w-4 opacity-100" : "w-1.5 opacity-40",
          )}
        />
      ))}
    </div>
  );
}
