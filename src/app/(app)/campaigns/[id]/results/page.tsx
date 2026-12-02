import type { Metadata } from "next";
import { Download } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { StatTiles } from "@/components/campaigns/stat-tiles";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getCampaign, getContacts } from "@/lib/data/campaigns";
import { CONTACT_STATUS_LABELS, labelFor } from "@/lib/labels";

export const metadata: Metadata = { title: "Results" };

const ORDER = [
  "won",
  "meeting",
  "replied",
  "contacted",
  "to_contact",
  "not_interested",
  "unsubscribed",
  "bounced",
] as const;

export default function CampaignResultsPage({
  params,
}: PageProps<"/campaigns/[id]/results">) {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
      <Results params={params} />
    </Suspense>
  );
}

async function Results({
  params,
}: Pick<PageProps<"/campaigns/[id]/results">, "params">) {
  const { id } = await params;
  await requireUser();
  const [campaign, contacts] = await Promise.all([
    getCampaign(id),
    getContacts(id),
  ]);
  if (!campaign) notFound();

  const groups = ORDER.map((status) => ({
    status,
    contacts: contacts.filter((contact) => contact.status === status),
  })).filter((group) => group.contacts.length);

  return (
    <div className="flex flex-col gap-6">
      <StatTiles stats={campaign.stats} />
      <div className="flex justify-end">
        <Button asChild variant="outline">
          <a href={`/api/export/contacts?campaign=${id}`}>
            <Download /> Download as spreadsheet
          </a>
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((group) => (
          <section
            key={group.status}
            className="bg-card flex flex-col gap-3 rounded-3xl border p-5"
            aria-label={labelFor(CONTACT_STATUS_LABELS, group.status)}
          >
            <h2 className="flex items-center justify-between gap-2 font-semibold">
              {labelFor(CONTACT_STATUS_LABELS, group.status)}
              <Badge
                variant={
                  ["replied", "meeting", "won"].includes(group.status)
                    ? "replied"
                    : group.status === "contacted"
                      ? "sent"
                      : "draft"
                }
              >
                {group.contacts.length}
              </Badge>
            </h2>
            <ul className="flex flex-col gap-1.5 text-sm">
              {group.contacts.slice(0, 8).map((contact) => (
                <li key={contact.id} className="flex justify-between gap-3">
                  <span className="truncate">
                    {[contact.first_name, contact.last_name]
                      .filter(Boolean)
                      .join(" ") || contact.email}
                  </span>
                  <span className="text-muted-foreground truncate">
                    {contact.company ?? ""}
                  </span>
                </li>
              ))}
              {group.contacts.length > 8 ? (
                <li className="text-muted-foreground text-xs">
                  and {group.contacts.length - 8} more
                </li>
              ) : null}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
