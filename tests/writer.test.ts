import { describe, expect, it } from "vitest";

import { campaignEmailPrompt } from "@/lib/ai/prompts";
import { checkMessage } from "@/lib/writer/quality";
import { RULES, rulesText, wordCount } from "@/lib/writer/rules";

const source =
  "Asha Verma\nWe redesign checkout pages.\nCut drop-off 18% for Acme Pay";

const goodEmail = {
  type: "initial" as const,
  subject: "Quick idea for Acme",
  body: "Hi Priya,\n\nWe redesign checkout pages so more visitors finish buying; we cut drop-off 18% for Acme Pay.\n\nWould you be open to a 15-minute call next week?\n\nIf this isn't a good time, no worries at all.\n\nBest,\nAsha",
  sourceText: source,
};

describe("quality checker", () => {
  it("passes a short, specific email with one ask and an opt-out", () => {
    const report = checkMessage(goodEmail);
    expect(report.issues).toEqual([]);
    expect(report.score).toBe(100);
  });

  it("blocks blanks that had no value, and leftover placeholders", () => {
    const missing = checkMessage({ ...goodEmail, missing: ["first_name"] });
    expect(missing.issues.map((issue) => issue.code)).toContain(
      "missing_value",
    );
    expect(
      missing.issues.find((i) => i.code === "missing_value")?.severity,
    ).toBe("error");
    const leftover = checkMessage({
      ...goodEmail,
      body: goodEmail.body.replace("Priya", "{first_name}"),
    });
    expect(leftover.issues.map((issue) => issue.code)).toContain("placeholder");
  });

  it("flags numbers that are not in the user's own details", () => {
    const report = checkMessage({
      ...goodEmail,
      body: goodEmail.body.replace("18%", "45%"),
    });
    expect(
      report.issues.some((issue) => issue.code === "unverified_claim"),
    ).toBe(true);
  });

  it("warns about long emails, missing asks and missing opt-outs", () => {
    const long = checkMessage({
      ...goodEmail,
      body: `${"word ".repeat(130)}\nWould you be open to a call? No worries if not.`,
    });
    expect(long.issues.map((issue) => issue.code)).toContain("too_long");
    const flat = checkMessage({
      ...goodEmail,
      body: "Hi Priya,\n\nWe redesign checkout pages.\n\nBest,\nAsha",
    });
    const codes = flat.issues.map((issue) => issue.code);
    expect(codes).toContain("no_ask");
    expect(codes).toContain("missing_opt_out");
  });

  it("does not ask follow-ups for a new ask", () => {
    const report = checkMessage({
      type: "follow_up",
      subject: "Re: Quick idea for Acme",
      body: "Hi Priya,\n\nJust floating this back up. If now isn't a good time, no worries at all.\n\nAsha",
      sourceText: source,
    });
    expect(report.issues.map((issue) => issue.code)).not.toContain("no_ask");
  });
});

describe("writing rules", () => {
  it("keep first emails under 120 words and follow-ups under 60", () => {
    expect(RULES.initial.maxWords).toBe(120);
    expect(RULES.follow_up.maxWords).toBe(60);
    expect(rulesText("initial")).toContain("7 words");
    expect(wordCount("  one two\nthree ")).toBe(3);
  });
});

describe("AI email without a key", () => {
  it("falls back to the user's template filled for this person", () => {
    const draft = campaignEmailPrompt.mock({
      goal: "clients",
      ask: "a 15-minute call",
      tone: "warm",
      sender: {
        name: "Asha",
        about: null,
        offer: null,
        proofPoints: [],
        link: null,
      },
      contact: {
        email: "priya@acme.in",
        first_name: "Priya",
        last_name: null,
        company: "Acme",
        role: null,
        note: null,
        custom_fields: {},
      },
      guide: { subject: "Idea for {company}", body: "Hi {first_name}, hello." },
    });
    expect(draft).toEqual({
      subject: "Idea for Acme",
      body: "Hi Priya, hello.",
    });
    expect(campaignEmailPrompt.outputSchema.safeParse(draft).success).toBe(
      true,
    );
  });
});
