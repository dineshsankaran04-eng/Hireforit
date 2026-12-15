/**
 * Object keys for images in R2. Keys are random (never user-supplied) and grouped by
 * kind and creator so a creator's files can be found and removed together.
 * Example: portfolio/6f1c…/2b9e…-d.webp (display) and …-t.webp (thumbnail).
 */
export type MediaKind = "avatars" | "portfolio" | "services";

const KEY_PATTERN = /^(avatars|portfolio|services)\/[0-9a-f-]{36}\/[0-9a-f-]{36}-(d|t)\.(webp|jpg)$/;

export function newMediaBase(kind: MediaKind, creatorId: string): string {
  return `${kind}/${creatorId}/${crypto.randomUUID()}`;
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

/** True when `key` is a media key inside `creatorId`'s own folder. */
export function isOwnedMediaKey(key: string, creatorId: string): boolean {
  return isMediaKey(key) && key.split("/")[1] === creatorId;
}
