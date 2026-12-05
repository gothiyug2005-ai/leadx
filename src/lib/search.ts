/** Case-insensitive "contains" search over a few text fields. Empty query matches all. */
export function matchesSearch(
  query: string,
  ...fields: (string | null | undefined)[]
): boolean {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = fields.filter(Boolean).join(" ").toLowerCase();
  return words.every((word) => text.includes(word));
}
