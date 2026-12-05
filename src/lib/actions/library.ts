"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { requireUser, getProfile } from "@/lib/auth";
import { GOAL_PRESETS, fillSender, isGoal } from "@/lib/campaigns/goals";
import {
  emailHtmlToText,
  sanitizeEmailHtml,
  textToEmailHtml,
} from "@/lib/email/html";
import { createClient } from "@/lib/supabase/server";
import { savedTemplateSchema } from "@/lib/validation/campaign";
import { uuidSchema } from "@/lib/validation/common";

import { fail, failFrom, ok, type ActionResult } from "./result";

/** Save an email to reuse in other campaigns. */
export async function saveTemplate(
  values: unknown,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    const parsed = savedTemplateSchema.parse(values);
    const html = sanitizeEmailHtml(parsed.body_html);
    if (!emailHtmlToText(html)) return fail("The email is empty.");
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("email_templates")
      .insert({
        user_id: user.id,
        name: parsed.name,
        subject: parsed.subject,
        body_html: html,
        follow_up_1: parsed.follow_up_1 || null,
        follow_up_2: parsed.follow_up_2 || null,
      })
      .select("id")
      .single();
    if (error || !data) return fail("Could not save the email.");
    refresh();
    return ok({ id: data.id });
  } catch (error) {
    return failFrom(error);
  }
}

export async function deleteTemplate(
  templateId: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    await supabase
      .from("email_templates")
      .delete()
      .eq("id", uuidSchema.parse(templateId));
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

const sourceSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("template"), id: uuidSchema }),
  z.object({ kind: z.literal("campaign"), id: uuidSchema }),
  z.object({ kind: z.literal("starter") }),
]);

/**
 * Replace a campaign's email with a saved one, another campaign's, or the
 * goal's starter email. Drafts already written are not touched.
 */
export async function applyEmailFrom(
  campaignId: unknown,
  source: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const id = uuidSchema.parse(campaignId);
    const from = sourceSchema.parse(source);
    const supabase = await createClient();
    const { data: campaign } = await supabase
      .from("campaigns")
      .select("goal, ask")
      .eq("id", id)
      .single();
    if (!campaign) return fail("That campaign no longer exists.");

    let email: {
      subject: string;
      html: string;
      followUp1: string | null;
      followUp2: string | null;
    } | null = null;

    if (from.kind === "template") {
      const { data } = await supabase
        .from("email_templates")
        .select("subject, body_html, follow_up_1, follow_up_2")
        .eq("id", from.id)
        .single();
      if (data)
        email = {
          subject: data.subject,
          html: data.body_html,
          followUp1: data.follow_up_1,
          followUp2: data.follow_up_2,
        };
    } else if (from.kind === "campaign") {
      const { data } = await supabase
        .from("campaigns")
        .select(
          "subject_template, body_template, body_html_template, follow_up_1_template, follow_up_2_template",
        )
        .eq("id", from.id)
        .single();
      if (data)
        email = {
          subject: data.subject_template ?? "",
          html:
            data.body_html_template ??
            textToEmailHtml(data.body_template ?? ""),
          followUp1: data.follow_up_1_template,
          followUp2: data.follow_up_2_template,
        };
    } else if (isGoal(campaign.goal)) {
      const profile = await getProfile();
      const preset = GOAL_PRESETS[campaign.goal];
      const sender = {
        name: profile?.full_name?.split(" ")[0] ?? null,
        about: profile?.about ?? null,
        offer: profile?.offer ?? null,
      };
      email = {
        subject: preset.subject,
        html: textToEmailHtml(fillSender(preset.body, sender, campaign.ask)),
        followUp1: fillSender(preset.followUp1, sender, campaign.ask),
        followUp2: fillSender(preset.followUp2, sender, campaign.ask),
      };
    }
    if (!email) return fail("That email no longer exists.");

    const html = sanitizeEmailHtml(email.html);
    const { error } = await supabase
      .from("campaigns")
      .update({
        subject_template: email.subject,
        body_html_template: html,
        body_template: emailHtmlToText(html),
        follow_up_1_template: email.followUp1,
        follow_up_2_template: email.followUp2,
      })
      .eq("id", id);
    if (error) return fail("Could not use that email.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}
