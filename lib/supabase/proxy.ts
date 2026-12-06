import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/config/env";
import { strayAuthCodeRedirect } from "@/lib/auth/stray-code";

/**
 * Refreshes the Supabase session cookie on each request so that server
 * components always see a valid session. It does not make authorization
 * decisions; those happen in server code and in the database (RLS).
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const stray = strayAuthCodeRedirect(request.nextUrl);
  if (stray) return NextResponse.redirect(stray);

  let response = NextResponse.next({ request });
  const env = getPublicEnv();

  const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [key, value] of Object.entries(headers ?? {})) {
          response.headers.set(key, value);
        }
      },
    },
  });

  // Validates the token (and refreshes it if needed). Do not remove.
  await supabase.auth.getClaims();

  return response;
}
