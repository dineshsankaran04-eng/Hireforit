import { getMediaStore } from "@/lib/media/store";
import { isMediaKey } from "@/lib/media/keys";

/**
 * Serves stored images when there is no public bucket address (local development
 * and browser tests). In production, images load straight from the public R2
 * bucket (NEXT_PUBLIC_MEDIA_BASE_URL) and this route is not used.
 */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key: parts } = await params;
  const key = parts.join("/");
  if (!isMediaKey(key)) return new Response("Not found", { status: 404 });
  const file = await getMediaStore().get(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body as BodyInit, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
