import type { Metadata } from "next";
import { BarChart3, Download } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { StatTiles } from "@/components/campaigns/stat-tiles";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listCampaigns, type CampaignStats } from "@/lib/data/campaigns";

export const metadata: Metadata = { title: "Results" };

export default function ResultsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">
            Results{" "}
            <span className="text-signal-ink font-serif font-normal italic">
              so far
            </span>
          </h1>
          <p className="text-muted-foreground">
            Replies are what matter. Here is how every campaign is doing.
          </p>
        </div>
        <Button asChild variant="outline">
          <a href="/api/export/contacts">
            <Download /> Download everything
          </a>
        </Button>
      </header>
      <Suspense fallback={<Skeleton className="h-72 rounded-3xl" />}>
        <Overview />
      </Suspense>
    </div>
  );
}

function sum(list: CampaignStats[]): CampaignStats {
  const total = list.reduce(
    (acc, stats) => ({
      contacts: acc.contacts + stats.contacts,
      drafts: acc.drafts + stats.drafts,
      approved: acc.approved + stats.approved,
      scheduled: acc.scheduled + stats.scheduled,
      sent: acc.sent + stats.sent,
      replied: acc.replied + stats.replied,
      meetings: acc.meetings + stats.meetings,
      replyRate: null,
    }),
    {
      contacts: 0,
      drafts: 0,
      approved: 0,
      scheduled: 0,
      sent: 0,
      replied: 0,
      meetings: 0,
      replyRate: null,
    } as CampaignStats,
  );
  total.replyRate =
    total.sent > 0
      ? Math.round((total.replied / total.sent) * 1000) / 10
      : null;
  return total;
}

async function Overview() {
  const campaigns = await listCampaigns();
  if (!campaigns.length) {
    return (
      <EmptyState
        size="page"
        icon={BarChart3}
        title="No results yet"
        description="Send your first campaign and the numbers show up here."
        action={
          <Button asChild variant="signal">
            <Link href="/campaigns/new">Start a campaign</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <StatTiles stats={sum(campaigns.map((campaign) => campaign.stats))} />
      <div className="bg-card overflow-x-auto rounded-3xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            <tr>
              <th className="px-4 py-2.5">Campaign</th>
              <th className="px-4 py-2.5 text-right">Sent</th>
              <th className="px-4 py-2.5 text-right">Replies</th>
              <th className="px-4 py-2.5 text-right">Reply rate</th>
              <th className="hidden px-4 py-2.5 text-right sm:table-cell">
                Meetings
              </th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((campaign) => (
              <tr key={campaign.id} className="border-t">
                <td className="px-4 py-2.5">
                  <Link
                    href={`/campaigns/${campaign.id}/results`}
                    className="font-medium hover:underline"
                  >
                    {campaign.name}
                  </Link>
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {campaign.stats.sent}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {campaign.stats.replied}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">
                  {campaign.stats.replyRate === null
                    ? "–"
                    : `${campaign.stats.replyRate}%`}
                </td>
                <td className="hidden px-4 py-2.5 text-right font-mono sm:table-cell">
                  {campaign.stats.meetings}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
