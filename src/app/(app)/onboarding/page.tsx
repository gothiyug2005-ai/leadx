import type { Metadata } from "next";
import { Suspense } from "react";

import { SetupForm } from "@/components/setup/setup-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getProfile, requireUser } from "@/lib/auth";
import { toSetupInitial } from "@/lib/data/setup-values";

export const metadata: Metadata = { title: "Set up" };

export default function OnboardingPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">
          Three quick questions,{" "}
          <span className="text-signal-ink font-serif font-normal italic">
            then you&apos;re ready.
          </span>
        </h1>
        <p className="text-muted-foreground">
          Your answers shape every email LeadX writes. You can change them any
          time in Settings.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-3xl" />}>
        <Onboarding />
      </Suspense>
    </div>
  );
}

async function Onboarding() {
  await requireUser();
  const profile = await getProfile();
  if (!profile) return <Skeleton className="h-96 w-full rounded-3xl" />;
  return <SetupForm initial={toSetupInitial(profile)} mode="onboarding" />;
}
