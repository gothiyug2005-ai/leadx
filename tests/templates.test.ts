import { describe, expect, it } from "vitest";

import { GOAL_PRESETS, fillSender } from "@/lib/campaigns/goals";
import { placeholdersIn, renderTemplate } from "@/lib/templates/render";

const priya = {
  email: "priya@acme.in",
  first_name: "Priya",
  last_name: "Shah",
  company: "Acme Foods",
  role: "Marketing Head",
  note: null,
  custom_fields: { city: "Pune" },
};

describe("renderTemplate", () => {
  it("fills contact fields and custom columns", () => {
    const result = renderTemplate(
      "Hi {first_name}, how is {company} in {city}?",
      priya,
    );
    expect(result.text).toBe("Hi Priya, how is Acme Foods in Pune?");
    expect(result.missing).toEqual([]);
  });

  it("uses the fallback when a value is blank", () => {
    const result = renderTemplate("Hi {first_name|there}, {note|hello}", {
      ...priya,
      first_name: "  ",
    });
    expect(result.text).toBe("Hi there, hello");
    expect(result.missing).toEqual([]);
  });

  it("never leaves a raw placeholder and reports what was missing", () => {
    const result = renderTemplate("Hi {first_name}, about {note} and {team}", {
      ...priya,
      first_name: null,
    });
    expect(result.text).not.toMatch(/[{}]/);
    expect(result.missing).toEqual(["first_name", "note", "team"]);
  });

  it("matches column names regardless of case and spacing", () => {
    expect(renderTemplate("{First Name} / {CITY}", priya).text).toBe(
      "Priya / Pune",
    );
  });

  it("lists placeholders in order without duplicates", () => {
    expect(placeholdersIn("{first_name} {company|you} {first_name}")).toEqual([
      "first_name",
      "company",
    ]);
  });
});

describe("goal presets", () => {
  it("fill the sender details and leave no sender markers behind", () => {
    const body = fillSender(
      GOAL_PRESETS.clients.body,
      { name: "Asha", about: null, offer: "We build fast checkout pages" },
      "a 15-minute call.",
    );
    expect(body).toContain("We build fast checkout pages.");
    expect(body).toContain("Would you be open to a 15-minute call?");
    expect(body).toContain("Asha");
    expect(body).not.toContain("[[");
    expect(body).not.toMatch(/\n{3,}/);
  });
});
