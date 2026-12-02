import "server-only";

import { runPrompt } from "@/lib/ai/run";
import { classifyReplyPrompt } from "@/lib/ai/prompts";
import type { ReplyClassification } from "@/lib/ai/schemas/reply";
import { stopSequence } from "@/lib/sequences/start";
import { createServiceClient } from "@/lib/supabase/server";

import type { InboundKind } from "./parse";

export interface InboundMessage {
  userId: string;
  threadId: string;
  gmailMessageId: string;
  fromEmail: string | null;
  fromName: string | null;
  subject: string | null;
  text: string;
  sentAt: Date;
  kind: InboundKind;
  bouncedEmail?: string | null;
}

const REPLIED_OR_LATER = new Set(["replied", "meeting", "won"]);

type Service = ReturnType<typeof createServiceClient>;

async function suppress(
  service: Service,
  userId: string,
  emails: (string | null | undefined)[],
  reason: "opt_out" | "bounce",
) {
  const unique = [
    ...new Set(
      emails
        .map((email) => email?.trim().toLowerCase())
        .filter((email): email is string => Boolean(email)),
    ),
  ];
  for (const email of unique) {
    await service
      .from("suppressions")
      .upsert(
        { user_id: userId, email, reason },
        { onConflict: "user_id,email", ignoreDuplicates: true },
      );
  }
}

/** Cancel anything still waiting to go to this contact. */
async function cancelPending(service: Service, contactId: string) {
  await service
    .from("messages")
    .update({ status: "cancelled" })
    .eq("contact_id", contactId)
    .in("status", ["draft", "scheduled"]);
}

/**
 * Record one incoming message and react to it. Safe to call twice for the same
 * Gmail message: the second call is a no-op.
 *   - human reply: stop follow-ups, mark the contact "Replied", sort it and suggest a response
 *   - opt-out: also add the address to the never-email list and mark the contact unsubscribed
 *   - bounce: mark the contact bounced, never email that address again, stop the sequence
 *   - auto-reply (out of office): recorded only; follow-ups continue
 */
export async function handleInbound(
  input: InboundMessage,
): Promise<{ recorded: boolean; classification?: string }> {
  const service = createServiceClient();
  const { data: thread } = await service
    .from("threads")
    .select(
      "id, contact_id, sequence_id, contact:contacts(id, first_name, email, status, company, campaign:campaigns(ask))",
    )
    .eq("id", input.threadId)
    .eq("user_id", input.userId)
    .maybeSingle();
  if (!thread?.contact) return { recorded: false };
  const contact = thread.contact;

  const snippet = input.text.replace(/\s+/g, " ").slice(0, 160);
  const { data: inserted } = await service
    .from("thread_messages")
    .upsert(
      {
        user_id: input.userId,
        thread_id: thread.id,
        gmail_message_id: input.gmailMessageId,
        direction: "inbound",
        kind: input.kind,
        from_email: input.fromEmail,
        from_name: input.fromName,
        subject: input.subject,
        body_text: input.text,
        snippet,
        sent_at: input.sentAt.toISOString(),
      },
      { onConflict: "user_id,gmail_message_id", ignoreDuplicates: true },
    )
    .select("id");
  if (!inserted?.length) return { recorded: false };

  await service
    .from("threads")
    .update({ last_message_at: input.sentAt.toISOString(), snippet })
    .eq("id", thread.id);

  if (input.kind === "auto_reply") return { recorded: true };

  if (input.kind === "bounce") {
    await suppress(
      service,
      input.userId,
      [input.bouncedEmail ?? contact.email],
      "bounce",
    );
    await service
      .from("contacts")
      .update({ status: "bounced" })
      .eq("id", contact.id);
    if (thread.sequence_id) await stopSequence(thread.sequence_id, "bounced");
    await cancelPending(service, contact.id);
    return { recorded: true };
  }

  // A real reply.
  if (thread.sequence_id) await stopSequence(thread.sequence_id, "replied");
  if (!REPLIED_OR_LATER.has(contact.status)) {
    await service
      .from("contacts")
      .update({ status: "replied" })
      .eq("id", contact.id);
  }

  const [{ data: lastOutbound }, { data: profile }] = await Promise.all([
    service
      .from("thread_messages")
      .select("body_text")
      .eq("thread_id", thread.id)
      .eq("direction", "outbound")
      .order("sent_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    service
      .from("profiles")
      .select("full_name")
      .eq("id", input.userId)
      .single(),
  ]);

  let classification: ReplyClassification | null = null;
  try {
    const result = await runPrompt(
      classifyReplyPrompt,
      {
        senderFirstName: profile?.full_name?.split(" ")[0] ?? "Me",
        recipientFirstName: contact.first_name ?? "there",
        company: contact.company,
        ask: contact.campaign?.ask ?? null,
        ourEmail: lastOutbound?.body_text ?? "",
        theirReply: input.text.slice(0, 6000),
      },
      { userId: input.userId },
    );
    classification = result.output;
  } catch (error) {
    console.error("Reply classification failed", error);
  }

  const kind = classification?.classification;
  const isOptOut = kind === "opt_out";
  await service
    .from("threads")
    .update({
      last_inbound_at: input.sentAt.toISOString(),
      needs_attention: !isOptOut,
      handled_at: isOptOut ? new Date().toISOString() : null,
      classification: kind ?? null,
      classification_reason: classification?.reason ?? null,
      suggested_reply: classification?.suggested_reply || null,
      classified_at: classification ? new Date().toISOString() : null,
    })
    .eq("id", thread.id);

  if (isOptOut) {
    await suppress(
      service,
      input.userId,
      [input.fromEmail, contact.email],
      "opt_out",
    );
    await service
      .from("contacts")
      .update({ status: "unsubscribed", do_not_contact: true })
      .eq("id", contact.id);
    await cancelPending(service, contact.id);
  } else if (kind === "not_interested") {
    await service
      .from("contacts")
      .update({ status: "not_interested" })
      .eq("id", contact.id);
  }

  return { recorded: true, classification: kind };
}
