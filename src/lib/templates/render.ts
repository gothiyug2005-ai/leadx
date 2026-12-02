/**
 * Templates use {field} or {field|fallback}. Fields are the contact's columns
 * (first_name, last_name, company, role, note, email) plus any extra
 * spreadsheet column, matched case- and space-insensitively.
 */

export interface TemplateContact {
  email: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  role: string | null;
  note: string | null;
  custom_fields: Record<string, unknown> | null;
}

export interface RenderResult {
  text: string;
  /** Placeholders that had no value and no fallback. */
  missing: string[];
}

/** The built-in fields, shown as insertable chips in the editor. */
export const MERGE_FIELDS = [
  "first_name",
  "last_name",
  "company",
  "role",
  "note",
] as const;

const PLACEHOLDER = /\{([^{}|\n]{1,60})(?:\|([^{}\n]{0,120}))?\}/g;

/** "First Name", "first-name" and "FIRST_NAME" all become "first_name". */
export function normalizeKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function valuesFor(contact: TemplateContact): Map<string, string> {
  const values = new Map<string, string>();
  for (const [key, value] of Object.entries(contact.custom_fields ?? {})) {
    if (value !== null && value !== undefined)
      values.set(normalizeKey(key), String(value));
  }
  const builtIn: Record<string, string | null> = {
    email: contact.email,
    first_name: contact.first_name,
    last_name: contact.last_name,
    company: contact.company,
    role: contact.role,
    note: contact.note,
  };
  for (const [key, value] of Object.entries(builtIn)) {
    if (value !== null) values.set(key, value);
  }
  return values;
}

export function renderTemplate(
  template: string,
  contact: TemplateContact,
): RenderResult {
  const values = valuesFor(contact);
  const missing: string[] = [];
  const text = template.replace(
    PLACEHOLDER,
    (_, rawKey: string, fallback: string | undefined) => {
      const key = normalizeKey(rawKey);
      const value = values.get(key)?.trim();
      if (value) return value;
      if (fallback !== undefined && fallback.trim()) return fallback.trim();
      if (!missing.includes(key)) missing.push(key);
      return "";
    },
  );
  return { text, missing };
}

export function placeholdersIn(template: string): string[] {
  const keys: string[] = [];
  for (const match of template.matchAll(PLACEHOLDER)) {
    const key = normalizeKey(match[1] ?? "");
    if (key && !keys.includes(key)) keys.push(key);
  }
  return keys;
}
