import type { Metadata } from "next";
import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import {
  AddContactDialog,
  SampleContactsButton,
} from "@/components/campaigns/contact-actions";
import { PeopleTable } from "@/components/campaigns/people-table";
import { AddFromContactsDialog } from "@/components/contacts/contact-picker";
import { UploadContacts } from "@/components/campaigns/upload-contacts";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import {
  getCampaign,
  getContacts,
  getFirstEmails,
  getLatestImport,
  getMasterContacts,
} from "@/lib/data/campaigns";
import { getGmailStatus } from "@/lib/data/gmail";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage({
  params,
}: PageProps<"/campaigns/[id]/people">) {
  return (
    <Suspense fallback={<Skeleton className="h-72 rounded-3xl" />}>
      <People params={params} />
    </Suspense>
  );
}

async function People({
  params,
}: Pick<PageProps<"/campaigns/[id]/people">, "params">) {
  const { id } = await params;
  await requireUser();
  const [contacts, latest, gmail, campaign, emails, everyone] =
    await Promise.all([
      getContacts(id),
      getLatestImport(id),
      getGmailStatus(),
      getCampaign(id),
      getFirstEmails(id),
      getMasterContacts(),
    ]);
  const here = new Set(contacts.map((contact) => contact.email));
  const withEmail = new Set(emails.map((email) => email.contact?.id));
  const gmailConnected = gmail?.connection?.status === "connected";

  return (
    <div className="flex flex-col gap-6">
      <UploadContacts
        campaignId={id}
        existingEmails={contacts.map((contact) => contact.email)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <AddContactDialog campaignId={id} />
        <AddFromContactsDialog
          campaignId={id}
          people={everyone.filter((person) => !here.has(person.email))}
        />
        {!gmailConnected ? <SampleContactsButton campaignId={id} /> : null}
        {contacts.length ? (
          <Button asChild variant="signal" className="ml-auto">
            <Link href={`/campaigns/${id}/write`}>
              Next: write your email <ArrowRight />
            </Link>
          </Button>
        ) : null}
      </div>

      {latest && Array.isArray(latest.skipped) && latest.skipped.length ? (
        <p className="text-muted-foreground text-sm">
          Last upload{latest.file_name ? ` (${latest.file_name})` : ""}: added{" "}
          {latest.imported}, skipped {latest.skipped.length} (missing or wrong
          email, duplicates, or people who asked not to be emailed).
        </p>
      ) : null}

      {contacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No people yet"
          description="Upload a spreadsheet or add people one by one. Without Gmail connected, try LeadX with sample people first."
        />
      ) : (
        <section className="flex flex-col gap-3" aria-label="People">
          <h2 className="font-display text-lg font-bold">
            {contacts.length} {contacts.length === 1 ? "person" : "people"}
          </h2>
          <PeopleTable
            campaignId={id}
            hasEmailTemplate={Boolean(campaign?.body_template?.trim())}
            rows={contacts.map((contact) => ({
              id: contact.id,
              name:
                [contact.first_name, contact.last_name]
                  .filter(Boolean)
                  .join(" ") || contact.email,
              email: contact.email,
              company: contact.company,
              role: contact.role,
              status: contact.status,
              isSample: contact.is_sample,
              hasEmail: withEmail.has(contact.id),
              blocked:
                contact.do_not_contact ||
                ["unsubscribed", "bounced"].includes(contact.status),
            }))}
          />
        </section>
      )}
    </div>
  );
}
