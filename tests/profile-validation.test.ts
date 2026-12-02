import { describe, expect, it } from "vitest";

import {
  sendingLimitSchema,
  setupSchema,
  splitList,
} from "@/lib/validation/profile";

const valid = {
  goal: "clients",
  full_name: " Asha Verma ",
  about: "I run a small design studio in Pune.",
  offer: "We redesign checkout pages so more visitors buy.",
  proof_points: [
    "Cut drop-off 18% for Acme Pay",
    "",
    "Cut drop-off 18% for Acme Pay",
  ],
  link: "https://asha.studio",
  tone: "warm",
  timezone: "Asia/Kolkata",
};

describe("setupSchema", () => {
  it("trims, drops empty and duplicate achievements", () => {
    const parsed = setupSchema.parse(valid);
    expect(parsed.full_name).toBe("Asha Verma");
    expect(parsed.proof_points).toEqual(["Cut drop-off 18% for Acme Pay"]);
  });

  it("needs a name, a goal and something about you", () => {
    expect(setupSchema.safeParse({ ...valid, full_name: " " }).success).toBe(
      false,
    );
    expect(setupSchema.safeParse({ ...valid, goal: "spam" }).success).toBe(
      false,
    );
    expect(setupSchema.safeParse({ ...valid, about: "" }).success).toBe(false);
  });

  it("allows at most five achievements and only web links", () => {
    expect(
      setupSchema.safeParse({
        ...valid,
        proof_points: ["a", "b", "c", "d", "e", "f"],
      }).success,
    ).toBe(false);
    expect(
      setupSchema.safeParse({ ...valid, link: "javascript:alert(1)" }).success,
    ).toBe(false);
    expect(setupSchema.parse({ ...valid, link: "" }).link).toBeNull();
  });
});

describe("sending limit", () => {
  it("stays between 1 and 40", () => {
    expect(sendingLimitSchema.safeParse(41).success).toBe(false);
    expect(sendingLimitSchema.parse("20")).toBe(20);
  });
});

describe("splitList", () => {
  it("splits on commas and new lines", () => {
    expect(splitList("a, b\nc,, ")).toEqual(["a", "b", "c"]);
  });
});
