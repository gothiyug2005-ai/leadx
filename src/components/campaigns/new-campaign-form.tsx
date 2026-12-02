"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCampaign } from "@/lib/actions/campaigns";
import { GOALS, GOAL_PRESETS, type Goal } from "@/lib/campaigns/goals";
import { cn } from "@/lib/utils";
import { newCampaignSchema } from "@/lib/validation/campaign";

export function NewCampaignForm({ defaultGoal }: { defaultGoal: Goal }) {
  const [goal, setGoal] = useState<Goal>(defaultGoal);
  const [name, setName] = useState("");
  const [ask, setAsk] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const values = { goal, name, ask };
    const parsed = newCampaignSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await createCampaign(values);
      if (result && !result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="font-display mb-2 text-lg font-bold">
          What is this campaign for?
        </legend>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
          {GOALS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={goal === option}
              onClick={() => setGoal(option)}
              className={cn(
                "bg-card hover:border-foreground/40 flex flex-col items-start gap-0.5 rounded-2xl border p-4 text-left transition-colors",
                goal === option &&
                  "border-foreground ring-foreground bg-mint/40 ring-1",
              )}
            >
              <span className="font-semibold">
                {GOAL_PRESETS[option].label}
              </span>
              <span className="text-muted-foreground text-sm">
                {GOAL_PRESETS[option].description}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="campaign-name">Campaign name</Label>
        <Input
          id="campaign-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. D2C marketing heads, festive push"
          maxLength={120}
        />
        <p className="text-muted-foreground text-xs">Only you see this.</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="campaign-ask">What are you asking for?</Label>
        <Input
          id="campaign-ask"
          value={ask}
          onChange={(event) => setAsk(event.target.value)}
          placeholder={`e.g. ${GOAL_PRESETS[goal].exampleAsk}`}
          maxLength={200}
        />
        <p className="text-muted-foreground text-xs">
          One small, specific ask gets the most replies. It finishes the
          sentence &ldquo;Would you be open to&hellip;&rdquo;
        </p>
      </div>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" variant="signal" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : null}
          Create and add people <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
