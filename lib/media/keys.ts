/**
 * Object keys for images in R2. Keys are random (never user-supplied) and grouped by
 * kind and owner (a creator, or an experience for customer photos) so files can be
 * found and removed together.
 * Example: portfolio/6f1c…/2b9e…-d.webp (display) and …-t.webp (thumbnail).
 */
export type MediaKind = "avatars" | "portfolio" | "services" | "experiences";

const KEY_PATTERN =
  /^(avatars|portfolio|services|experiences)\/[0-9a-f-]{36}\/[0-9a-f-]{36}-(d|t)\.(webp|jpg)$/;

export function newMediaBase(kind: MediaKind, ownerId: string): string {
  return `${kind}/${ownerId}/${crypto.randomUUID()}`;
}

export function mediaKey(base: string, size: "d" | "t", format: "webp" | "jpeg"): string {
  return `${base}-${size}.${format === "webp" ? "webp" : "jpg"}`;
}

export function isMediaKey(key: string): boolean {
  return KEY_PATTERN.test(key);
}

export function contentTypeForKey(key: string): string {
  return key.endsWith(".webp") ? "image/webp" : "image/jpeg";
}

/** True when `key` is a media key inside `ownerId`'s own folder. */
export function isOwnedMediaKey(key: string, ownerId: string): boolean {
  return isMediaKey(key) && key.split("/")[1] === ownerId;
}
