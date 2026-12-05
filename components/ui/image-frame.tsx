import * as React from "react";
import { cn } from "@/lib/utils/cn";

type ImageFrameProps = {
  src: string;
  alt: string;
  /** Fixed ratio for cards (e.g. "4/3"); omit with width/height for masonry so images keep their shape. */
  ratio?: `${number}/${number}`;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  sizes?: string;
};

/**
 * Rounded image container that never stretches the picture.
 * Images are pre-resized on upload (docs/ARCHITECTURE.md section 6), so a plain
 * <img> with lazy loading is used instead of the Next.js image optimiser,
 * which would need a paid service on Cloudflare.
 */
export function ImageFrame({
  src,
  alt,
  ratio,
  width,
  height,
  className,
  priority = false,
  sizes,
}: ImageFrameProps) {
  return (
    <div
      className={cn("relative overflow-hidden rounded-lg bg-surface-muted", className)}
      style={
        ratio ? { aspectRatio: ratio } : width && height ? { aspectRatio: `${width}/${height}` } : undefined
      }
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- see component comment */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={priority ? "high" : "auto"}
        className="absolute inset-0 size-full object-cover"
      />
    </div>
  );
}
