"use server";

import { randomUUID } from "node:crypto";

import { refresh } from "next/cache";
import { z } from "zod";

import {
  ATTACHMENT_TYPES,
  attachmentPath,
  attachmentProblem,
} from "@/lib/attachments/rules";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { uuidSchema } from "@/lib/validation/common";

import { fail, failFrom, ok, type ActionResult } from "./result";

const fileSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.string().max(120),
  size: z.number().int().positive(),
});

/**
 * Step 1 of adding a file: check it fits and return where the browser should
 * upload it (the user's own private folder). The file goes straight from the
 * browser to private storage, so large files don't pass through the server.
 */
export async function prepareAttachment(
  campaignId: unknown,
  file: unknown,
): Promise<ActionResult<{ id: string; path: string }>> {
  try {
    const user = await requireUser();
    const id = uuidSchema.parse(campaignId);
    const parsed = fileSchema.parse(file);
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("campaign_attachments")
      .select("size_bytes")
      .eq("campaign_id", id);
    const problem = attachmentProblem(parsed, existing ?? []);
    if (problem) return fail(problem);
    const fileId = randomUUID();
    return ok({
      id: fileId,
      path: attachmentPath(user.id, id, fileId, parsed.name),
    });
  } catch (error) {
    return failFrom(error);
  }
}

/** Step 2: after the upload, record the file against the campaign. */
export async function addAttachment(
  campaignId: unknown,
  values: unknown,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const id = uuidSchema.parse(campaignId);
    const parsed = fileSchema
      .extend({ id: uuidSchema, path: z.string().max(300) })
      .parse(values);
    if (parsed.path !== attachmentPath(user.id, id, parsed.id, parsed.name))
      return fail("That upload doesn't match this campaign.");
    const supabase = await createClient();
    const { data: existing } = await supabase
      .from("campaign_attachments")
      .select("size_bytes")
      .eq("campaign_id", id);
    const problem = attachmentProblem(parsed, existing ?? []);
    if (problem || !ATTACHMENT_TYPES[parsed.type]) {
      await supabase.storage.from("attachments").remove([parsed.path]);
      return fail(problem ?? "That kind of file can't be attached.");
    }
    const { error } = await supabase.from("campaign_attachments").insert({
      id: parsed.id,
      user_id: user.id,
      campaign_id: id,
      file_name: parsed.name,
      mime_type: parsed.type,
      size_bytes: parsed.size,
      storage_path: parsed.path,
    });
    if (error) {
      await supabase.storage.from("attachments").remove([parsed.path]);
      return fail("Could not attach the file.");
    }
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}

export async function removeAttachment(
  attachmentId: unknown,
): Promise<ActionResult> {
  try {
    await requireUser();
    const supabase = await createClient();
    const { data } = await supabase
      .from("campaign_attachments")
      .delete()
      .eq("id", uuidSchema.parse(attachmentId))
      .select("storage_path");
    if (data?.[0])
      await supabase.storage.from("attachments").remove([data[0].storage_path]);
    refresh();
    return ok(undefined);
  } catch (error) {
    return failFrom(error);
  }
}
