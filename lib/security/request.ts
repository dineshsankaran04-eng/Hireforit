import "server-only";
import { headers } from "next/headers";

/** Best-effort client IP: Cloudflare's header first, then the usual proxy header. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip");
  return ip && ip.length <= 64 ? ip : "unknown";
}
