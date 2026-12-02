import { z } from "zod";

import { GOALS } from "@/lib/campaigns/goals";
import { isValidTimeZone } from "@/lib/dates";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable();

export const TONES = ["warm", "concise", "formal"] as const;
export type Tone = (typeof TONES)[number];

export const TONE_LABELS: Record<Tone, { label: string; description: string }> =
  {
    warm: {
      label: "Friendly",
      description: "Warm and human, like a note from a person.",
    },
    concise: {
      label: "Short",
      description: "Direct and brief. Every sentence earns its place.",
    },
    formal: {
      label: "Professional",
      description: "Polite and polished, never stiff.",
    },
  };

/** The three setup answers (plus optional extras) used to write every email. */
export const setupSchema = z.object({
  goal: z.enum(GOALS, "Choose what you want from cold email"),
  full_name: z
    .string()
    .trim()
    .min(1, "Your name is needed for the sign-off")
    .max(120),
  about: z
    .string()
    .trim()
    .min(5, "Write a sentence about who you are")
    .max(500),
  offer: optionalText(300),
  proof_points: z
    .array(z.string().trim().max(200))
    .transform((items) => Array.from(new Set(items.filter(Boolean))))
    .pipe(z.array(z.string()).max(5, "Keep it to five achievements")),
  link: optionalText(300).refine(
    (value) => value === null || /^https?:\/\/\S+$/i.test(value),
    "Links must start with http:// or https://",
  ),
  tone: z.enum(TONES),
  timezone: z.string().refine(isValidTimeZone, "Choose a valid timezone"),
});

export type SetupValues = z.input<typeof setupSchema>;
export type SetupOutput = z.output<typeof setupSchema>;

export const sendingLimitSchema = z.coerce.number().int().min(1).max(40);

/** "a, b\nc" -> ["a", "b", "c"] */
export function splitList(value: string): string[] {
  return value
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
