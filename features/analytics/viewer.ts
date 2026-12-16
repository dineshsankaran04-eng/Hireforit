import "server-only";
import { headers } from "next/headers";
import { getClientIp } from "@/lib/security/request";

/** Crawlers and link previews don't count as views. */
const BOT = /bot|crawl|spider|slurp|preview|lighthouse|facebookexternalhit|whatsapp/i;

/** Today in India, as YYYY-MM-DD (views are counted per Indian calendar day). */
export function indiaDay(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

/**
 * A keyed hash that identifies one viewer for one day without storing who they
 * are: signed-in people by account, visitors by IP and browser. The day is part
 * of the input, so hashes can't be linked across days. Returns null for bots.
 */
export async function viewerHash(secret: string, accountId: string | null): Promise<string | null> {
  const h = await headers();
  const agent = h.get("user-agent") ?? "";
  if (!agent || BOT.test(agent)) return null;
  const who = accountId ? `account:${accountId}` : `visitor:${await getClientIp()}|${agent.slice(0, 200)}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(`${indiaDay()}|${who}`));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}
