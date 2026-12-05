import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EmailEditor } from "@/components/campaigns/email-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { isAiSampleMode } from "@/lib/ai/client";
import { getProfile, requireUser } from "@/lib/auth";
import { GOAL_PRESETS, isGoal } from "@/lib/campaigns/goals";
import { getCampaign, getContacts } from "@/lib/data/campaigns";
import { textToEmailHtml } from "@/lib/email/html";
import { createClient } from "@/lib/supabase/server";
import type { WriteMode } from "@/lib/validation/campaign";

export const metadata: Metadata = { title: "Write" };

export default function WritePage({
  params,
}: PageProps<"/campaigns/[id]/write">) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] rounded-3xl" />}>
      <Write params={params} />
    </Suspense>
  );
}

async function Write({
  params,
}: Pick<PageProps<"/campaigns/[id]/write">, "params">) {
  const { id } = await params;
  await requireUser();
  const supabase = await createClient();
  const [
    campaign,
    contacts,
    profile,
    { data: savedEmails },
    { data: pastCampaigns },
    { data: attachments },
  ] = await Promise.all([
    getCampaign(id),
    getContacts(id),
    getProfile(),
    supabase
      .from("email_templates")
      .select("id, name, subject")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("campaigns")
      .select("id, name")
      .neq("id", id)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase
      .from("campaign_attachments")
      .select("id, file_name, mime_type, size_bytes")
      .eq("campaign_id", id)
      .order("created_at"),
  ]);
  if (!campaign) notFound();

  const sendable = contacts.filter(
    (contact) =>
      !contact.do_not_contact &&
      !["unsubscribed", "bounced"].includes(contact.status),
  );
  const customColumns = [
    ...new Set(
      sendable.flatMap((contact) =>
        Object.keys((contact.custom_fields as Record<string, unknown>) ?? {}),
      ),
    ),
  ].slice(0, 12);
  const sourceText = [
    profile?.full_name,
    profile?.about,
    profile?.offer,
    ...(profile?.proof_points ?? []),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <EmailEditor
      // A fresh editor whenever the saved email changes (e.g. "Start from…").
      key={campaign.updated_at}
      savedEmails={savedEmails ?? []}
      pastCampaigns={pastCampaigns ?? []}
      attachments={attachments ?? []}
      campaign={{
        id: campaign.id,
        name: campaign.name,
        goalLabel: isGoal(campaign.goal)
          ? GOAL_PRESETS[campaign.goal].label
          : "Your goal",
        write_mode: campaign.write_mode as WriteMode,
        subject_template: campaign.subject_template ?? "",
        body_template: campaign.body_template ?? "",
        body_html_template:
          campaign.body_html_template ??
          textToEmailHtml(campaign.body_template ?? ""),
        follow_ups_enabled: campaign.follow_ups_enabled,
        follow_up_1_template: campaign.follow_up_1_template ?? "",
        follow_up_2_template: campaign.follow_up_2_template ?? "",
      }}
      previewContacts={sendable.slice(0, 3).map((contact) => ({
        id: contact.id,
        email: contact.email,
        first_name: contact.first_name,
        last_name: contact.last_name,
        company: contact.company,
        role: contact.role,
        note: contact.note,
        custom_fields: contact.custom_fields as Record<string, unknown>,
      }))}
      customColumns={customColumns}
      aiConnected={!isAiSampleMode()}
      unsentDrafts={campaign.stats.drafts}
      sourceText={sourceText}
    />
  );
}
