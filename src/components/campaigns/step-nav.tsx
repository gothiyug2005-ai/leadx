"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

export interface StepInfo {
  slug: "people" | "write" | "review" | "results";
  label: string;
  detail: string;
  done: boolean;
}

export function StepNav({
  campaignId,
  steps,
}: {
  campaignId: string;
  steps: StepInfo[];
}) {
  return (
    <StepNavList
      campaignId={campaignId}
      steps={steps}
      pathname={usePathname()}
    />
  );
}

export function StepNavList({
  campaignId,
  steps,
  pathname,
}: {
  campaignId: string;
  steps: StepInfo[];
  pathname: string | null;
}) {
  return (
    <nav
      aria-label="Campaign steps"
      className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0"
    >
      <ol className="flex min-w-max gap-2 sm:grid sm:min-w-0 sm:grid-cols-4">
        {steps.map((step, index) => {
          const href = `/campaigns/${campaignId}/${step.slug}`;
          const active = pathname === href;
          return (
            <li key={step.slug}>
              <Link
                href={href}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "bg-card hover:border-foreground/30 flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition-colors",
                  active && "border-foreground ring-foreground ring-1",
                )}
              >
                <span
                  className={cn(
                    "bg-secondary grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs",
                    step.done && "bg-signal text-signal-foreground",
                    active && "bg-primary text-primary-foreground",
                  )}
                >
                  {step.done && !active ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold">{step.label}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {step.detail}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
