import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CampaignMenu } from "@/components/campaigns/campaign-menu";
import {
  StepNav,
  StepNavList,
  type StepInfo,
} from "@/components/campaigns/step-nav";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_PRESETS, isGoal } from "@/lib/campaigns/goals";
import { getCampaign } from "@/lib/data/campaigns";

export default function CampaignLayout({
  children,
  params,
}: LayoutProps<"/campaigns/[id]">) {
  return (
    <div data-wide className="flex flex-col gap-6">
      <Link
        href="/campaigns"
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Campaigns
      </Link>
      <Suspense fallback={<HeaderSkeleton />}>
        <CampaignHeader params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function CampaignHeader({
  params,
}: Pick<LayoutProps<"/campaigns/[id]">, "params">) {
  const { id } = await params;
  const campaign = await getCampaign(id);
  if (!campaign) notFound();
  const { stats } = campaign;
  const waiting = stats.drafts;
  const steps: StepInfo[] = [
    {
      slug: "people",
      label: "People",
      detail: stats.contacts ? `${stats.contacts} added` : "Upload a list",
      done: stats.contacts > 0,
    },
    {
      slug: "write",
      label: "Write",
      detail: campaign.write_mode === "ai" ? "AI-personalised" : "Template",
      done: waiting + stats.scheduled + stats.sent > 0,
    },
    {
      slug: "review",
      label: "Review & send",
      detail: waiting
        ? `${stats.approved} of ${waiting} approved`
        : stats.sent + stats.scheduled
          ? `${stats.sent} sent`
          : "Nothing to review",
      done: stats.sent + stats.scheduled > 0 && waiting === 0,
    },
    {
      slug: "results",
      label: "Results",
      detail: stats.replied ? `${stats.replied} replied` : "No replies yet",
      done: stats.replied > 0,
    },
  ];

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase">
            Campaign ·{" "}
            {isGoal(campaign.goal) ? GOAL_PRESETS[campaign.goal].label : ""}
          </p>
          <h1 className="text-3xl font-bold">{campaign.name}</h1>
          <p className="text-muted-foreground">
            Asking for{" "}
            <span className="text-foreground font-medium">{campaign.ask}</span>
          </p>
        </div>
        <CampaignMenu
          campaignId={campaign.id}
          name={campaign.name}
          sent={stats.sent}
        />
      </header>
      <Suspense
        fallback={
          <StepNavList campaignId={campaign.id} steps={steps} pathname={null} />
        }
      >
        <StepNav campaignId={campaign.id} steps={steps} />
      </Suspense>
    </>
  );
}

function HeaderSkeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy
      aria-label="Loading campaign"
    >
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-16 w-full rounded-2xl" />
    </div>
  );
}
