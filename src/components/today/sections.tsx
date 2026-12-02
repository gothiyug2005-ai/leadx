import {
  ArrowRight,
  CheckCircle2,
  Circle,
  CornerUpLeft,
  PenLine,
  Send,
} from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { TodayData } from "@/lib/data/today";
import { CLASSIFICATION_LABELS, labelFor } from "@/lib/labels";
import { cn } from "@/lib/utils";

function name(
  contact: { first_name: string | null; last_name: string | null } | null,
) {
  return (
    [contact?.first_name, contact?.last_name].filter(Boolean).join(" ") ||
    "Someone"
  );
}

/** First-run checklist: three steps to the first sent email. */
export function GettingStarted({
  data,
  gmailConnected,
}: {
  data: TodayData;
  gmailConnected: boolean;
}) {
  const steps = [
    {
      done: Boolean(data.profile.onboarding_completed_at),
      title: "Answer three quick questions",
      description: "What you want, who you are, and how you sound.",
      href: "/onboarding",
      action: "Set up",
    },
    {
      done: data.campaigns.length > 0,
      title: "Start a campaign and upload your list",
      description: "A spreadsheet with names and emails is all you need.",
      href: "/campaigns/new",
      action: "New campaign",
    },
    {
      done: gmailConnected,
      title: "Connect Gmail to send for real",
      description:
        "Emails go from your own address. Until then, try it with sample people.",
      href: "/settings#gmail",
      action: "Connect",
    },
  ];
  const next = steps.find((step) => !step.done);
  if (!next) return null;
  return (
    <section
      className="bg-card flex flex-col gap-4 rounded-3xl border p-6"
      aria-label="Getting started"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-bold">Let&apos;s get you sending</h2>
        <p className="text-muted-foreground text-sm">
          Three steps to your first reply.
        </p>
      </div>
      <ol className="flex flex-col gap-2">
        {steps.map((step) => {
          const current = step === next;
          return (
            <li
              key={step.title}
              className={cn(
                "flex items-start gap-3 rounded-2xl p-3",
                current && "bg-mint/50",
              )}
            >
              {step.done ? (
                <CheckCircle2
                  className="text-signal-ink mt-0.5 size-5 shrink-0"
                  aria-label="Done"
                />
              ) : (
                <Circle
                  className="text-muted-foreground mt-0.5 size-5 shrink-0"
                  aria-hidden
                />
              )}
              <div className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex flex-col gap-0.5">
                  <span
                    className={cn(
                      "font-medium",
                      step.done && "text-muted-foreground line-through",
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="text-muted-foreground text-sm">
                    {step.description}
                  </span>
                </div>
                {current ? (
                  <Button asChild size="sm" className="mt-2 self-start sm:mt-0">
                    <Link href={step.href}>{step.action}</Link>
                  </Button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function RepliesSection({ data }: { data: TodayData }) {
  return (
    <section className="flex flex-col gap-3" aria-label="Replies to answer">
      <div className="flex items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-bold">
            Replies to answer{" "}
            {data.replies.length ? (
              <span className="text-muted-foreground text-sm font-normal">
                {data.replies.length}
              </span>
            ) : null}
          </h2>
          <p className="text-muted-foreground text-sm">
            Answer these first. A suggested reply is ready for each.
          </p>
        </div>
      </div>
      {data.replies.length === 0 ? (
        <EmptyState
          icon={CornerUpLeft}
          title="No replies waiting"
          description="When someone answers, their reply shows up here with a suggested response."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {data.replies.map((thread) => (
            <li key={thread.id}>
              <Link
                href={`/replies/${thread.id}`}
                className="bg-card hover:border-foreground/30 border-ember/50 flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">
                      {name(thread.contact)}
                    </span>
                    {thread.classification ? (
                      <Badge
                        variant={
                          thread.classification === "interested"
                            ? "replied"
                            : "draft"
                        }
                      >
                        {labelFor(CLASSIFICATION_LABELS, thread.classification)}
                      </Badge>
                    ) : null}
                    {thread.is_sample ? (
                      <Badge variant="draft">Sample</Badge>
                    ) : null}
                  </span>
                  {thread.snippet ? (
                    <span className="text-muted-foreground line-clamp-1 text-sm">
                      {thread.snippet}
                    </span>
                  ) : null}
                </span>
                <ArrowRight
                  className="text-muted-foreground size-4 shrink-0"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function OutgoingSection({ data }: { data: TodayData }) {
  const firsts = data.goingOut.filter(
    (message) => message.type === "initial",
  ).length;
  const followUps = data.goingOut.filter(
    (message) => message.type === "follow_up",
  ).length;
  const waiting = [...data.draftsByCampaign.entries()];
  const campaignName = (id: string) =>
    data.campaigns.find((campaign) => campaign.id === id)?.name ?? "A campaign";

  return (
    <section className="grid gap-3 sm:grid-cols-2" aria-label="Sending today">
      <div className="bg-card flex flex-col gap-2 rounded-3xl border p-5">
        <span className="text-muted-foreground flex items-center gap-2 text-sm">
          <Send className="text-signal-ink size-4" aria-hidden /> Going out
          today
        </span>
        <span className="font-display text-4xl font-bold tracking-tight">
          {data.goingOut.length}
        </span>
        <span className="text-muted-foreground text-sm">
          {firsts} first {firsts === 1 ? "email" : "emails"}, {followUps}{" "}
          {followUps === 1 ? "follow-up" : "follow-ups"}. Replies stop
          follow-ups automatically.
        </span>
      </div>
      <div className="bg-card flex flex-col gap-2 rounded-3xl border p-5">
        <span className="text-muted-foreground flex items-center gap-2 text-sm">
          <PenLine className="text-signal-ink size-4" aria-hidden /> Waiting for
          your review
        </span>
        {waiting.length ? (
          <ul className="flex flex-col gap-1.5">
            {waiting.slice(0, 3).map(([campaignId, counts]) => (
              <li key={campaignId}>
                <Link
                  href={`/campaigns/${campaignId}/review`}
                  className="flex items-center justify-between gap-2 text-sm hover:underline"
                >
                  <span className="truncate font-medium">
                    {campaignName(campaignId)}
                  </span>
                  <span className="text-muted-foreground shrink-0 font-mono text-xs">
                    {counts.total} drafts
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-muted-foreground text-sm">
            No drafts waiting. Start a campaign to write more.
          </span>
        )}
      </div>
    </section>
  );
}

export function CampaignsSection({ data }: { data: TodayData }) {
  return (
    <section className="flex flex-col gap-3" aria-label="Your campaigns">
      <div className="flex items-end justify-between gap-2">
        <h2 className="font-display text-lg font-bold">Your campaigns</h2>
        <Button asChild variant="ghost" size="sm">
          <Link href="/campaigns/new">New campaign</Link>
        </Button>
      </div>
      {data.campaigns.length ? (
        <ul className="flex flex-wrap gap-2">
          {data.campaigns.map((campaign) => (
            <li key={campaign.id}>
              <Link
                href={`/campaigns/${campaign.id}`}
                className="bg-card hover:border-foreground/30 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
              >
                {campaign.name}
                <ArrowRight className="size-3.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">No campaigns yet.</p>
      )}
    </section>
  );
}
