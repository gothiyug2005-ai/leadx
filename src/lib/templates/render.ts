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

const PLACEHOLDER = /\{([^{}|\n<>]{1,60})(?:\|([^{}\n<>]{0,120}))?\}/g;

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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Fill blanks in a formatted (HTML) email. Values from the spreadsheet are
 * escaped, so a name like "<b>" can never change the email's formatting.
 */
export function renderHtmlTemplate(
  html: string,
  contact: TemplateContact,
): { html: string; missing: string[] } {
  const values = valuesFor(contact);
  const missing: string[] = [];
  const result = html.replace(
    PLACEHOLDER,
    (_, rawKey: string, fallback: string | undefined) => {
      const key = normalizeKey(rawKey);
      const value = values.get(key)?.trim();
      if (value) return escapeHtml(value);
      if (fallback !== undefined && fallback.trim()) return fallback.trim();
      if (!missing.includes(key)) missing.push(key);
      return "";
    },
  );
  return { html: result, missing };
}

const NAME_HINTS =
  /^(name|first|firstname|first_name|full_name|fullname|person|contact|recipient|hr_name)$/;

/**
 * For a blank LeadX does not know, suggest one it does: {Name} becomes
 * {first_name}, {Company Name} or a pasted company like {Venture Garage}
 * becomes {company}. Returns null when the blank is already fine.
 */
export function suggestBlank(raw: string, columns: string[]): string | null {
  const key = normalizeKey(raw);
  const known = new Set<string>([
    ...MERGE_FIELDS,
    "email",
    ...columns.map(normalizeKey),
  ]);
  if (known.has(key)) return null;
  if (
    NAME_HINTS.test(key) ||
    (key.endsWith("_name") && !key.includes("company"))
  )
    return key.includes("last") ? "last_name" : "first_name";
  if (/company|organi[sz]ation|firm|fund|business|startup|brand/.test(key))
    return "company";
  if (/role|title|designation|position/.test(key)) return "role";
  if (/note|hook|reason/.test(key)) return "note";
  // Something like {Venture Garage}: a specific name typed where a blank belongs.
  if (/^[A-Z]/.test(raw.trim()) && /\s/.test(raw.trim())) return "company";
  return null;
}
