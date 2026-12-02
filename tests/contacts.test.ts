import { describe, expect, it } from "vitest";

import {
  MAX_CONTACTS,
  buildContacts,
  mapColumns,
  parseCsvText,
  validateContacts,
} from "@/lib/contacts/sheet";

describe("parseCsvText", () => {
  it("handles a byte-order mark, semicolons and blank rows", () => {
    const table = parseCsvText(
      "﻿First Name;Email ;Company\nPriya;PRIYA@acme.in ;Acme\n\n;;\nRahul;rahul@zenith.io;Zenith\n",
    );
    expect(table).toEqual([
      ["First Name", "Email", "Company"],
      ["Priya", "PRIYA@acme.in", "Acme"],
      ["Rahul", "rahul@zenith.io", "Zenith"],
    ]);
  });

  it("keeps quoted commas inside a cell", () => {
    expect(parseCsvText('name,email\n"Shah, Priya",p@a.in')[1]).toEqual([
      "Shah, Priya",
      "p@a.in",
    ]);
  });
});

describe("mapColumns", () => {
  it("recognises common header names in any case", () => {
    expect(
      mapColumns([
        "E-mail Address",
        "First name",
        "Surname",
        "Organisation",
        "Job Title",
        "Notes",
        "City",
      ]),
    ).toEqual({
      email: 0,
      first_name: 1,
      last_name: 2,
      company: 3,
      role: 4,
      note: 5,
    });
  });

  it("uses a full-name column when there is no first name", () => {
    expect(mapColumns(["Name", "Email"])).toEqual({ email: 1, full_name: 0 });
  });
});

describe("buildContacts", () => {
  it("splits full names, lower-cases emails and keeps extra columns", () => {
    const table = [
      ["Name", "Email", "City"],
      ["Priya Shah", " PRIYA@Acme.in ", "Pune"],
    ];
    const [contact] = buildContacts(table, mapColumns(table[0]!));
    expect(contact).toMatchObject({
      row: 2,
      email: "priya@acme.in",
      first_name: "Priya",
      last_name: "Shah",
      custom_fields: { city: "Pune" },
    });
  });
});

describe("validateContacts", () => {
  const base = {
    first_name: null,
    last_name: null,
    company: null,
    role: null,
    note: null,
    custom_fields: {},
  };

  it("skips each problem with a reason and keeps the rest", () => {
    const result = validateContacts(
      [
        { ...base, row: 2, email: "ok@a.in" },
        { ...base, row: 3, email: "" },
        { ...base, row: 4, email: "not-an-email" },
        { ...base, row: 5, email: "ok@a.in" },
        { ...base, row: 6, email: "stop@a.in" },
        { ...base, row: 7, email: "already@a.in" },
      ],
      {
        existingEmails: new Set(["already@a.in"]),
        suppressed: new Set(["stop@a.in"]),
      },
    );
    expect(result.ready.map((contact) => contact.email)).toEqual(["ok@a.in"]);
    expect(result.skipped).toEqual([
      { row: 3, reason: "missing_email" },
      { row: 4, reason: "invalid_email" },
      { row: 5, reason: "duplicate" },
      { row: 6, reason: "suppressed" },
      { row: 7, reason: "duplicate" },
    ]);
  });

  it("stops at the list limit", () => {
    const many = Array.from({ length: MAX_CONTACTS + 5 }, (_, index) => ({
      ...base,
      row: index + 2,
      email: `p${index}@a.in`,
    }));
    const result = validateContacts(many, {
      existingEmails: new Set(),
      suppressed: new Set(),
    });
    expect(result.ready).toHaveLength(MAX_CONTACTS);
    expect(
      result.skipped.filter((s) => s.reason === "over_limit"),
    ).toHaveLength(5);
  });
});
