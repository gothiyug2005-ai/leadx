"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { GOAL_PRESETS, fillSender } from "@/lib/campaigns/goals";
import { getProfile, requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import {
  emailTemplateSchema,
  newCampaignSchema,
} from "@/lib/validation/campaign";
import { uuidSchema } from "@/lib/validation/common";
import {
  emailHtmlToText,
  sanitizeEmailHtml,
  textToEmailHtml,
} from "@/lib/email/html";

import { fail, failFrom, ok, type ActionResult } from "./result";

/**
 * Start a campaign. Its email starts from the goal's preset, already filled
 * with the sender's own details and the ask, so the user edits rather than
 * writes from scratch.
 */
export async function createCampaign(values: unknown): Promise<ActionResult> {
  let id: string | null = null;
  try {
    await requireUser();
    const parsed = newCampaignSchema.parse(values);
    const profile = await getProfile();
    const preset = GOAL_PRESETS[parsed.goal];
    const sender = {
      name: profile?.full_name?.split(" ")[0] ?? null,
      about: profile?.about ?? null,
      offer: profile?.offer ?? null,
    };
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("campaigns")
      .insert({
        name: parsed.name,
        goal: parsed.goal,
        ask: parsed.ask,
        subject_template: preset.subject,
        body_template: fillSender(preset.body, sender, parsed.ask),
        body_html_template: textToEmailHtml(
          fillSender(preset.body, sender, parsed.ask),
        ),
        follow_up_1_template: fillSender(preset.followUp1, sender, parsed.ask),
        follow_up_2_template: fillSender(preset.followUp2, sender, parsed.ask),
      })
      .select("id")
      .single();
    if (error || !data) return fail("Could not create the campaign.");
    id = data.id;
  } catch (error) {
    return failFrom(error);
  }
  revalidatePath("/campaigns");
  redirect(`/campaigns/${id}/people`);
}

export async function updateCampaignBasics(
  campaignId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = newCampaignSchema.parse(values);
    const supabase = await createClient();
    const { error } = await supabase
      .from("campaigns")
      .update({ name: parsed.name, goal: parsed.goal, ask: parsed.ask })
      .eq("id", uuidSchema.parse(campaignId));
    if (error) return fail("Could not save the campaign.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Save the email template, the writing mode and the follow-up settings. */
export async function saveEmailTemplate(
  campaignId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const parsed = emailTemplateSchema.parse(values);
    // A formatted email is cleaned here, and its text version kept beside it.
    const html = parsed.body_html_template
      ? sanitizeEmailHtml(parsed.body_html_template)
      : null;
    const text = html ? emailHtmlToText(html) : parsed.body_template;
    if (html && text.length < 20)
      return fail("Write the email (at least a couple of sentences).");
    const supabase = await createClient();
    const { error } = await supabase
      .from("campaigns")
      .update({
        write_mode: parsed.write_mode,
        subject_template: parsed.subject_template,
        body_template: text,
        ...(html ? { body_html_template: html } : {}),
        follow_ups_enabled: parsed.follow_ups_enabled,
        follow_up_1_template: parsed.follow_up_1_template || null,
        follow_up_2_template: parsed.follow_up_2_template || null,
      })
      .eq("id", uuidSchema.parse(campaignId));
    if (error) return fail("Could not save the email.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

/** Delete a campaign and everything in it. Emails already sent stay in Gmail. */
export async function deleteCampaign(campaignId: unknown): Promise<void> {
  await requireUser();
  const id = uuidSchema.parse(campaignId);
  const supabase = await createClient();
  // Remove its files from storage too; the database rows go with the campaign.
  const { data: files } = await supabase
    .from("campaign_attachments")
    .select("storage_path")
    .eq("campaign_id", id);
  if (files?.length)
    await supabase.storage
      .from("attachments")
      .remove(files.map((file) => file.storage_path));
  await supabase.from("campaigns").delete().eq("id", id);
  revalidatePath("/campaigns");
  redirect("/campaigns");
}
