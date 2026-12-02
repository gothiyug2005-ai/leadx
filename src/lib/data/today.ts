import "server-only";

import { getCurrentUser, getProfile } from "@/lib/auth";
import { localDay, safeTimeZone, type LocalDay } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

const CONTACT =
  "contact:contacts(id, first_name, last_name, company, campaign_id)" as const;

export async function getTodayData() {
  const user = await getCurrentUser();
  const profile = await getProfile();
  if (!user || !profile) return null;

  const timeZone = safeTimeZone(profile.timezone);
  const now = new Date();
  const day: LocalDay = localDay(now, timeZone);
  const supabase = await createClient();

  const [campaigns, replies, goingOut, drafts] = await Promise.all([
    supabase
      .from("campaigns")
      .select("id, name, status")
      .neq("status", "archived")
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("threads")
      .select(
        `id, subject, snippet, classification, last_inbound_at, is_sample, ${CONTACT}`,
      )
      .eq("needs_attention", true)
      .order("last_inbound_at", { ascending: false, nullsFirst: false })
      .limit(10),
    supabase
      .from("messages")
      .select(`id, type, sequence_step, scheduled_at, ${CONTACT}`)
      .eq("status", "scheduled")
      .lt("scheduled_at", day.end.toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(50),
    supabase
      .from("messages")
      .select("id, campaign_id, approved_at")
      .eq("type", "initial")
      .eq("status", "draft"),
  ]);

  const draftsByCampaign = new Map<
    string,
    { total: number; approved: number }
  >();
  for (const draft of drafts.data ?? []) {
    const entry = draftsByCampaign.get(draft.campaign_id) ?? {
      total: 0,
      approved: 0,
    };
    entry.total += 1;
    if (draft.approved_at) entry.approved += 1;
    draftsByCampaign.set(draft.campaign_id, entry);
  }

  return {
    profile,
    timeZone,
    now,
    day,
    campaigns: campaigns.data ?? [],
    replies: replies.data ?? [],
    goingOut: goingOut.data ?? [],
    draftsByCampaign,
    hasError: Boolean(
      campaigns.error || replies.error || goingOut.error || drafts.error,
    ),
  };
}

export type TodayData = NonNullable<Awaited<ReturnType<typeof getTodayData>>>;
