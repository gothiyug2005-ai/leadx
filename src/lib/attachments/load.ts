import "server-only";

import type { MimeAttachment } from "@/lib/gmail/mime";
import { createServiceClient } from "@/lib/supabase/server";

/** Download a campaign's files so they can go with a first email. */
export async function loadCampaignAttachments(
  userId: string,
  campaignId: string,
): Promise<MimeAttachment[]> {
  const service = createServiceClient();
  const { data: rows } = await service
    .from("campaign_attachments")
    .select("file_name, mime_type, storage_path")
    .eq("user_id", userId)
    .eq("campaign_id", campaignId)
    .order("created_at");
  const files: MimeAttachment[] = [];
  for (const row of rows ?? []) {
    const { data, error } = await service.storage
      .from("attachments")
      .download(row.storage_path);
    if (error || !data)
      throw new Error(
        `The attached file "${row.file_name}" could not be read.`,
      );
    files.push({
      fileName: row.file_name,
      mimeType: row.mime_type,
      content: Buffer.from(await data.arrayBuffer()),
    });
  }
  return files;
}
