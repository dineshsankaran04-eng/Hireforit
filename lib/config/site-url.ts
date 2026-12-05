import { getPublicEnv } from "./env";

/** Absolute URL on this site, used for auth redirects and emails. */
export function absoluteUrl(path: string): string {
  const base = getPublicEnv().NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
