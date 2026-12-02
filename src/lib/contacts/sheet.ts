import Papa from "papaparse";

import { normalizeKey } from "@/lib/templates/render";

/** Most people a single upload can add. Keeps imports fast and sending humane. */
export const MAX_CONTACTS = 1000;

export type ColumnKey =
  | "email"
  | "first_name"
  | "last_name"
  | "full_name"
  | "company"
  | "role"
  | "note";

export type ColumnMap = Partial<Record<ColumnKey, number>>;

export interface ContactDraft {
  /** Spreadsheet row number, counting the header as row 1. */
  row: number;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  role: string | null;
  note: string | null;
  custom_fields: Record<string, string>;
}

export type SkipReason =
  "missing_email" | "invalid_email" | "duplicate" | "suppressed" | "over_limit";

export interface Skipped {
  row: number;
  reason: SkipReason;
}

export const SKIP_REASON_LABELS: Record<SkipReason, string> = {
  missing_email: "No email address",
  invalid_email: "Email address looks wrong",
  duplicate: "Already in this campaign",
  suppressed: "Asked never to be emailed",
  over_limit: `Over the ${MAX_CONTACTS}-person limit`,
};

const SYNONYMS: Record<ColumnKey, string[]> = {
  email: [
    "email",
    "e_mail",
    "email_address",
    "e_mail_address",
    "mail",
    "work_email",
  ],
  first_name: ["first_name", "firstname", "first", "given_name", "forename"],
  last_name: ["last_name", "lastname", "last", "surname", "family_name"],
  full_name: [
    "name",
    "full_name",
    "fullname",
    "contact",
    "contact_name",
    "person",
  ],
  company: [
    "company",
    "company_name",
    "organisation",
    "organization",
    "org",
    "business",
    "employer",
    "firm",
    "fund",
  ],
  role: ["role", "title", "job_title", "position", "designation"],
  note: [
    "note",
    "notes",
    "comment",
    "comments",
    "personal_note",
    "context",
    "hook",
  ],
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Parse CSV text (any common delimiter) into trimmed rows, dropping empty ones. */
export function parseCsvText(text: string): string[][] {
  const parsed = Papa.parse<string[]>(text.replace(/^﻿/, ""), {
    skipEmptyLines: "greedy",
  });
  return cleanTable(parsed.data);
}

/** Trim cells and drop rows that have no content at all. */
export function cleanTable(rows: unknown[][]): string[][] {
  return rows
    .map((row) =>
      row.map((cell) =>
        cell === null || cell === undefined ? "" : String(cell).trim(),
      ),
    )
    .filter((row) => row.some((cell) => cell !== ""));
}

/** Work out which column holds which field from the header row. */
export function mapColumns(headers: string[]): ColumnMap {
  const map: ColumnMap = {};
  headers.forEach((header, index) => {
    const key = normalizeKey(header);
    for (const field of Object.keys(SYNONYMS) as ColumnKey[]) {
      if (map[field] === undefined && SYNONYMS[field].includes(key)) {
        map[field] = index;
        return;
      }
    }
  });
  if (map.first_name !== undefined) delete map.full_name;
  return map;
}

function cell(row: string[], index: number | undefined): string | null {
  if (index === undefined) return null;
  const value = row[index]?.trim();
  return value ? value : null;
}

/** Turn a table (header row first) into contact drafts. */
export function buildContacts(
  table: string[][],
  map: ColumnMap,
): ContactDraft[] {
  const [headers = [], ...rows] = table;
  const used = new Set(Object.values(map));
  return rows.map((row, index) => {
    let first = cell(row, map.first_name);
    let last = cell(row, map.last_name);
    const full = cell(row, map.full_name);
    if (!first && full) {
      const [head, ...rest] = full.split(/\s+/);
      first = head ?? null;
      last = last ?? (rest.join(" ") || null);
    }
    const custom: Record<string, string> = {};
    headers.forEach((header, column) => {
      const key = normalizeKey(header);
      const value = row[column]?.trim();
      if (!used.has(column) && key && value) custom[key] = value;
    });
    return {
      row: index + 2,
      email: (cell(row, map.email) ?? "").toLowerCase(),
      first_name: first,
      last_name: last,
      company: cell(row, map.company),
      role: cell(row, map.role),
      note: cell(row, map.note),
      custom_fields: custom,
    };
  });
}

/** Keep the contacts that can be emailed; explain every one that is skipped. */
export function validateContacts(
  drafts: ContactDraft[],
  known: { existingEmails: Set<string>; suppressed: Set<string> },
): { ready: ContactDraft[]; skipped: Skipped[] } {
  const ready: ContactDraft[] = [];
  const skipped: Skipped[] = [];
  const seen = new Set(known.existingEmails);
  for (const draft of drafts) {
    const email = draft.email.trim().toLowerCase();
    if (!email) skipped.push({ row: draft.row, reason: "missing_email" });
    else if (!EMAIL.test(email))
      skipped.push({ row: draft.row, reason: "invalid_email" });
    else if (known.suppressed.has(email))
      skipped.push({ row: draft.row, reason: "suppressed" });
    else if (seen.has(email))
      skipped.push({ row: draft.row, reason: "duplicate" });
    else if (ready.length >= MAX_CONTACTS)
      skipped.push({ row: draft.row, reason: "over_limit" });
    else {
      seen.add(email);
      ready.push({ ...draft, email });
    }
  }
  return { ready, skipped };
}
