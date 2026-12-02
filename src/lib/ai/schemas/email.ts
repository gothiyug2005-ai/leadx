import { z } from "zod";

export const emailDraftSchema = z.object({
  subject: z.string().describe("Plain subject line, at most 7 words"),
  body: z
    .string()
    .describe(
      "Plain-text email body with greeting and sign-off, no placeholders",
    ),
});

export type EmailDraft = z.infer<typeof emailDraftSchema>;
