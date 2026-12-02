import type { Metadata } from "next";
import { ArrowRight, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import {
  AddContactDialog,
  ContactMenu,
  SampleContactsButton,
} from "@/components/campaigns/contact-actions";
import { UploadContacts } from "@/components/campaigns/upload-contacts";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getContacts, getLatestImport } from "@/lib/data/campaigns";
import { getGmailStatus } from "@/lib/data/gmail";
import { CONTACT_STATUS_LABELS, labelFor } from "@/lib/labels";

export const metadata: Metadata = { title: "People" };

const STATUS_VARIANT: Record<
  string,
  "sent" | "replied" | "draft" | "approved"
> = {
  contacted: "sent",
  replied: "replied",
  meeting: "replied",
  won: "approved",
};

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
  const [contacts, latest, gmail] = await Promise.all([
    getContacts(id),
    getLatestImport(id),
    getGmailStatus(),
  ]);
  const gmailConnected = gmail?.connection?.status === "connected";

  return (
    <div className="flex flex-col gap-6">
      <UploadContacts
        campaignId={id}
        existingEmails={contacts.map((contact) => contact.email)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <AddContactDialog campaignId={id} />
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
          <div className="bg-card overflow-x-auto rounded-3xl border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="hidden px-4 py-2.5 md:table-cell">Company</th>
                  <th className="hidden px-4 py-2.5 lg:table-cell">Role</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-2 py-2.5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => {
                  const name =
                    [contact.first_name, contact.last_name]
                      .filter(Boolean)
                      .join(" ") || contact.email;
                  return (
                    <tr key={contact.id} className="border-t">
                      <td className="px-4 py-2.5 font-medium">
                        {name}
                        {contact.is_sample ? (
                          <Badge variant="draft" className="ml-2">
                            Sample
                          </Badge>
                        ) : null}
                      </td>
                      <td className="text-muted-foreground px-4 py-2.5 break-all">
                        {contact.email}
                      </td>
                      <td className="hidden px-4 py-2.5 md:table-cell">
                        {contact.company ?? "–"}
                      </td>
                      <td className="hidden px-4 py-2.5 lg:table-cell">
                        {contact.role ?? "–"}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={STATUS_VARIANT[contact.status] ?? "draft"}
                        >
                          {labelFor(CONTACT_STATUS_LABELS, contact.status)}
                        </Badge>
                      </td>
                      <td className="px-2 py-2.5 text-right">
                        <ContactMenu contactId={contact.id} name={name} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
