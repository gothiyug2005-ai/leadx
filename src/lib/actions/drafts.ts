"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { campaignEmailPrompt } from "@/lib/ai/prompts";
import { runPrompt } from "@/lib/ai/run";
import { isGoal } from "@/lib/campaigns/goals";
import { getProfile, requireUser, type Profile } from "@/lib/auth";
import { getMailProvider } from "@/lib/providers/mail";
import { planSends } from "@/lib/sending/plan";
import { SendError, deliverMessage } from "@/lib/sending/send";
import { createClient } from "@/lib/supabase/server";
import { emailHtmlToText, sanitizeEmailHtml } from "@/lib/email/html";
import {
  renderHtmlTemplate,
  renderTemplate,
  type TemplateContact,
} from "@/lib/templates/render";
import { draftEditSchema } from "@/lib/validation/campaign";
import { uuidSchema } from "@/lib/validation/common";
import { TONES, type Tone } from "@/lib/validation/profile";
import { checkMessage, type QualityReport } from "@/lib/writer/quality";
import type { Json, Tables } from "@/types/database";

import { fail, failFrom, ok, type ActionResult } from "./result";

/** AI drafts are written in batches so one click never runs for minutes. */
const AI_BATCH = 25;
const CONTACT_FIELDS =
  "id, email, first_name, last_name, company, role, note, custom_fields, is_sample";

type Campaign = Tables<"campaigns">;
type ContactRow = TemplateContact & { id: string; is_sample: boolean };

function sourceText(
  profile: Profile | null,
  contact: TemplateContact,
  extra = "",
) {
  return [
    profile?.full_name,
    profile?.about,
    profile?.offer,
    ...(profile?.proof_points ?? []),
    profile?.link,
    contact.first_name,
    contact.last_name,
    contact.company,
    contact.role,
    contact.note,
    JSON.stringify(contact.custom_fields ?? {}),
    extra,
  ]
    .filter(Boolean)
    .join("\n");
}

async function writeOne(
  userId: string,
  campaign: Campaign,
  profile: Profile | null,
  contact: ContactRow,
) {
  const subjectTemplate = campaign.subject_template ?? "";
  const bodyTemplate = campaign.body_template ?? "";
  let subject: string;
  let body: string;
  let bodyHtml: string | null = null;
  let missing: string[] = [];
  let model: string | null = null;
  let promptId: string | null = null;
  let promptVersion: number | null = null;

  if (campaign.write_mode === "ai" && isGoal(campaign.goal)) {
    const tone: Tone = (TONES as readonly string[]).includes(
      profile?.tone ?? "",
    )
      ? (profile!.tone as Tone)
      : "warm";
    const result = await runPrompt(
      campaignEmailPrompt,
      {
        goal: campaign.goal,
        ask: campaign.ask,
        tone,
        sender: {
          name: profile?.full_name ?? null,
          about: profile?.about ?? null,
          offer: profile?.offer ?? null,
          proofPoints: profile?.proof_points ?? [],
          link: profile?.link ?? null,
        },
        contact,
        guide: { subject: subjectTemplate, body: bodyTemplate },
      },
      { userId },
    );
    subject = result.output.subject.trim();
    body = result.output.body.trim();
    model = result.model;
    promptId = result.promptId;
    promptVersion = result.promptVersion;
  } else {
    const renderedSubject = renderTemplate(subjectTemplate, contact);
    // Formatted email if there is one; otherwise the older plain-text template.
    const renderedBody = campaign.body_html_template
      ? (() => {
          const filled = renderHtmlTemplate(
            campaign.body_html_template,
            contact,
          );
          bodyHtml = sanitizeEmailHtml(filled.html);
          return { text: emailHtmlToText(bodyHtml), missing: filled.missing };
        })()
      : renderTemplate(bodyTemplate, contact);
    subject = renderedSubject.text.trim();
    body = renderedBody.text.trim();
    missing = [
      ...new Set([...renderedSubject.missing, ...renderedBody.missing]),
    ];
  }

  const quality = checkMessage({
    type: "initial",
    subject,
    body,
    sourceText: sourceText(profile, contact, bodyTemplate),
    missing,
  });
  return {
    subject,
    body,
    bodyHtml,
    missing,
    quality,
    model,
    promptId,
    promptVersion,
  };
}

