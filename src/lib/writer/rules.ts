/** The writing rules every LeadX email follows. Shared by the prompts and the checker. */

export const MESSAGE_TYPES = ["initial", "follow_up", "reply"] as const;
export type MessageType = (typeof MESSAGE_TYPES)[number];

export interface MessageRules {
  label: string;
  hasSubject: boolean;
  maxWords: number;
  needsOptOut: boolean;
  needsAsk: boolean;
  description: string;
}

export const RULES: Record<MessageType, MessageRules> = {
  initial: {
    label: "First email",
    hasSubject: true,
    maxWords: 120,
    needsOptOut: true,
    needsAsk: true,
    description: "A first email to someone who does not know you.",
  },
  follow_up: {
    label: "Follow-up",
    hasSubject: true,
    maxWords: 60,
    needsOptOut: true,
    needsAsk: false,
    description: "A short, polite nudge after an email with no reply.",
  },
  reply: {
    label: "Reply",
    hasSubject: false,
    maxWords: 150,
    needsOptOut: false,
    needsAsk: false,
    description: "An answer to someone who wrote back.",
  },
};

export const MAX_SUBJECT_WORDS = 7;

export function wordCount(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

/** Writing rules as plain text, for the prompts. */
export function rulesText(type: MessageType): string {
  const rules = RULES[type];
  return [
    `Message type: ${rules.label}. ${rules.description}`,
    `Body at most ${rules.maxWords} words.`,
    rules.hasSubject
      ? `Subject line at most ${MAX_SUBJECT_WORDS} words, plain and specific, no clickbait.`
      : "",
    rules.needsAsk ? "Exactly one clear, small ask." : "",
    rules.needsOptOut
      ? 'End with one short, polite opt-out line, e.g. "If this isn\'t a good time, no worries at all."'
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}
