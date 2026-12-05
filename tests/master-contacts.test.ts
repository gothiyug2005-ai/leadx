import { describe, expect, it } from "vitest";

import { aggregateContacts, filterContacts } from "@/lib/contacts/master";

const row = (
  over: Partial<Parameters<typeof aggregateContacts>[0][number]>,
) => ({
  id: "c1",
  email: "priya@acme.in",
  first_name: "Priya",
  last_name: null,
  company: "Acme",
  role: null,
  status: "to_contact",
  do_not_contact: false,
  is_sample: false,
  created_at: "2026-12-01T00:00:00Z",
  campaign: { id: "k1", name: "Clients Q1" },
  ...over,
});

describe("aggregateContacts", () => {
  it("merges the same person across campaigns, newest details first", () => {
    const people = aggregateContacts([
      row({}),
      row({
        id: "c2",
        email: "priya@acme.in",
        company: "Acme Foods",
        role: "CTO",
        status: "replied",
        created_at: "2026-12-04T00:00:00Z",
        campaign: { id: "k2", name: "Partners" },
      }),
      row({
        id: "c3",
        email: "raj@x.io",
        first_name: "Raj",
        campaign: { id: "k2", name: "Partners" },
      }),
    ]);
    expect(people).toHaveLength(2);
    const priya = people.find((person) => person.email === "priya@acme.in")!;
    expect(priya.company).toBe("Acme Foods");
    expect(priya.role).toBe("CTO");
    expect(priya.latestContactId).toBe("c2");
    expect(priya.campaigns.map((c) => c.name)).toEqual([
      "Partners",
      "Clients Q1",
    ]);
    expect(priya.status).toBe("replied");
    expect(priya.blocked).toBe(false);
  });

  it("marks people who opted out anywhere as blocked", () => {
    const [person] = aggregateContacts([
      row({}),
      row({
        id: "c2",
        status: "unsubscribed",
        campaign: { id: "k2", name: "B" },
      }),
    ]);
    expect(person!.blocked).toBe(true);
  });

  it("leaves out sample people", () => {
    expect(aggregateContacts([row({ is_sample: true })])).toEqual([]);
  });
});

describe("filterContacts", () => {
  it("searches name, email, company and campaign", () => {
    const people = aggregateContacts([
      row({}),
      row({
        id: "c3",
        email: "raj@x.io",
        first_name: "Raj",
        company: "Xeno",
        campaign: { id: "k2", name: "Partners" },
      }),
    ]);
    expect(filterContacts(people, "xeno").map((p) => p.email)).toEqual([
      "raj@x.io",
    ]);
    expect(filterContacts(people, "clients").map((p) => p.email)).toEqual([
      "priya@acme.in",
    ]);
    expect(filterContacts(people, "  ")).toHaveLength(2);
  });
});
