/** The goals a campaign can have. Each tunes the wording LeadX suggests. */
export const GOALS = [
  "clients",
  "job",
  "partners",
  "investors",
  "other",
] as const;
export type Goal = (typeof GOALS)[number];

export interface GoalPreset {
  label: string;
  description: string;
  /** Shown as an example in the "what are you asking for" field. */
  exampleAsk: string;
  subject: string;
  body: string;
  followUp1: string;
  followUp2: string;
}

const FOLLOW_UP_1 =
  "Hi {first_name|there},\n\nJust floating this back to the top of your inbox in case it got buried. Happy to keep it short if a quick reply is easier.\n\nThanks,\n[[my_name]]";
const FOLLOW_UP_2 =
  "Hi {first_name|there},\n\nOne last note from me. If now isn't the right time, no worries at all, and I won't follow up again.\n\nThanks either way,\n[[my_name]]";

export const GOAL_PRESETS: Record<Goal, GoalPreset> = {
  clients: {
    label: "Find clients",
    description: "Pitch your product or service to people who could buy it.",
    exampleAsk: "a 15-minute call next week",
    subject: "Quick idea for {company|your team}",
    body: "Hi {first_name|there},\n\nI came across {company|your team} and had a quick idea. [[my_offer]]\n\nWould you be open to [[ask]]?\n\nIf this isn't a priority right now, no worries at all.\n\nBest,\n[[my_name]]",
    followUp1: FOLLOW_UP_1,
    followUp2: FOLLOW_UP_2,
  },
  job: {
    label: "Get a job",
    description: "Reach hiring managers, recruiters or people on the team.",
    exampleAsk: "a short chat about the team",
    subject: "Interested in {company|your team}",
    body: "Hi {first_name|there},\n\n[[my_about]] I've been following {company|your company} and would love to learn more about the team.\n\nWould you be open to [[ask]]?\n\nIf you're not the right person, no worries at all, and thank you for reading.\n\nBest,\n[[my_name]]",
    followUp1: FOLLOW_UP_1,
    followUp2: FOLLOW_UP_2,
  },
  partners: {
    label: "Find partners",
    description: "Propose a collaboration, integration or co-marketing idea.",
    exampleAsk: "a call to explore working together",
    subject: "Partnership idea for {company|you}",
    body: "Hi {first_name|there},\n\nI think there's a natural fit between what we do and {company|your work}. [[my_offer]]\n\nWould you be open to [[ask]]?\n\nIf the timing isn't right, no worries at all.\n\nBest,\n[[my_name]]",
    followUp1: FOLLOW_UP_1,
    followUp2: FOLLOW_UP_2,
  },
  investors: {
    label: "Raise money",
    description:
      "Introduce your startup to investors who back companies like yours.",
    exampleAsk: "a 20-minute intro call",
    subject: "Intro for {first_name|you}",
    body: "Hi {first_name|there},\n\n[[my_about]] [[my_offer]]\n\nGiven {company|your fund}'s focus, I thought it might be a fit. Would you be open to [[ask]]?\n\nIf it's not a fit, no worries at all.\n\nBest,\n[[my_name]]",
    followUp1: FOLLOW_UP_1,
    followUp2: FOLLOW_UP_2,
  },
  other: {
    label: "Something else",
    description:
      "Podcast guests, mentors, speakers, anything personal and polite.",
    exampleAsk: "a quick reply",
    subject: "Quick question, {first_name|there}",
    body: "Hi {first_name|there},\n\n[[my_about]] I'm writing because of your work at {company|your company}.\n\nWould you be open to [[ask]]?\n\nIf not, no worries at all.\n\nBest,\n[[my_name]]",
    followUp1: FOLLOW_UP_1,
    followUp2: FOLLOW_UP_2,
  },
};

export interface SenderDetails {
  name: string | null;
  about: string | null;
  offer: string | null;
}

/**
 * Fill the sender's own details and the ask into a preset, once, when a
 * campaign is created. Contact placeholders like {first_name} stay for later.
 */
export function fillSender(
  text: string,
  sender: SenderDetails,
  ask: string,
): string {
  const values: Record<string, string> = {
    my_name: sender.name?.trim() || "",
    my_about: sentence(sender.about),
    my_offer: sentence(sender.offer),
    ask: ask.trim().replace(/[.?!]+$/, ""),
  };
  return text
    .replace(/\[\[(\w+)\]\]/g, (_, key: string) => values[key] ?? "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +\n/g, "\n")
    .replace(/\n +/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function sentence(value: string | null): string {
  const text = value?.trim() ?? "";
  if (!text) return "";
  return /[.!?]$/.test(text) ? text : `${text}.`;
}

export function isGoal(value: unknown): value is Goal {
  return (
    typeof value === "string" && (GOALS as readonly string[]).includes(value)
  );
}
