import type { NextConfig } from "next";

/** Origin of a configured URL, or null when unset or invalid. */
function originOf(value: string | undefined): string | null {
  try {
    return value ? new URL(value).origin : null;
  } catch {
    return null;
  }
}

const isDev = process.env.NODE_ENV !== "production";
const supabaseOrigin = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
const mediaOrigin = originOf(process.env.NEXT_PUBLIC_MEDIA_BASE_URL);

/**
 * Content-Security-Policy (docs/SECURITY.md section 5; audit finding M1).
 * Resources may only come from this site, Supabase (sign-in, data and image storage)
 * and the image bucket address. Scripts still allow inline code because Next.js adds inline bootstrap scripts;
 * a nonce-based script policy would force every page to render per request, so it is
 * decided at launch (Milestone 8).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Supabase is allowed for images too: they are stored in its Storage bucket.
  ["img-src 'self' data: blob:", mediaOrigin, supabaseOrigin].filter(Boolean).join(" "),
  "font-src 'self' data:",
  ["connect-src 'self'", supabaseOrigin, supabaseOrigin?.replace(/^http/, "ws"), isDev ? "ws: wss:" : null]
    .filter(Boolean)
    .join(" "),
  "frame-src 'none'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com" + (supabaseOrigin ? ` ${supabaseOrigin}` : ""),
  "object-src 'none'",
].join("; ");

/** Security headers for every response (docs/SECURITY.md section 5). */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  // Cache Components / Partial Prefetching are off: OpenNext on Cloudflare does not
  // fully support them yet. Revisit when it does (docs/ARCHITECTURE.md).
  cacheComponents: false,
  poweredByHeader: false,
  experimental: {
    // Resized images are posted to server actions (display ≤ 3 MB + thumbnail).
    serverActions: { bodySizeLimit: "4mb" },
  },
  images: {
    // Images are resized before upload and served from the Supabase Storage bucket.
    // The built-in optimiser would need a paid plan, so it is off.
    unoptimized: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

// Lets `next dev` use Cloudflare bindings (R2 etc.) locally. Safe no-op otherwise.
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
void initOpenNextCloudflareForDev();
