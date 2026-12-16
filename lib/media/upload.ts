import "server-only";
import { readImageInfo, type ImageInfo } from "./image-info";
import { isOwnedMediaKey, mediaKey, newMediaBase, type MediaKind } from "./keys";
import { imageSizes } from "./sizes";
import { getMediaStore } from "./store";

const MAX_DISPLAY_BYTES = 3 * 1024 * 1024;
const MAX_THUMB_BYTES = 512 * 1024;

export type StoredImage = { displayKey: string; thumbKey: string; width: number; height: number };
export type UploadError = { ok: false; error: string };

async function readFile(value: FormDataEntryValue | null, maxBytes: number): Promise<Uint8Array | null> {
  if (!(value instanceof Blob) || value.size === 0 || value.size > maxBytes) return null;
  return new Uint8Array(await value.arrayBuffer());
}

function fits(info: ImageInfo, longEdge: number): boolean {
  return Math.max(info.width, info.height) <= longEdge;
}

/**
 * Validates the resized display image and thumbnail in `formData` ("display", "thumb")
 * and stores both under fresh random keys. The caller has already checked ownership.
 */
export async function storeImagePair(
  formData: FormData,
  kind: MediaKind,
  /** Folder owner: the creator id, or the experience id for experience photos. */
  ownerId: string,
): Promise<({ ok: true } & StoredImage) | UploadError> {
  const display = await readFile(formData.get("display"), MAX_DISPLAY_BYTES);
  const thumb = await readFile(formData.get("thumb"), MAX_THUMB_BYTES);
  if (!display || !thumb)
    return { ok: false, error: "That image is too large or empty. Please try another." };

  const displayInfo = readImageInfo(display);
  const thumbInfo = readImageInfo(thumb);
  const rule = imageSizes[kind];
  if (!displayInfo || !thumbInfo || !fits(displayInfo, rule.display) || !fits(thumbInfo, rule.thumb)) {
    return { ok: false, error: "Please upload a JPEG, PNG, WebP or HEIC photo." };
  }

  const base = newMediaBase(kind, ownerId);
  const displayKey = mediaKey(base, "d", displayInfo.format);
  const thumbKey = mediaKey(base, "t", thumbInfo.format);
  const store = getMediaStore();
  await store.put(displayKey, display);
  await store.put(thumbKey, thumb);
  return { ok: true, displayKey, thumbKey, width: displayInfo.width, height: displayInfo.height };
}

/**
 * Removes stored files that belong to `ownerId` (a creator, or an experience). Keys
 * outside that owner's own folder (or not media keys at all) are skipped, so a tampered database row can
 * never make the server delete someone else's image (security audit H1).
 * Failures are logged, never shown: the database row is the source of truth.
 */
export async function deleteImages(ownerId: string, keys: (string | null | undefined)[]): Promise<void> {
  const list = keys.filter((k): k is string => Boolean(k) && isOwnedMediaKey(k!, ownerId));
  if (!list.length) return;
  try {
    await getMediaStore().delete(list);
  } catch (error) {
    console.error("media delete failed", error instanceof Error ? error.message : "unknown");
  }
}
