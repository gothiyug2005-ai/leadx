"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { type MasterContact } from "@/lib/contacts/master";
import { validateContacts, type ContactDraft } from "@/lib/contacts/sheet";
import { getMasterContacts } from "@/lib/data/campaigns";
import { createClient } from "@/lib/supabase/server";
import { contactInputSchema, importSchema } from "@/lib/validation/campaign";
import { uuidSchema } from "@/lib/validation/common";

import { fail, failFrom, ok, type ActionResult } from "./result";

type Supabase = Awaited<ReturnType<typeof createClient>>;

async function knownEmails(supabase: Supabase, campaignId: string) {
  const [{ data: existing }, { data: suppressed }] = await Promise.all([
    supabase.from("contacts").select("email").eq("campaign_id", campaignId),
    supabase.from("suppressions").select("email"),
  ]);
  return {
    existingEmails: new Set((existing ?? []).map((row) => row.email)),
    suppressed: new Set((suppressed ?? []).map((row) => row.email)),
  };
}

export interface ImportSummary {
  imported: number;
  skipped: { row: number; reason: string }[];
}

/**
 * Save the people from a spreadsheet the browser has already read. The
 * server checks everything again: valid address, not a duplicate, not on the
 * never-email list. The user confirmed they have a reason to contact them.
 */
export async function importContacts(
  campaignId: unknown,
  payload: unknown,
): Promise<ActionResult<ImportSummary>> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const parsed = importSchema.parse(payload);
    const supabase = await createClient();

    const drafts: ContactDraft[] = parsed.rows.map((row) => ({
      ...row,
      email: row.email,
    }));
    const { ready, skipped } = validateContacts(
      drafts,
      await knownEmails(supabase, id),
    );

    if (ready.length) {
      const { error } = await supabase.from("contacts").insert(
        ready.map((contact) => ({
          campaign_id: id,
          email: contact.email,
          first_name: contact.first_name,
          last_name: contact.last_name,
          company: contact.company,
          role: contact.role,
          note: contact.note,
          custom_fields: contact.custom_fields,
          source: "upload",
        })),
      );
      if (error) return fail("Could not save these people. Please try again.");
    }

    const allSkipped = [...parsed.skipped, ...skipped].sort(
      (a, b) => a.row - b.row,
    );
    await supabase.from("imports").insert({
      campaign_id: id,
      file_name: parsed.fileName || null,
      total_rows: parsed.rows.length + parsed.skipped.length,
      imported: ready.length,
      skipped: allSkipped,
    });
    refresh();
    return ok({ imported: ready.length, skipped: allSkipped });
  } catch (error) {
    return failFrom(error);
  }
}

