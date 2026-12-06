import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv } from "@/lib/config/env";

const valid = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "x".repeat(40),
};

describe("environment validation", () => {
  it("accepts a complete public config", () => {
    expect(parsePublicEnv(valid)).toEqual(valid);
  });

  it("names every missing variable and points to the setup guide", () => {
    expect(() => parsePublicEnv({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL[\s\S]*docs\/DEPLOYMENT\.md/);
  });

  it("rejects a malformed URL", () => {
    expect(() => parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "not a url" })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it("allows the service role key to be absent but not too short", () => {
    expect(parseServerEnv({})).toEqual({ SUPABASE_SERVICE_ROLE_KEY: undefined });
    expect(() => parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "short" })).toThrow();
    expect(parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "" })).toEqual({
      SUPABASE_SERVICE_ROLE_KEY: undefined,
    });
    expect(parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "   " })).toEqual({
      SUPABASE_SERVICE_ROLE_KEY: undefined,
    });
  });
});