function hasErrors(quality: unknown): boolean {
  const report = quality as QualityReport | null;
  return Boolean(report?.issues?.some((issue) => issue.severity === "error"));
}

const contactIdsSchema = z.array(uuidSchema).max(1000).optional();

/**
 * Write the first email for everyone in the campaign who does not have one
 * yet, or only for the people chosen. Template mode fills the blanks
 * instantly; AI mode writes a personal version for each person, in batches.
 */
export async function generateDrafts(
  campaignId: unknown,
  contactIds?: unknown,
): Promise<ActionResult<{ created: number; remaining: number }>> {
  try {
    const user = await requireUser();
    const id = uuidSchema.parse(campaignId);
    const only = contactIdsSchema.parse(contactIds);
    const supabase = await createClient();
    const [{ data: campaign }, profile] = await Promise.all([
      supabase.from("campaigns").select("*").eq("id", id).single(),
      getProfile(),
    ]);
    if (!campaign) return fail("That campaign no longer exists.");
    if (!campaign.body_template?.trim())
      return fail("Write and save the email first.");

    const [{ data: contacts }, { data: existing }] = await Promise.all([
      supabase
        .from("contacts")
        .select(CONTACT_FIELDS)
        .eq("campaign_id", id)
        .eq("do_not_contact", false)
        .not("status", "in", "(unsubscribed,bounced)")
        .order("created_at"),
      supabase
        .from("messages")
        .select("contact_id")
        .eq("campaign_id", id)
        .eq("type", "initial")
        .neq("status", "cancelled"),
    ]);
    const done = new Set((existing ?? []).map((row) => row.contact_id));
    const chosen = only ? new Set(only) : null;
    const todo = (contacts ?? []).filter(
      (contact) => !done.has(contact.id) && (!chosen || chosen.has(contact.id)),
    );
    const batch = campaign.write_mode === "ai" ? todo.slice(0, AI_BATCH) : todo;

    let created = 0;
    for (const contact of batch) {
      const draft = await writeOne(
        user.id,
        campaign,
        profile,
        contact as ContactRow,
      );
      const { error } = await supabase.from("messages").insert({
        contact_id: contact.id,
        campaign_id: id,
        type: "initial",
        subject: draft.subject,
        body: draft.body,
        body_html: draft.bodyHtml,
        missing_fields: draft.missing,
        quality: draft.quality as unknown as NonNullable<Json>,
        model: draft.model,
        prompt_id: draft.promptId,
        prompt_version: draft.promptVersion,
        is_sample: contact.is_sample,
      });
      if (!error) created += 1;
    }
    refresh();
    return ok({ created, remaining: todo.length - batch.length });
  } catch (error) {
    return failFrom(error);
  }
}

