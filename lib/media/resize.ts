"use client";

/**
 * Resizes a photo in the browser before upload, so uploads are small and image
 * processing stays free (docs/ARCHITECTURE.md section 6). Re-encoding also drops
 * EXIF data such as GPS location. WebP is used where the browser can encode it;
 * Safari falls back to JPEG. The server re-checks format and size.
 */
export type ResizedPair = { display: Blob; thumb: Blob; width: number; height: number };

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
export const acceptAttribute = ACCEPTED.join(",");
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

async function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  const webp = await toBlob("image/webp");
  if (webp && webp.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("encode");
  return jpeg;
}

function draw(
  source: ImageBitmap,
  width: number,
  height: number,
  crop?: { sx: number; sy: number; size: number },
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.imageSmoothingQuality = "high";
  if (crop) ctx.drawImage(source, crop.sx, crop.sy, crop.size, crop.size, 0, 0, width, height);
  else ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function scaled(w: number, h: number, longEdge: number) {
  const scale = Math.min(1, longEdge / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

/** Throws an Error whose message is safe to show. */
export async function resizeImage(
  file: File,
  sizes: { display: number; thumb: number },
  options: { square?: boolean } = {},
): Promise<ResizedPair> {
  if (file.size > MAX_INPUT_BYTES) throw new Error("That photo is over 25 MB. Please pick a smaller one.");
  if (file.type && !ACCEPTED.includes(file.type))
    throw new Error("Please pick a JPEG, PNG, WebP or HEIC photo.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("This photo couldn't be read on this device. Try a JPEG or PNG.");
  }
  try {
    if (options.square) {
      const size = Math.min(bitmap.width, bitmap.height);
      const crop = { sx: (bitmap.width - size) / 2, sy: (bitmap.height - size) / 2, size };
      const d = Math.min(sizes.display, size);
      const t = Math.min(sizes.thumb, size);
      return {
        display: await encode(draw(bitmap, d, d, crop), 0.85),
        thumb: await encode(draw(bitmap, t, t, crop), 0.8),
        width: d,
        height: d,
      };
    }
    const d = scaled(bitmap.width, bitmap.height, sizes.display);
    const t = scaled(bitmap.width, bitmap.height, sizes.thumb);
    return {
      display: await encode(draw(bitmap, d.width, d.height), 0.82),
      thumb: await encode(draw(bitmap, t.width, t.height), 0.78),
      width: d.width,
      height: d.height,
    };
  } finally {
    bitmap.close();
  }
}
