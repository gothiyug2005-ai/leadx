import { describe, expect, it } from "vitest";

import { hasBackgroundJobs, parseEnv } from "@/lib/env";
import { matchesSearch } from "@/lib/search";

describe("matchesSearch", () => {
  it("finds a person by name, email or company, ignoring case", () => {
    expect(
      matchesSearch("acme", "Priya Shah", "priya@x.io", "Acme Foods"),
    ).toBe(true);
    expect(matchesSearch("PRIYA", "Priya Shah", null, null)).toBe(true);
    expect(matchesSearch("priya acme", "Priya Shah", "p@x.io", "Acme")).toBe(
      true,
    );
    expect(matchesSearch("zenith", "Priya Shah", "p@x.io", "Acme")).toBe(false);
    expect(matchesSearch("  ", "anything")).toBe(true);
  });
});

describe("hasBackgroundJobs", () => {
  it("is on only when Inngest or a cron secret is set", () => {
    expect(hasBackgroundJobs(parseEnv({}))).toBe(false);
    expect(hasBackgroundJobs(parseEnv({ CRON_SECRET: "x" }))).toBe(true);
    expect(
      hasBackgroundJobs(parseEnv({ INNGEST_SIGNING_KEY: "signkey-1" })),
    ).toBe(true);
  });
});
