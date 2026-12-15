/**
 * Public address of a stored image. In production this is the public R2 bucket
 * (NEXT_PUBLIC_MEDIA_BASE_URL); locally the app serves files itself at /media.
 */
export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  const base = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || "/media").replace(/\/$/, "");
  return `${base}/${key}`;
}
