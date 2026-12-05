import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

/**
 * Refreshes the Supabase session on each request.
 *
 * Why `middleware.ts` and not Next.js 16's `proxy.ts`: proxy.ts always runs on the
 * Node.js runtime, which OpenNext on Cloudflare supports only experimentally.
 * Edge middleware is fully supported there, and Next.js recommends keeping
 * `middleware` when you rely on the Edge runtime. Revisit when OpenNext marks
 * Node proxy as stable (docs/ARCHITECTURE.md, decision log).
 */
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Skip static files and images; run on pages and server actions.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|woff2?)$).*)",
  ],
};
