import { z } from "zod";

import { GOALS } from "@/lib/campaigns/goals";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional()
    .transform((value) => value ?? null);

export const newCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the campaign a name")
    .max(120, "Keep the name under 120 characters"),
  goal: z.enum(GOALS, "Choose a goal"),
  ask: z
    .string()
    .trim()
    .min(3, "Say what you are asking for, e.g. a 15-minute call")
    .max(200),
});

export type NewCampaignValues = z.input<typeof newCampaignSchema>;

export const WRITE_MODES = ["template", "ai"] as const;
export type WriteMode = (typeof WRITE_MODES)[number];

export const emailTemplateSchema = z.object({
  write_mode: z.enum(WRITE_MODES),
  subject_template: z.string().trim().min(1, "Add a subject line").max(200),
  /** Plain text: AI mode's guide, or the text of the formatted email. */
  body_template: z
    .string()
    .trim()
    .min(20, "Write the email (at least a couple of sentences)")
    .max(20000, "This email is too long"),
  /** The formatted email (template mode). Cleaned on the server. */
  body_html_template: z
    .string()
    .max(50000, "This email is too long")
    .optional(),
  follow_ups_enabled: z.boolean(),
  follow_up_1_template: z.string().trim().max(2000),
  follow_up_2_template: z.string().trim().max(2000),
});

export type EmailTemplateValues = z.input<typeof emailTemplateSchema>;

export const contactInputSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter a valid email address")),
  first_name: optionalText(100),
  last_name: optionalText(100),
  company: optionalText(200),
  role: optionalText(200),
  note: optionalText(1000),
});

export type ContactInputValues = z.input<typeof contactInputSchema>;

/** One imported row, after the browser has read and checked the spreadsheet. */
export const importRowSchema = contactInputSchema.extend({
  row: z.number().int().min(2),
  custom_fields: z.record(z.string().max(60), z.string().max(500)),
});

export const importSchema = z.object({
  fileName: z.string().trim().max(300),
  rows: z
    .array(importRowSchema)
    .max(1000, "Upload at most 1,000 people at a time"),
  skipped: z
    .array(z.object({ row: z.number().int(), reason: z.string().max(40) }))
    .max(5000),
  confirmed: z.literal(true, {
    error: "Confirm you have a good reason to contact these people",
  }),
});

export const draftEditSchema = z.object({
  subject: z.string().trim().min(1, "Add a subject line").max(200),
  /** Plain text; ignored when a formatted version is sent. */
  body: z.string().trim().max(20000).default(""),
  body_html: z.string().max(60000).optional(),
});

export const savedTemplateSchema = z.object({
  name: z.string().trim().min(1, "Name this email").max(80),
  subject: z.string().trim().min(1, "Add a subject line").max(200),
  body_html: z.string().min(1, "The email is empty").max(50000),
  follow_up_1: z.string().trim().max(2000).optional(),
  follow_up_2: z.string().trim().max(2000).optional(),
});
