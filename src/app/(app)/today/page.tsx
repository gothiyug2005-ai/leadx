import type { Metadata } from "next";
import { CircleAlert } from "lucide-react";
import { Suspense } from "react";

import {
  CampaignsSection,
  GettingStarted,
  OutgoingSection,
  RepliesSection,
} from "@/components/today/sections";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { formatLongDate, greetingForHour } from "@/lib/dates";
import { getGmailStatus } from "@/lib/data/gmail";
import { getTodayData } from "@/lib/data/today";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <Suspense fallback={<TodaySkeleton />}>
      <Today />
    </Suspense>
  );
}

async function Today() {
  await requireUser();
  const [data, gmail] = await Promise.all([getTodayData(), getGmailStatus()]);
  if (!data) return <TodaySkeleton />;
  const gmailConnected = gmail?.connection?.status === "connected";

  const firstName = data.profile.full_name?.split(" ")[0];
  const hasWork =
    data.replies.length + data.goingOut.length + data.draftsByCampaign.size > 0;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm">
          {formatLongDate(data.now, data.timeZone)}
        </p>
        <h1 className="text-3xl font-bold sm:text-4xl">
          {greetingForHour(data.day.hour)}
          {firstName ? (
            <>
              ,{" "}
              <span className="text-signal-ink font-serif font-normal italic">
                {firstName}.
              </span>
            </>
          ) : null}
        </h1>
        <p className="text-muted-foreground">
          {hasWork
            ? "Here is what needs you today."
            : "You are all caught up. Start a campaign to line up new conversations."}
        </p>
      </header>

      {data.hasError ? (
        <Alert variant="destructive">
          <CircleAlert aria-hidden />
          <AlertDescription>
            Some of today&apos;s items could not be loaded. Refresh the page to
            try again.
          </AlertDescription>
        </Alert>
      ) : null}

      <GettingStarted data={data} gmailConnected={gmailConnected} />
      <RepliesSection data={data} />
      <OutgoingSection data={data} />
      <CampaignsSection data={data} />
    </div>
  );
}

function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy aria-label="Loading today">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex flex-col gap-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ))}
    </div>
  );
}
