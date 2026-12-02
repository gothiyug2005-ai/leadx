import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { getCampaign } from "@/lib/data/campaigns";

/** Open a campaign at the step that needs attention next. */
export default function CampaignPage({ params }: PageProps<"/campaigns/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-3xl" />}>
      <Route params={params} />
    </Suspense>
  );
}

async function Route({
  params,
}: Pick<PageProps<"/campaigns/[id]">, "params">): Promise<React.ReactNode> {
  const { id } = await params;
  const campaign = await getCampaign(id);
  if (!campaign) notFound();
  const { stats } = campaign;
  const step = !stats.contacts
    ? "people"
    : stats.drafts + stats.scheduled + stats.sent === 0
      ? "write"
      : stats.drafts > 0
        ? "review"
        : "results";
  redirect(`/campaigns/${id}/${step}`);
}
