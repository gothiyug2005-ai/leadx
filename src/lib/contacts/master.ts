/**
 * The master contact list: everyone across all campaigns, one row per email
 * address. Details come from the most recent campaign the person is in.
 */

export interface ContactSourceRow {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  company: string | null;
  role: string | null;
  status: string;
  do_not_contact: boolean;
  is_sample: boolean;
  created_at: string;
  campaign: { id: string; name: string } | null;
}

export interface MasterContact {
  email: string;
  name: string;
  firstName: string | null;
  company: string | null;
  role: string | null;
  /** Most recent status across campaigns, preferring replies and wins. */
  status: string;
  /** Opted out, bounced or marked never-email somewhere. */
  blocked: boolean;
  campaigns: { id: string; name: string }[];
  /** The newest copy of this person, used when adding them to a campaign. */
  latestContactId: string;
  lastAdded: string;
}

const STATUS_RANK: Record<string, number> = {
  won: 6,
  meeting: 5,
  replied: 4,
  not_interested: 3,
  contacted: 2,
  to_contact: 1,
};

const BLOCKED = new Set(["unsubscribed", "bounced"]);

export function aggregateContacts(rows: ContactSourceRow[]): MasterContact[] {
  const sorted = rows
    .filter((row) => !row.is_sample)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  const people = new Map<string, MasterContact>();
  for (const row of sorted) {
    const email = row.email.toLowerCase();
    let person = people.get(email);
    if (!person) {
      person = {
        email,
        name:
          [row.first_name, row.last_name].filter(Boolean).join(" ") || email,
        firstName: row.first_name,
        company: row.company,
        role: row.role,
        status: row.status,
        blocked: false,
        campaigns: [],
        latestContactId: row.id,
        lastAdded: row.created_at,
      };
      people.set(email, person);
    } else {
      person.company ??= row.company;
      person.role ??= row.role;
      person.firstName ??= row.first_name;
      if ((STATUS_RANK[row.status] ?? 0) > (STATUS_RANK[person.status] ?? 0))
        person.status = row.status;
    }
    if (row.do_not_contact || BLOCKED.has(row.status)) {
      person.blocked = true;
      person.status = BLOCKED.has(row.status) ? row.status : person.status;
    }
    if (
      row.campaign &&
      !person.campaigns.some((c) => c.id === row.campaign!.id)
    )
      person.campaigns.push(row.campaign);
  }
  return [...people.values()];
}

export function filterContacts(
  people: MasterContact[],
  query: string,
): MasterContact[] {
  const q = query.trim().toLowerCase();
  if (!q) return people;
  return people.filter((person) =>
    [
      person.name,
      person.email,
      person.company,
      person.role,
      ...person.campaigns.map((c) => c.name),
    ]
      .filter(Boolean)
      .some((value) => value!.toLowerCase().includes(q)),
  );
}
