import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { NewCampaignForm } from "@/components/campaigns/new-campaign-form";
import { Skeleton } from "@/components/ui/skeleton";
import { isGoal } from "@/lib/campaigns/goals";
import { getProfile, requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New campaign" };

export default function NewCampaignPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Link
        href="/campaigns"
        className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" aria-hidden /> Campaigns
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">
          New{" "}
          <span className="text-signal-ink font-serif font-normal italic">
            campaign
          </span>
        </h1>
        <p className="text-muted-foreground">
          Next you&apos;ll add people, then write your email once.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  await requireUser();
  const profile = await getProfile();
  return (
    <NewCampaignForm
      defaultGoal={isGoal(profile?.goal) ? profile.goal : "clients"}
    />
  );
}