/** Throw away every unsent draft so they can be written again from the new email. */
export async function discardDrafts(
  campaignId: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    await supabase
      .from("messages")
      .delete()
      .eq("campaign_id", uuidSchema.parse(campaignId))
      .eq("type", "initial")
      .eq("status", "draft");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Edit one draft. Editing clears its approval so the user looks again. */
export async function updateDraft(
  messageId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(messageId);
    const parsed = draftEditSchema.parse(values);
    const supabase = await createClient();
    const profile = await getProfile();
    const { data: message } = await supabase
      .from("messages")
      .select(`type, contact:contacts(${CONTACT_FIELDS})`)
      .eq("id", id)
      .single();
    if (!message?.contact) return fail("That email no longer exists.");
    const bodyHtml = parsed.body_html
      ? sanitizeEmailHtml(parsed.body_html)
      : null;
    const body = bodyHtml ? emailHtmlToText(bodyHtml) : parsed.body;
    if (!body.trim()) return fail("The email is empty.");
    const quality = checkMessage({
      type: message.type === "follow_up" ? "follow_up" : "initial",
      subject: parsed.subject,
      body,
      sourceText: sourceText(profile, message.contact as ContactRow),
    });
    const { data, error } = await supabase
      .from("messages")
      .update({
        subject: parsed.subject,
        body,
        body_html: bodyHtml,
        missing_fields: [],
        quality: quality as unknown as NonNullable<Json>,
        approved_at: null,
      })
      .eq("id", id)
      .eq("status", "draft")
      .select("id");
    if (error || !data?.length)
      return fail("This email was already sent and can't be edited.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Write one person's email again (new AI version, or the template re-filled). */
export async function redoDraft(messageId: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const id = uuidSchema.parse(messageId);
    const supabase = await createClient();
    const { data: message } = await supabase
      .from("messages")
      .select(
        `id, status, campaign:campaigns(*), contact:contacts(${CONTACT_FIELDS})`,
      )
      .eq("id", id)
      .single();
    if (!message?.campaign || !message.contact || message.status !== "draft")
      return fail("This email can't be rewritten.");
    const draft = await writeOne(
      user.id,
      message.campaign,
      await getProfile(),
      message.contact as ContactRow,
    );
    await supabase
      .from("messages")
      .update({
        subject: draft.subject,
        body: draft.body,
        body_html: draft.bodyHtml,
        missing_fields: draft.missing,
        quality: draft.quality as unknown as NonNullable<Json>,
        model: draft.model,
        approved_at: null,
      })
      .eq("id", id);
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

const idsSchema = z.array(uuidSchema).min(1).max(1000);

/** Approve drafts for sending. Drafts with a problem that would embarrass the sender are refused. */
export async function approveDrafts(
  messageIds: unknown,
  approved = true,
): Promise<ActionResult<{ approved: number; blocked: number }>> {
  try {
    await requireUser();
    const ids = idsSchema.parse(messageIds);
    const supabase = await createClient();
    const { data: drafts } = await supabase
      .from("messages")
      .select("id, quality")
      .in("id", ids)
      .eq("status", "draft");
    const ok_ids = (drafts ?? [])
      .filter((draft) => !approved || !hasErrors(draft.quality))
      .map((draft) => draft.id);
    if (ok_ids.length) {
      await supabase
        .from("messages")
        .update({ approved_at: approved ? new Date().toISOString() : null })
        .in("id", ok_ids);
    }
    // No page reload: the Review list already shows the tick, so this stays instant.
    return ok({
      approved: ok_ids.length,
      blocked: (drafts?.length ?? 0) - ok_ids.length,
    });
  } catch (error) {
    return failFrom(error);
  }
}

/** Leave someone out of this send. Their draft is cancelled. */
export async function skipDraft(messageId: unknown): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    await supabase
      .from("messages")
      .update({ status: "cancelled", approved_at: null })
      .eq("id", uuidSchema.parse(messageId))
      .eq("status", "draft");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

export interface SendSummary {
  queued: number;
  sentNow: number;
  today: number;
  later: number;
  simulated: boolean;
  /** Real contacts left waiting because Gmail is not connected. */
  waitingForGmail: number;
  firstError: string | null;
}

/**
 * Send every approved draft in the campaign. Today's allowance goes out now,
 * a few minutes apart; the rest is scheduled for the next weekday mornings.
 * The first email is sent straight away so the user sees it work.
 * Without Gmail, only sample contacts can be emailed: those sends are
 * simulated all at once, and real contacts stay approved until Gmail is
 * connected.
 */
export async function sendApproved(
  campaignId: unknown,
  selectedIds?: unknown,
): Promise<ActionResult<SendSummary>> {
  try {
    const user = await requireUser();
    const id = uuidSchema.parse(campaignId);
    const supabase = await createClient();
    // Save exactly what is ticked on screen, so a tick still being saved in
    // the background can't be missed.
    if (selectedIds !== undefined) {
      const ids = z.array(uuidSchema).max(1000).parse(selectedIds);
      const stamp = new Date().toISOString();
      await supabase
        .from("messages")
        .update({ approved_at: null })
        .eq("campaign_id", id)
        .eq("type", "initial")
        .eq("status", "draft")
        .not("approved_at", "is", null);
      if (ids.length)
        await supabase
          .from("messages")
          .update({ approved_at: stamp })
          .eq("campaign_id", id)
          .eq("status", "draft")
          .in("id", ids);
    }
    const { data: approved } = await supabase
      .from("messages")
      .select("id, quality, contact:contacts(is_sample)")
      .eq("campaign_id", id)
      .eq("type", "initial")
      .eq("status", "draft")
      .not("approved_at", "is", null)
      .order("created_at");
    const approvedOk = (approved ?? []).filter(
      (draft) => !hasErrors(draft.quality),
    );
    if (!approvedOk.length) return fail("Approve at least one email first.");

    const provider = await getMailProvider(user.id);
    const simulated = provider.name === "mock";
    const ready = simulated
      ? approvedOk.filter((draft) => draft.contact?.is_sample)
      : approvedOk;
    const waitingForGmail = approvedOk.length - ready.length;
    if (!ready.length)
      return fail(
        "Connect Gmail in Settings to send these emails. Until then, only sample people can be emailed (simulated).",
      );

    const [profile, { data: allowance }] = await Promise.all([
      getProfile(),
      supabase.rpc("sends_remaining_today"),
    ]);
    const remaining =
      (allowance as { remaining?: number } | null)?.remaining ?? 0;
    const now = new Date();
    const plan = planSends({
      ids: ready.map((draft) => draft.id),
      remainingToday: remaining,
      dailyCap: profile?.daily_send_cap ?? 20,
      now,
      timeZone: profile?.timezone ?? "UTC",
    });
    for (const item of plan) {
      await supabase
        .from("messages")
        .update({ status: "scheduled", scheduled_at: item.at.toISOString() })
        .eq("id", item.id)
        .eq("status", "draft");
    }
    await supabase.from("campaigns").update({ status: "active" }).eq("id", id);

    let sentNow = 0;
    let firstError: string | null = null;
    // Real email: send the first now, the scheduler spaces out the rest.
    // Simulated email: nothing real goes out, so all of today's go at once.
    const immediate = plan.filter((item) =>
      simulated
        ? item.at.getTime() < now.getTime() + 24 * 3_600_000
        : item === plan[0] && item.at.getTime() <= now.getTime(),
    );
    for (const item of immediate) {
      try {
        await deliverMessage(user.id, item.id, { provider });
        sentNow += 1;
      } catch (error) {
        firstError ??=
          error instanceof SendError ? error.message : "An email failed.";
        if (!simulated) break;
      }
    }
    const today = plan.filter(
      (item) => item.at.getTime() < now.getTime() + 24 * 3_600_000,
    ).length;
    refresh();
    return ok({
      queued: plan.length,
      sentNow,
      today: Math.min(today, remaining),
      later: plan.length - Math.min(today, remaining),
      simulated,
      waitingForGmail,
      firstError,
    });
  } catch (error) {
    return failFrom(error);
  }
}

/** Pause: put everything scheduled in this campaign back to approved drafts. */
export async function pauseSending(campaignId: unknown): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const supabase = await createClient();
    await supabase
      .from("messages")
      .update({ status: "draft", scheduled_at: null })
      .eq("campaign_id", id)
      .eq("type", "initial")
      .eq("status", "scheduled");
    await supabase.from("campaigns").update({ status: "paused" }).eq("id", id);
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}
