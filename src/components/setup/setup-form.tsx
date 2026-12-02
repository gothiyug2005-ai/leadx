"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSetup } from "@/lib/actions/profile";
import { GOALS, GOAL_PRESETS, type Goal } from "@/lib/campaigns/goals";
import { cn } from "@/lib/utils";
import {
  TONES,
  TONE_LABELS,
  setupSchema,
  type Tone,
} from "@/lib/validation/profile";

export interface SetupInitial {
  goal: Goal | null;
  full_name: string;
  about: string;
  offer: string;
  proof_points: string[];
  link: string;
  tone: Tone;
  timezone: string;
}

const STEPS = ["What you want", "About you", "How you sound"] as const;

function browserTimeZone(fallback: string): string {
  if (fallback && fallback !== "UTC") return fallback;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallback;
  } catch {
    return fallback;
  }
}

/**
 * The three setup questions. "onboarding" walks through them one at a time;
 * "settings" shows them together with a single Save button.
 */
export function SetupForm({
  initial,
  mode,
}: {
  initial: SetupInitial;
  mode: "onboarding" | "settings";
}) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(initial.goal);
  const [name, setName] = useState(initial.full_name);
  const [about, setAbout] = useState(initial.about);
  const [offer, setOffer] = useState(initial.offer);
  const [proof, setProof] = useState(initial.proof_points.join("\n"));
  const [link, setLink] = useState(initial.link);
  const [tone, setTone] = useState<Tone>(initial.tone);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const values = {
    goal: goal ?? "",
    full_name: name,
    about,
    offer,
    proof_points: proof
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean),
    link,
    tone,
    timezone: browserTimeZone(initial.timezone),
  };

  function submit(finish: boolean) {
    const parsed = setupSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the form.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await saveSetup(values, { finish });
      if (result && !result.ok) {
        setError(result.error);
        return;
      }
      if (!finish) toast.success("Saved");
    });
  }

  const showAll = mode === "settings";
  const show = (index: number) => showAll || step === index;

  function next() {
    if (step === 0 && !goal) return setError("Pick one to continue.");
    if (step === 1) {
      const check = setupSchema
        .pick({ full_name: true, about: true, link: true })
        .safeParse(values);
      if (!check.success)
        return setError(check.error.issues[0]?.message ?? "Check the form.");
    }
    setError(null);
    setStep((current) => current + 1);
  }

  return (
    <div className="flex flex-col gap-8">
      {mode === "onboarding" ? (
        <ol className="grid grid-cols-3 gap-2" aria-label="Setup steps">
          {STEPS.map((label, index) => (
            <li
              key={label}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "bg-card flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-medium sm:text-sm",
                index === step && "border-foreground ring-foreground ring-1",
              )}
            >
              <span
                className={cn(
                  "bg-secondary grid size-6 shrink-0 place-items-center rounded-full font-mono text-xs",
                  index < step && "bg-signal text-signal-foreground",
                  index === step && "bg-primary text-primary-foreground",
                )}
              >
                {index < step ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {show(0) ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="font-display mb-1 text-lg font-bold">
            What do you want from cold email?
          </legend>
          <p className="text-muted-foreground -mt-1 mb-1 text-sm">
            This tunes the wording LeadX suggests. Each campaign can still have
            its own goal.
          </p>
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
      ) : null}

      {show(1) ? (
        <fieldset className="flex flex-col gap-4">
          <legend className="font-display mb-1 text-lg font-bold">
            About you
          </legend>
          <p className="text-muted-foreground -mt-2 text-sm">
            LeadX only ever uses what you write here. It never invents anything.
          </p>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="setup-name">Your name</Label>
            <Input
              id="setup-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              maxLength={120}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="setup-about">
              Who you are, in a sentence or two
            </Label>
            <Textarea
              id="setup-about"
              value={about}
              onChange={(event) => setAbout(event.target.value)}
              placeholder="I run a small design studio in Pune that builds online stores."
              maxLength={500}
              rows={3}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="setup-offer">
              What you offer or want{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Textarea
              id="setup-offer"
              value={offer}
              onChange={(event) => setOffer(event.target.value)}
              placeholder="We redesign checkout pages so more visitors finish buying."
              maxLength={300}
              rows={2}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="setup-proof">
              Real achievements, one per line{" "}
              <span className="text-muted-foreground font-normal">
                (optional, up to 5)
              </span>
            </Label>
            <Textarea
              id="setup-proof"
              value={proof}
              onChange={(event) => setProof(event.target.value)}
              placeholder={
                "Cut checkout drop-off 18% for Acme Pay\nWorked with 30+ D2C brands"
              }
              rows={3}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="setup-link">
              A link people can check{" "}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </Label>
            <Input
              id="setup-link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://yourwebsite.com"
              inputMode="url"
              maxLength={300}
            />
          </div>
        </fieldset>
      ) : null}

      {show(2) ? (
        <fieldset className="flex flex-col gap-3">
          <legend className="font-display mb-1 text-lg font-bold">
            How should your emails sound?
          </legend>
          <div className="grid gap-2 sm:grid-cols-3" role="radiogroup">
            {TONES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={tone === option}
                onClick={() => setTone(option)}
                className={cn(
                  "bg-card hover:border-foreground/40 flex flex-col items-start gap-0.5 rounded-2xl border p-4 text-left transition-colors",
                  tone === option &&
                    "border-foreground ring-foreground bg-mint/40 ring-1",
                )}
              >
                <span className="font-semibold">
                  {TONE_LABELS[option].label}
                </span>
                <span className="text-muted-foreground text-sm">
                  {TONE_LABELS[option].description}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-between gap-3">
        {mode === "onboarding" && step > 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setStep((current) => current - 1)}
          >
            <ArrowLeft /> Back
          </Button>
        ) : (
          <span />
        )}
        {mode === "onboarding" && step < STEPS.length - 1 ? (
          <Button type="button" onClick={next}>
            Continue <ArrowRight />
          </Button>
        ) : (
          <Button
            type="button"
            variant={mode === "onboarding" ? "signal" : "default"}
            disabled={pending}
            onClick={() => submit(mode === "onboarding")}
          >
            {pending ? <Loader2 className="animate-spin" /> : null}
            {mode === "onboarding" ? "Finish and start a campaign" : "Save"}
          </Button>
        )}
      </div>
    </div>
  );
}
