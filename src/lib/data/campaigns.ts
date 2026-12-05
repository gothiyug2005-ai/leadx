import { aggregateContacts } from "@/lib/contacts/master";
import "server-only";

import { cache } from "react";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";

export type Campaign = Tables<"campaigns">;

export interface CampaignStats {
  contacts: number;
  drafts: number;
  approved: number;
  scheduled: number;
  sent: number;
  replied: number;
  meetings: number;
  replyRate: number | null;
}

type ContactLite = Pick<Tables<"contacts">, "campaign_id" | "status">;
type MessageLite = Pick<
  Tables<"messages">,
  "campaign_id" | "status" | "approved_at" | "type"
>;

const REPLIED = new Set(["replied", "meeting", "won", "not_interested"]);

/** Counts for one campaign from its contacts and first emails. */
export function computeStats(
  contacts: ContactLite[],
  messages: MessageLite[],
): CampaignStats {
  const firsts = messages.filter((message) => message.type === "initial");
  const sent = firsts.filter((message) => message.status === "sent").length;
  const replied = contacts.filter(
    (contact) =>
      REPLIED.has(contact.status) || contact.status === "unsubscribed",
  ).length;
  return {
    contacts: contacts.length,
    drafts: firsts.filter((message) => message.status === "draft").length,
    approved: firsts.filter(
      (message) => message.status === "draft" && message.approved_at,
    ).length,
    scheduled: firsts.filter((message) => message.status === "scheduled")
      .length,
    sent,
    replied,
    meetings: contacts.filter((contact) =>
      ["meeting", "won"].includes(contact.status),
    ).length,
    replyRate: sent > 0 ? Math.round((replied / sent) * 1000) / 10 : null,
  };
}

async function loadLite(campaignIds?: string[]) {
  const supabase = await createClient();
  let contacts = supabase.from("contacts").select("campaign_id, status");
  let messages = supabase
    .from("messages")
    .select("campaign_id, status, approved_at, type")
    .eq("type", "initial");
  if (campaignIds) {
    contacts = contacts.in("campaign_id", campaignIds);
    messages = messages.in("campaign_id", campaignIds);
  }
  const [c, m] = await Promise.all([contacts, messages]);
  return { contacts: c.data ?? [], messages: m.data ?? [] };
}

export const listCampaigns = cache(async () => {
  await requireUser();
  const supabase = await createClient();
  const { data } = await supabase
    .from("campaigns")
    .select("*")
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  const campaigns = data ?? [];
  const { contacts, messages } = await loadLite(
    campaigns.map((campaign) => campaign.id),
  );
  return campaigns.map((campaign) => ({
    ...campaign,
    stats: computeStats(
      contacts.filter((row) => row.campaign_id === campaign.id),
      messages.filter((row) => row.campaign_id === campaign.id),
    ),
  }));
});

export type CampaignWithStats = Awaited<
  ReturnType<typeof listCampaigns>
>[number];

export const getCampaign = cache(async (id: string) => {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  // Ask for the campaign and its counts at the same time, not one after the other.
  const [{ data }, { contacts, messages }] = await Promise.all([
    supabase.from("campaigns").select("*").eq("id", id).maybeSingle(),
    loadLite([id]),
  ]);
  if (!data) return null;
  return { ...data, stats: computeStats(contacts, messages) };
});

export const getContacts = cache(async (campaignId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("contacts")
    .select(
      "id, email, first_name, last_name, company, role, note, custom_fields, status, do_not_contact, is_sample, source",
    )
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: true })
    .limit(1000);
  return data ?? [];
});

export type ContactListItem = Awaited<ReturnType<typeof getContacts>>[number];

export const getLatestImport = cache(async (campaignId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("imports")
    .select("file_name, total_rows, imported, skipped, created_at")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data;
});

/** Every first email in the campaign, newest state, with its contact. */
export const getFirstEmails = cache(async (campaignId: string) => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("messages")
    .select(
      "id, subject, body, body_html, status, approved_at, scheduled_at, sent_at, quality, missing_fields, is_sample, error, gmail_thread_id, contact:contacts(id, email, first_name, last_name, company, role, status)",
    )
    .eq("campaign_id", campaignId)
    .eq("type", "initial")
    .neq("status", "cancelled")
    .order("created_at", { ascending: true })
    .limit(1000);
  return data ?? [];
});

export type FirstEmail = Awaited<ReturnType<typeof getFirstEmails>>[number];

/** LeadX conversation ids for the given Gmail thread ids. */
export async function getThreadIds(
  gmailThreadIds: string[],
): Promise<Map<string, string>> {
  if (!gmailThreadIds.length) return new Map();
  const supabase = await createClient();
  const { data } = await supabase
    .from("threads")
    .select("id, gmail_thread_id")
    .in("gmail_thread_id", gmailThreadIds);
  return new Map((data ?? []).map((row) => [row.gmail_thread_id, row.id]));
}

/** Everyone across all campaigns, one row per email address. */
export const getMasterContacts = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("contacts")
    .select(
      "id, email, first_name, last_name, company, role, status, do_not_contact, is_sample, created_at, campaign:campaigns(id, name)",
    )
    .order("created_at", { ascending: false })
    .limit(5000);
  return aggregateContacts(data ?? []);
});