/** Add one person by hand. */
export async function addContact(
  campaignId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const contact = contactInputSchema.parse(values);
    const supabase = await createClient();
    // Check just this one address (not the whole list), both at once.
    const [{ data: suppressed }, { data: existing }] = await Promise.all([
      supabase
        .from("suppressions")
        .select("email")
        .eq("email", contact.email)
        .limit(1),
      supabase
        .from("contacts")
        .select("id")
        .eq("campaign_id", id)
        .eq("email", contact.email)
        .limit(1),
    ]);
    if (suppressed?.length)
      return fail("This address asked never to be emailed.");
    if (existing?.length)
      return fail("This person is already in the campaign.");
    const { error } = await supabase
      .from("contacts")
      .insert({ campaign_id: id, ...contact, source: "manual" });
    if (error) return fail("Could not add this person.");
    // No page reload here: the dialog closes at once and refreshes the list itself.
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Remove someone from a campaign, with their drafts. Sent emails stay in Gmail. */
export async function removeContact(contactId: unknown): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from("contacts")
      .delete()
      .eq("id", uuidSchema.parse(contactId));
    if (error) return fail("Could not remove this person.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Never email this person again, from any campaign. */
export async function doNotContact(contactId: unknown): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(contactId);
    const supabase = await createClient();
    const { data: contact } = await supabase
      .from("contacts")
      .update({ do_not_contact: true, status: "unsubscribed" })
      .eq("id", id)
      .select("email")
      .single();
    if (!contact) return fail("That person no longer exists.");
    await supabase
      .from("suppressions")
      .upsert(
        { email: contact.email, reason: "manual" },
        { onConflict: "user_id,email", ignoreDuplicates: true },
      );
    await supabase
      .from("messages")
      .update({ status: "cancelled" })
      .eq("contact_id", id)
      .in("status", ["draft", "scheduled"]);
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

const SAMPLE_CONTACTS = [
  [
    "Priya",
    "Shah",
    "Acme Foods",
    "Marketing Head",
    "Launched a millet snack range this month",
  ],
  [
    "Rahul",
    "Kapoor",
    "Zenith Wear",
    "Founder",
    "Just opened a second store in Pune",
  ],
  ["Ananya", "Nair", "Bloom Co", "Growth Lead", "Runs their Instagram drops"],
  ["Vikram", "Mehta", "Urban Tiffin", "CEO", "Crossed 1 lakh orders"],
  ["Sara", "Iqbal", "Kettle & Co", "Head of Partnerships", null],
] as const;

/** Five made-up people for trying LeadX without Gmail. Only simulated sends reach them. */
export async function addSampleContacts(
  campaignId: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const supabase = await createClient();
    const { error } = await supabase.from("contacts").upsert(
      SAMPLE_CONTACTS.map(([first, last, company, role, note]) => ({
        campaign_id: id,
        email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
        first_name: first,
        last_name: last,
        company,
        role,
        note,
        source: "sample",
        is_sample: true,
      })),
      { onConflict: "campaign_id,email", ignoreDuplicates: true },
    );
    if (error) return fail("Could not add the sample people.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

const contactIdsSchema = z.array(uuidSchema).min(1).max(1000);

/** Remove several people from a campaign at once. */
export async function removeContacts(
  contactIds: unknown,
): Promise<ActionResult<{ removed: number }>> {
  try {
    await requireUser();
    const ids = contactIdsSchema.parse(contactIds);
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("contacts")
      .delete()
      .in("id", ids)
      .select("id");
    if (error) return fail("Could not remove these people.");
    refresh();
    return ok({ removed: data?.length ?? 0 });
  } catch (error) {
    return failFrom(error);
  }
}

/**
 * Add people you already have (from any campaign) to a campaign. Their
 * details are copied; anyone already there, opted out or bounced is skipped.
 */
export async function addExistingContacts(
  campaignId: unknown,
  contactIds: unknown,
): Promise<ActionResult<{ added: number; skipped: number }>> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const ids = contactIdsSchema.parse(contactIds);
    const supabase = await createClient();
    const [{ data: campaign }, { data: sources }, known] = await Promise.all([
      supabase.from("campaigns").select("id").eq("id", id).maybeSingle(),
      supabase
        .from("contacts")
        .select(
          "email, first_name, last_name, company, role, note, custom_fields, status, do_not_contact, is_sample",
        )
        .in("id", ids),
      knownEmails(supabase, id),
    ]);
    if (!campaign) return fail("That campaign no longer exists.");
    const seen = new Set(known.existingEmails);
    const rows = [];
    for (const source of sources ?? []) {
      if (
        seen.has(source.email) ||
        known.suppressed.has(source.email) ||
        source.do_not_contact ||
        source.is_sample ||
        ["unsubscribed", "bounced"].includes(source.status)
      )
        continue;
      seen.add(source.email);
      rows.push({
        campaign_id: id,
        email: source.email,
        first_name: source.first_name,
        last_name: source.last_name,
        company: source.company,
        role: source.role,
        note: source.note,
        custom_fields: source.custom_fields,
        source: "manual" as const,
      });
    }
    if (rows.length) {
      const { error } = await supabase.from("contacts").insert(rows);
      if (error) return fail("Could not add these people.");
    }
    refresh();
    return ok({ added: rows.length, skipped: ids.length - rows.length });
  } catch (error) {
    return failFrom(error);
  }
}

/**
 * People from your other campaigns who aren't in this one yet. Loaded only
 * when "Add from your contacts" is opened, so the People step stays quick.
 */
export async function listContactsToAdd(
  campaignId: unknown,
): Promise<ActionResult<MasterContact[]>> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const supabase = await createClient();
    const [everyone, { data: here }] = await Promise.all([
      getMasterContacts(),
      supabase.from("contacts").select("email").eq("campaign_id", id),
    ]);
    const already = new Set((here ?? []).map((row) => row.email));
    return ok(
      everyone.filter(
        (person) => !person.blocked && !already.has(person.email),
      ),
    );
  } catch (error) {
    return failFrom(error);
  }
}
