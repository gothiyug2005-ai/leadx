/** What a campaign may attach to its first emails. Shared by the browser and server. */
export const ATTACHMENT_LIMITS = {
  maxFiles: 3,
  maxTotalBytes: 10 * 1024 * 1024,
} as const;

export const ATTACHMENT_TYPES: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "Word",
  "image/png": "Image",
  "image/jpeg": "Image",
};

export const ATTACHMENT_ACCEPT = ".pdf,.doc,.docx,.png,.jpg,.jpeg";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Why a new file can't be added, or null if it can. */
export function attachmentProblem(
  file: { name: string; type: string; size: number },
  existing: { size_bytes: number }[],
): string | null {
  if (!ATTACHMENT_TYPES[file.type])
    return "Only PDF, Word (.doc, .docx), PNG and JPG files can be attached.";
  if (existing.length >= ATTACHMENT_LIMITS.maxFiles)
    return `You can attach up to ${ATTACHMENT_LIMITS.maxFiles} files.`;
  const total = existing.reduce((sum, item) => sum + item.size_bytes, 0);
  if (file.size <= 0) return "That file is empty.";
  if (total + file.size > ATTACHMENT_LIMITS.maxTotalBytes)
    return `Files can add up to ${formatBytes(ATTACHMENT_LIMITS.maxTotalBytes)} in total.`;
  return null;
}

/** A safe storage name: the user's folder, the campaign, a random id, the extension. */
export function attachmentPath(
  userId: string,
  campaignId: string,
  id: string,
  fileName: string,
): string {
  const ext = /\.([a-z0-9]{1,5})$/i.exec(fileName)?.[1]?.toLowerCase() ?? "bin";
  return `${userId}/${campaignId}/${id}.${ext}`;
}
