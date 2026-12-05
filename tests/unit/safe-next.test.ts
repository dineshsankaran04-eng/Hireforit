import { describe, expect, it } from "vitest";
import { loginHref, safeNextPath } from "@/lib/auth/safe-next";

describe("safeNextPath", () => {
  it("keeps paths on this site, with query and hash", () => {
    expect(safeNextPath("/saved")).toBe("/saved");
    expect(safeNextPath("/creator/arun?intent=save:1#work")).toBe("/creator/arun?intent=save:1#work");
  });

  it.each([
    ["//evil.com"],
    ["/\\evil.com"],
    ["https://evil.com/x"],
    ["javascript:alert(1)"],
    ["evil.com"],
    ["/ok\u0000bad"],
    [""],
    [undefined],
    [42],
  ])("rejects %s", (input) => {
    expect(safeNextPath(input)).toBe("/");
  });

  it("uses the fallback when given one", () => {
    expect(safeNextPath("//evil.com", "/account")).toBe("/account");
  });

  it("builds an encoded login link", () => {
    expect(loginHref("/saved?x=1")).toBe("/login?next=%2Fsaved%3Fx%3D1");
  });
});
