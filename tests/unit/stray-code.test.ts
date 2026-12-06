import { describe, expect, it } from "vitest";
import { strayAuthCodeRedirect } from "@/lib/auth/stray-code";

describe("strayAuthCodeRedirect", () => {
  it("sends a home-page sign-in code through the callback", () => {
    const out = strayAuthCodeRedirect(new URL("http://localhost:3000/?code=abc123"));
    expect(out?.pathname).toBe("/auth/callback");
    expect(out?.searchParams.get("code")).toBe("abc123");
    expect(out?.searchParams.get("next")).toBe("/");
    expect(out?.origin).toBe("http://localhost:3000");
  });

  it("leaves other requests alone", () => {
    expect(strayAuthCodeRedirect(new URL("http://localhost:3000/"))).toBeNull();
    expect(strayAuthCodeRedirect(new URL("http://localhost:3000/auth/callback?code=abc"))).toBeNull();
    expect(strayAuthCodeRedirect(new URL("http://localhost:3000/explore?code=abc"))).toBeNull();
  });
});
