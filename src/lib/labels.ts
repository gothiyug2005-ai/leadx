/** Plain-language labels for values stored in the database. */

export const CONTACT_STATUS_LABELS = {
  to_contact: "Not emailed yet",
  contacted: "Emailed",
  replied: "Replied",
  meeting: "Meeting booked",
  won: "Won",
  not_interested: "Not interested",
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
} as const;

export const CLASSIFICATION_LABELS = {
  interested: "Interested",
  referral: "Pointed you to someone",
  not_now: "Not right now",
  not_interested: "Not interested",
  opt_out: "Asked to stop",
} as const;

export const EMAIL_STATUS_LABELS = {
  draft: "Draft",
  scheduled: "Scheduled",
  sending: "Sending",
  sent: "Sent",
  failed: "Failed",
  cancelled: "Skipped",
} as const;

export function labelFor<T extends Record<string, string>>(
  labels: T,
  value: string | null | undefined,
): string {
  if (!value) return "";
  return (labels as Record<string, string>)[value] ?? value.replace(/_/g, " ");
}
