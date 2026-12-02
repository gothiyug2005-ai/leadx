import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { EmailEditor } from "@/components/campaigns/email-editor";
import { Skeleton } from "@/components/ui/skeleton";
import { isAiSampleMode } from "@/lib/ai/client";
import { getProfile, requireUser } from "@/lib/auth";
import { getCampaign, getContacts } from "@/lib/data/campaigns";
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
  const [campaign, contacts, profile] = await Promise.all([
    getCampaign(id),
    getContacts(id),
    getProfile(),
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
      campaign={{
        id: campaign.id,
        write_mode: campaign.write_mode as WriteMode,
        subject_template: campaign.subject_template ?? "",
        body_template: campaign.body_template ?? "",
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
