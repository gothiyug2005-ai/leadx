import type { Metadata } from "next";
import { ArrowRight, Mail, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_PRESETS, isGoal } from "@/lib/campaigns/goals";
import { listCampaigns, type CampaignWithStats } from "@/lib/data/campaigns";

export const metadata: Metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">Campaigns</h1>
          <p className="text-muted-foreground">
            One campaign is one list of people, one email, and one ask.
          </p>
        </div>
        <Button asChild variant="signal">
          <Link href="/campaigns/new">
            <Plus /> New campaign
          </Link>
        </Button>
      </header>
      <Suspense fallback={<ListSkeleton />}>
        <CampaignList />
      </Suspense>
    </div>
  );
}

async function CampaignList() {
  const campaigns = await listCampaigns();
  if (!campaigns.length) {
    return (
      <EmptyState
        size="page"
        icon={Mail}
        title="No campaigns yet"
        description="Start one: pick a goal, upload a spreadsheet of people, and write your email once."
        action={
          <Button asChild variant="signal">
            <Link href="/campaigns/new">
              <Plus /> Start your first campaign
            </Link>
          </Button>
        }
      />
    );
  }
  return (
    <ul className="grid gap-4 md:grid-cols-2">
      {campaigns.map((campaign) => (
        <li key={campaign.id}>
          <CampaignCard campaign={campaign} />
        </li>
      ))}
    </ul>
  );
}

const STATUS_LABEL = {
  draft: "Setting up",
  active: "Sending",
  paused: "Paused",
  archived: "Archived",
} as const;

function CampaignCard({ campaign }: { campaign: CampaignWithStats }) {
  const { stats } = campaign;
  const goal = isGoal(campaign.goal) ? GOAL_PRESETS[campaign.goal].label : "";
  return (
    <Link
      href={`/campaigns/${campaign.id}`}
      className="bg-card hover:border-foreground/30 group flex h-full flex-col gap-4 rounded-3xl border p-5 transition-colors"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-muted-foreground font-mono text-xs tracking-wider uppercase">
            {goal}
          </span>
          <h2 className="truncate text-xl font-bold">{campaign.name}</h2>
          <p className="text-muted-foreground truncate text-sm">
            Asking for {campaign.ask}
          </p>
        </div>
        <Badge
          variant={
            campaign.status === "active"
              ? "sent"
              : campaign.status === "paused"
                ? "replied"
                : "draft"
          }
        >
          {STATUS_LABEL[campaign.status as keyof typeof STATUS_LABEL] ??
            campaign.status}
        </Badge>
      </div>
      <dl className="grid grid-cols-4 gap-2 text-center">
        {[
          ["People", stats.contacts],
          ["Sent", stats.sent],
          ["Replies", stats.replied],
          [
            "Reply rate",
            stats.replyRate === null ? "–" : `${stats.replyRate}%`,
          ],
        ].map(([label, value]) => (
          <div key={label} className="bg-secondary rounded-2xl px-2 py-2.5">
            <dd className="font-display text-xl font-bold">{value}</dd>
            <dt className="text-muted-foreground text-[11px]">{label}</dt>
          </div>
        ))}
      </dl>
      <span className="text-signal-ink mt-auto flex items-center gap-1 text-sm font-semibold">
        Open{" "}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

function ListSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2" aria-busy aria-label="Loading">
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="h-52 rounded-3xl" />
    </div>
  );
}
