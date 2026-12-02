import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { GmailCard, GmailResultToast } from "@/components/profile/gmail-card";
import { SendingLimitForm } from "@/components/profile/sending-limit-form";
import { SetupForm } from "@/components/setup/setup-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, requireUser } from "@/lib/auth";
import { getGmailStatus } from "@/lib/data/gmail";
import { toSetupInitial } from "@/lib/data/setup-values";
import { getSetupStatus } from "@/lib/setup-status";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Your details and tone shape every email LeadX writes.
        </p>
      </header>
      <Suspense fallback={<SettingsSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

async function Settings() {
  await requireUser();
  const profile = await getProfile();
  if (!profile) return <SettingsSkeleton />;
  const services = getSetupStatus().filter((group) => group.id !== "supabase");
  const gmail = await getGmailStatus();
  const supabase = await createClient();
  const { count: neverEmail } = await supabase
    .from("suppressions")
    .select("id", { count: "exact", head: true });

  return (
    <div className="flex flex-col gap-6">
      <Suspense>
        <GmailResultToast />
      </Suspense>
      {!profile.onboarding_completed_at ? (
        <Card className="flex-row items-center justify-between gap-4 px-6">
          <p className="text-sm">You have not finished setting up yet.</p>
          <Button asChild size="sm">
            <Link href="/onboarding">Continue setup</Link>
          </Button>
        </Card>
      ) : null}

      <Section
        id="details"
        title="About you"
        description="What you want, who you are, and how you sound. LeadX never invents anything beyond this."
      >
        <SetupForm initial={toSetupInitial(profile)} mode="settings" />
      </Section>

      <Section
        id="gmail"
        title="Gmail"
        description="Send from your own address. Nothing goes out until you approve it."
      >
        <GmailCard
          configured={gmail?.configured ?? false}
          connection={gmail?.connection ?? null}
        />
      </Section>

      <Section
        id="sending"
        title="Sending limit"
        description="LeadX never sends more than this many first emails and follow-ups in a day."
      >
        <SendingLimitForm initialCap={profile.daily_send_cap} />
      </Section>

      <Section
        id="never-email"
        title="Never-email list"
        description="People who unsubscribed, bounced, or you marked. LeadX will never email them again, in any campaign."
      >
        <p className="text-sm">
          <span className="font-mono font-semibold">{neverEmail ?? 0}</span>{" "}
          {neverEmail === 1 ? "address" : "addresses"} on the list.
        </p>
      </Section>

      <Section
        id="services"
        title="Connected services"
        description="Without AI, LeadX works in template mode. Without Gmail, only sample people can be emailed (simulated)."
      >
        <ul className="flex flex-col divide-y">
          {services.map((group) => {
            const connected = group.items.every((item) => item.isSet);
            return (
              <li
                key={group.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-medium">{group.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {group.description}
                  </span>
                </div>
                <Badge variant={connected ? "sent" : "draft"}>
                  {connected ? "Connected" : "Not connected"}
                </Badge>
              </li>
            );
          })}
        </ul>
        <p className="text-muted-foreground mt-4 text-xs">
          Service keys are added in your hosting settings; see docs/SETUP.md.
        </p>
      </Section>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy
      aria-label="Loading settings"
    >
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-48 w-full" />
      ))}
    </div>
  );
}
