import type { Metadata } from "next";
import { CornerUpLeft } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { EmptyState } from "@/components/empty-state";
import { CheckRepliesButton } from "@/components/replies/check-replies-button";
import { ThreadRow } from "@/components/replies/thread-row";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile } from "@/lib/auth";
import { getGmailStatus } from "@/lib/data/gmail";
import { listThreads, type ReplyThread } from "@/lib/data/replies";

export const metadata: Metadata = { title: "Replies" };

export default function RepliesPage() {
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<RepliesSkeleton />}>
        <Replies />
      </Suspense>
    </div>
  );
}

function Section({
  title,
  description,
  threads,
  timeZone,
  children,
}: {
  title: string;
  description: string;
  threads: ReplyThread[];
  timeZone: string;
  children?: ReactNode;
}) {
  if (threads.length === 0 && !children) return null;
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex flex-col gap-0.5">
        <h2 className="font-display text-lg font-bold">
          {title}{" "}
          {threads.length ? (
            <span className="text-muted-foreground text-sm font-normal">
              {threads.length}
            </span>
          ) : null}
        </h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children}
      <ul className="flex flex-col gap-2">
        {threads.map((thread) => (
          <ThreadRow key={thread.id} thread={thread} timeZone={timeZone} />
        ))}
      </ul>
    </section>
  );
}

async function Replies() {
  const [{ needsReply, answered }, gmail, profile] = await Promise.all([
    listThreads(),
    getGmailStatus(),
    getProfile(),
  ]);
  const timeZone = profile?.timezone ?? "UTC";
  const connected = gmail?.connection?.status === "connected";
  const empty = needsReply.length + answered.length === 0;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold">Replies</h1>
          <p className="text-muted-foreground">
            People who wrote back, with a suggested answer ready.
          </p>
        </div>
        {connected ? <CheckRepliesButton /> : null}
      </header>

      {empty ? (
        <EmptyState
          size="page"
          icon={CornerUpLeft}
          title="No replies yet"
          description={
            connected
              ? "When someone answers one of your emails, it shows up here, picked up from Gmail automatically."
              : "Connect Gmail so LeadX can send your emails and pick up replies. Sample people work without it."
          }
          action={
            <Button asChild variant="outline">
              <Link href={connected ? "/campaigns" : "/settings#gmail"}>
                {connected ? "Go to campaigns" : "Connect Gmail"}
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <Section
            title="Needs your reply"
            description="LeadX sorted each reply and drafted an answer for you."
            threads={needsReply}
            timeZone={timeZone}
          >
            {needsReply.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Nothing waiting on you.
              </p>
            ) : null}
          </Section>
          <Section
            title="Handled"
            description="Replies you have answered or dealt with."
            threads={answered}
            timeZone={timeZone}
          />
        </>
      )}
    </>
  );
}

function RepliesSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy aria-label="Loading replies">
      <Skeleton className="h-8 w-40" />
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-20 w-full" />
      ))}
    </div>
  );
}
