import { describe, expect, it } from "vitest";

import { isSecretKey } from "@/lib/supabase/config";

function legacyKey(role: string) {
  const part = (value: object) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "HS256" })}.${part({ role, iss: "supabase" })}.sig`;
}

describe("isSecretKey", () => {
  it("spots keys that bypass Row Level Security", () => {
    expect(isSecretKey("sb_secret_abc123")).toBe(true);
    expect(isSecretKey(legacyKey("service_role"))).toBe(true);
  });

  it("accepts the keys meant for browsers", () => {
    expect(isSecretKey("sb_publishable_abc123")).toBe(false);
    expect(isSecretKey(legacyKey("anon"))).toBe(false);
    expect(isSecretKey("not-a-key")).toBe(false);
  });
});
