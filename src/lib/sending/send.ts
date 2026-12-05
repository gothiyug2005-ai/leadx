import "server-only";

import { loadCampaignAttachments } from "@/lib/attachments/load";
import { emailDocument } from "@/lib/email/html";
import { markConnectionError } from "@/lib/gmail/connection";
import {
  MailError,
  getMailProvider,
  type MailProvider,
} from "@/lib/providers/mail";
import { recordOutbound } from "@/lib/sequences/outbound";
import { startSequence } from "@/lib/sequences/start";
import { createClient, createServiceClient } from "@/lib/supabase/server";

export class SendError extends Error {
  constructor(
    readonly reason: string,
    message: string,
  ) {
    super(message);
    this.name = "SendError";
  }
}

/** Why the send gate refused, in words the user can act on. */
export function refusalMessage(
  reason: string,
  details: { cap?: number } = {},
): string {
  switch (reason) {
    case "daily_cap_reached":
      return `You have reached today's limit of ${details.cap ?? "your"} outreach emails. It resets at midnight your time.`;
    case "suppressed":
      return "This address is on your do-not-email list, so LeadX will not send to it.";
    case "do_not_contact":
      return "This person asked not to be emailed, or their address bounced.";
    case "sample_data":
      return "This is a sample contact, so only a simulated send is possible.";
    case "missing_email":
      return "There is no email address for this person.";
    case "contact_not_found":
      return "This person is no longer in the campaign.";
    case "already_sent":
      return "This message has already been sent.";
    case "not_approved":
    case "not_queued":
      return "This message has not been approved for sending.";
    case "empty_body":
      return "The message is empty.";
    default:
      return "LeadX could not send this message.";
  }
}

interface ClaimResult {
  allowed: boolean;
  reason?: string;
  event_id?: string;
  to_email?: string;
  cap?: number;
}

export interface DeliveryResult {
  simulated: boolean;
  to: string;
  threadId: string | null;
}

/**
 * Send one approved, queued message. Every rule (approval, daily cap, opt-outs,
 * bounced addresses, sample data) is checked by the database's send gate first;
 * this function only talks to the mail provider after the gate says yes.
 * After a first email goes out, its follow-ups are scheduled.
 */
export async function deliverMessage(
  userId: string,
  messageId: string,
  options: { provider?: MailProvider; replyTo?: string | null } = {},
): Promise<DeliveryResult> {
  const service = createServiceClient();
  const provider = options.provider ?? (await getMailProvider(userId));

  const { data: message } = await service
    .from("messages")
    .select(
      "id, contact_id, campaign_id, subject, body, body_html, type, gmail_thread_id, sequence_id",
    )
    .eq("id", messageId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!message)
    throw new SendError("message_not_found", "That message no longer exists.");

  // Files go with first emails only. Read them before claiming a send slot,
  // so a missing file does not use up today's limit.
  let attachments: Awaited<ReturnType<typeof loadCampaignAttachments>> = [];
  if (message.type === "initial" && provider.name === "gmail") {
    try {
      attachments = await loadCampaignAttachments(userId, message.campaign_id);
    } catch (error) {
      throw new SendError(
        "attachment_missing",
        error instanceof Error ? error.message : "An attached file is missing.",
      );
    }
  }

  const { data: claimData, error: claimError } = await service.rpc(
    "claim_send_slot",
    {
      p_user_id: userId,
      p_message_id: messageId,
      p_provider: provider.name,
      p_reply_to_email: options.replyTo ?? undefined,
    },
  );
  if (claimError)
    throw new SendError(
      "gate_error",
      "LeadX could not check this send. Please try again.",
    );
  const claim = claimData as unknown as ClaimResult;
  if (!claim.allowed || !claim.event_id || !claim.to_email) {
    throw new SendError(
      claim.reason ?? "refused",
      refusalMessage(claim.reason ?? "refused", { cap: claim.cap }),
    );
  }

  const { data: profile } = await service
    .from("profiles")
    .select("full_name")
    .eq("id", userId)
    .maybeSingle();

  // A follow-up continues the thread of the first email.
  let inReplyTo: string | null = null;
  let threadId: string | null = message.gmail_thread_id;
  if (message.sequence_id && !threadId) {
    const { data: first } = await service
      .from("messages")
      .select("gmail_thread_id, rfc_message_id")
      .eq("sequence_id", message.sequence_id)
      .eq("status", "sent")
      .order("sent_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    threadId = first?.gmail_thread_id ?? null;
    inReplyTo = first?.rfc_message_id ?? null;
  }

  try {
    const sent = await provider.send({
      to: claim.to_email,
      subject: message.subject ?? "",
      body: message.body,
      html: message.body_html ? emailDocument(message.body_html) : null,
      attachments,
      fromName: profile?.full_name ?? null,
      threadId,
      inReplyTo,
    });

    const now = new Date().toISOString();
    await service
      .from("send_events")
      .update({ status: "sent" })
      .eq("id", claim.event_id);
    await service
      .from("messages")
      .update({
        status: "sent",
        sent_at: now,
        error: null,
        gmail_message_id: sent.messageId,
        gmail_thread_id: sent.threadId,
        rfc_message_id: sent.rfcMessageId,
      })
      .eq("id", messageId);

    const { data: contact } = await service
      .from("contacts")
      .select("status, is_sample")
      .eq("id", message.contact_id)
      .maybeSingle();

    // Keep the conversation thread in step, so replies and reply sync can find it.
    await recordOutbound(service, {
      userId,
      contactId: message.contact_id,
      messageId,
      sequenceId: message.sequence_id,
      gmailThreadId: sent.threadId,
      gmailMessageId: sent.messageId,
      subject: message.subject,
      body: message.body,
      to: claim.to_email,
      from: provider.fromAddress,
      isSample: Boolean(contact?.is_sample),
    });
    if (contact?.status === "to_contact") {
      await service
        .from("contacts")
        .update({ status: "contacted" })
        .eq("id", message.contact_id);
    }
    if (message.type === "initial") {
      try {
        await startSequence(userId, messageId);
      } catch (error) {
        console.error("Could not schedule follow-ups", error);
      }
    }

    return {
      simulated: provider.name === "mock",
      to: claim.to_email,
      threadId: sent.threadId,
    };
  } catch (error) {
    const text =
      error instanceof MailError
        ? error.message
        : "Sending failed. Please try again.";
    await service
      .from("send_events")
      .update({ status: "failed", error: text.slice(0, 300) })
      .eq("id", claim.event_id);
    await service
      .from("messages")
      .update({ status: "failed", error: text.slice(0, 300) })
      .eq("id", messageId);
    if (error instanceof MailError && error.code === "auth")
      await markConnectionError(userId, text);
    throw new SendError(
      error instanceof MailError ? error.code : "send_failed",
      text,
    );
  }
}

/** Put a refused message back into the user's hands as a draft. */
export async function returnToDraft(messageId: string): Promise<void> {
  const supabase = await createClient();
  await supabase
    .from("messages")
    .update({ status: "draft", approved_at: null, scheduled_at: null })
    .eq("id", messageId);
}
