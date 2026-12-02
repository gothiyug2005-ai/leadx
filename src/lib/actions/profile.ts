"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendingLimitSchema, setupSchema } from "@/lib/validation/profile";

import { fail, failFrom, ok, type ActionResult } from "./result";

/** Save the setup answers: who you are, what you want, how you sound. */
export async function saveSetup(
  values: unknown,
  options: { finish?: boolean } = {},
): Promise<ActionResult> {
  let saved = false;
  try {
    const user = await requireUser();
    const parsed = setupSchema.parse(values);
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        goal: parsed.goal,
        full_name: parsed.full_name,
        about: parsed.about,
        offer: parsed.offer,
        proof_points: parsed.proof_points,
        link: parsed.link,
        tone: parsed.tone,
        timezone: parsed.timezone,
        ...(options.finish
          ? { onboarding_completed_at: new Date().toISOString() }
          : {}),
      })
      .eq("id", user.id);
    if (error) return fail("Could not save your details. Please try again.");
    saved = true;
  } catch (error) {
    return failFrom(error);
  }
  if (saved && options.finish) redirect("/campaigns/new");
  refresh();
  return ok(undefined);
}

export async function saveSendingLimit(value: unknown): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const cap = sendingLimitSchema.parse(value);
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ daily_send_cap: cap })
      .eq("id", user.id);
    if (error) return fail("Could not save your sending limit.");
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}
