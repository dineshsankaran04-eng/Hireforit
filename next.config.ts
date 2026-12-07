import type { NextConfig } from "next";

/**
 * Security headers for every response (docs/SECURITY.md section 5).
 * The Content-Security-Policy is tightened further once Supabase, Google and
 * R2 image origins are configured in Milestones 2-3.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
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
    // Images are resized before upload and served from Cloudflare R2.
    // The built-in optimiser would need a paid service on Cloudflare, so it is off.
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
