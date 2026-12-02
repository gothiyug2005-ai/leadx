import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { renderTemplate, type TemplateContact } from "@/lib/templates/render";
import { checkMessage } from "@/lib/writer/quality";
import type { Json } from "@/types/database";

import { scheduleSendTime } from "./timing";

export const FOLLOW_UP_DAYS = [3, 7] as const;

/**
 * After a first email is sent: open a sequence for this contact and, if the
 * campaign has follow-ups switched on, schedule the two follow-ups from the
 * campaign's follow-up templates. The user approved them by switching
 * follow-ups on before sending; they can still edit or cancel each one.
 * Any reply stops them.
 */
export async function startSequence(
  userId: string,
  messageId: string,
): Promise<{ sequenceId: string; scheduled: number }> {
  const service = createServiceClient();
  const { data: message } = await service
    .from("messages")
    .select(
      "id, contact_id, campaign_id, subject, sent_at, gmail_thread_id, is_sample, campaign:campaigns(follow_ups_enabled, follow_up_1_template, follow_up_2_template), contact:contacts(email, first_name, last_name, company, role, note, custom_fields)",
    )
    .eq("id", messageId)
    .eq("user_id", userId)
    .single();
  if (!message?.campaign || !message.contact)
    throw new Error("Message not found");

  // One live sequence per contact: a fresh first email replaces an older one.
  const { data: previous } = await service
    .from("sequences")
    .select("id")
    .eq("contact_id", message.contact_id)
    .eq("status", "active");
  for (const sequence of previous ?? [])
    await stopSequence(sequence.id, "manual");

  const followUps = message.campaign.follow_ups_enabled;
  const startedAt = message.sent_at ?? new Date().toISOString();
  const { data: sequence, error } = await service
    .from("sequences")
    .insert({
      user_id: userId,
      contact_id: message.contact_id,
      campaign_id: message.campaign_id,
      status: followUps ? "active" : "completed",
      gmail_thread_id: message.gmail_thread_id,
      started_at: startedAt,
      follow_up_days: [...FOLLOW_UP_DAYS],
    })
    .select("id")
    .single();
  if (error || !sequence)
    throw new Error(`Could not start the sequence: ${error?.message}`);

  await service
    .from("messages")
    .update({ sequence_id: sequence.id })
    .eq("id", messageId);
  if (message.gmail_thread_id) {
    await service
      .from("threads")
      .update({ sequence_id: sequence.id })
      .eq("user_id", userId)
      .eq("gmail_thread_id", message.gmail_thread_id);
  }
  if (!followUps) return { sequenceId: sequence.id, scheduled: 0 };

  const { data: profile } = await service
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .single();
  const timeZone = profile?.timezone ?? "UTC";
  const contact = message.contact as TemplateContact;
  const subject = message.subject
    ? `Re: ${message.subject.replace(/^re:\s*/i, "")}`
    : null;
  const templates = [
    message.campaign.follow_up_1_template,
    message.campaign.follow_up_2_template,
  ];
  const approvedAt = new Date().toISOString();

  let scheduled = 0;
  for (const [index, days] of FOLLOW_UP_DAYS.entries()) {
    const template = templates[index]?.trim();
    if (!template) continue;
    const { text, missing } = renderTemplate(template, contact);
    const body = text.trim();
    const quality = checkMessage({
      type: "follow_up",
      subject,
      body,
      sourceText: body,
      missing,
    });
    await service.from("messages").insert({
      user_id: userId,
      contact_id: message.contact_id,
      campaign_id: message.campaign_id,
      sequence_id: sequence.id,
      type: "follow_up",
      sequence_step: index + 1,
      subject,
      body,
      // A follow-up with a blank it could not fill waits as a draft for the user.
      status: missing.length ? "draft" : "scheduled",
      approved_at: missing.length ? null : approvedAt,
      scheduled_at: scheduleSendTime({
        from: new Date(startedAt),
        days,
        timeZone,
      }).toISOString(),
      quality: quality as unknown as NonNullable<Json>,
      missing_fields: missing,
      is_sample: message.is_sample,
    });
    scheduled += 1;
  }
  return { sequenceId: sequence.id, scheduled };
}

/** Stop a sequence and cancel anything it still had waiting to go out. */
export async function stopSequence(
  sequenceId: string,
  reason:
    "replied" | "opted_out" | "bounced" | "manual" | "suppressed" | "failed",
): Promise<void> {
  const service = createServiceClient();
  await service
    .from("sequences")
    .update({
      status: "stopped",
      stop_reason: reason,
      stopped_at: new Date().toISOString(),
    })
    .eq("id", sequenceId)
    .eq("status", "active");
  await service
    .from("messages")
    .update({ status: "cancelled" })
    .eq("sequence_id", sequenceId)
    .in("status", ["scheduled", "draft"]);
}
