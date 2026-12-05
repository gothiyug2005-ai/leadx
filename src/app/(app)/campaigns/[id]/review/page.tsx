import type { Metadata } from "next";
import { PenLine } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import {
  ReviewList,
  type ReviewEmail,
} from "@/components/campaigns/review-list";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, requireUser } from "@/lib/auth";
import {
  getCampaign,
  getContacts,
  getFirstEmails,
  getThreadIds,
  type FirstEmail,
} from "@/lib/data/campaigns";
import { getGmailStatus } from "@/lib/data/gmail";
import { getSendAllowance } from "@/lib/data/shell";
import { hasBackgroundJobs } from "@/lib/env";
import type { QualityReport } from "@/lib/writer/quality";

export const metadata: Metadata = { title: "Review and send" };

export default function ReviewPage({
  params,
}: PageProps<"/campaigns/[id]/review">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <Review params={params} />
    </Suspense>
  );
}

function toReview(
  email: FirstEmail,
  threads: Map<string, string>,
): ReviewEmail {
  const contact = email.contact;
  return {
    id: email.id,
    threadId: email.gmail_thread_id
      ? (threads.get(email.gmail_thread_id) ?? null)
      : null,
    subject: email.subject,
    body: email.body,
    bodyHtml: email.body_html,
    status: email.status,
    approved: Boolean(email.approved_at),
    scheduledAt: email.scheduled_at,
    sentAt: email.sent_at,
    error: email.error,
    isSample: email.is_sample,
    quality: (email.quality as unknown as QualityReport | null) ?? null,
    name:
      [contact?.first_name, contact?.last_name].filter(Boolean).join(" ") ||
      contact?.email ||
      "Unknown",
    email: contact?.email ?? "",
    company: contact?.company ?? null,
  };
}

async function Review({
  params,
}: Pick<PageProps<"/campaigns/[id]/review">, "params">) {
  const { id } = await params;
  await requireUser();
  const [campaign, emails, contacts, allowance, gmail, profile] =
    await Promise.all([
      getCampaign(id),
      getFirstEmails(id),
      getContacts(id),
      getSendAllowance(),
      getGmailStatus(),
      getProfile(),
    ]);
  if (!campaign) notFound();

  const withEmail = new Set(emails.map((email) => email.contact?.id));
  const withoutEmail = contacts.filter(
    (contact) =>
      !withEmail.has(contact.id) &&
      !contact.do_not_contact &&
      !["unsubscribed", "bounced"].includes(contact.status),
  ).length;

  if (!emails.length && !withoutEmail) {
    return (
      <EmptyState
        icon={PenLine}
        title="Nothing to review yet"
        description="Add people and write your email; LeadX then prepares one for each person here."
        action={
          <Button asChild>
            <Link href={`/campaigns/${id}/write`}>Write the email</Link>
          </Button>
        }
      />
    );
  }

  const threads = await getThreadIds(
    emails
      .map((email) => email.gmail_thread_id)
      .filter((value): value is string => Boolean(value)),
  );
  const reviews = emails.map((email) => toReview(email, threads));
  return (
    <ReviewList
      campaignId={id}
      drafts={reviews.filter((email) => email.status === "draft")}
      outgoing={reviews.filter((email) => email.status !== "draft")}
      withoutEmail={withoutEmail}
      remainingToday={allowance?.remaining ?? 0}
      dailyCap={allowance?.cap ?? profile?.daily_send_cap ?? 20}
      sendingFrom={
        gmail?.connection?.status === "connected"
          ? gmail.connection.email
          : null
      }
      timeZone={profile?.timezone ?? "UTC"}
      backgroundJobs={hasBackgroundJobs()}
    />
  );
}
