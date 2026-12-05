"use client";

import { FileText, ImageIcon, Loader2, Paperclip, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  addAttachment,
  prepareAttachment,
  removeAttachment,
} from "@/lib/actions/attachments";
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_LIMITS,
  attachmentProblem,
  formatBytes,
} from "@/lib/attachments/rules";
import { createClient } from "@/lib/supabase/client";

export interface AttachmentItem {
  id: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
}

/** Files sent with every first email in the campaign (not with follow-ups). */
export function AttachmentsPanel({
  campaignId,
  attachments,
}: {
  campaignId: string;
  attachments: AttachmentItem[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  function upload(file: File) {
    // Some systems report Word files without a type; go by the extension.
    const type =
      file.type ||
      (/\.docx$/i.test(file.name)
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : /\.doc$/i.test(file.name)
          ? "application/msword"
          : "");
    const info = { name: file.name, type, size: file.size };
    const problem = attachmentProblem(info, attachments);
    if (problem) return void toast.error(problem);
    startTransition(async () => {
      setStatus(`Uploading ${file.name}…`);
      try {
        const prepared = await prepareAttachment(campaignId, info);
        if (!prepared.ok) return void toast.error(prepared.error);
        const { error } = await createClient()
          .storage.from("attachments")
          .upload(prepared.data.path, file, {
            contentType: type,
            upsert: false,
          });
        if (error)
          return void toast.error("The upload failed. Please try again.");
        const added = await addAttachment(campaignId, {
          ...info,
          ...prepared.data,
        });
        if (!added.ok) return void toast.error(added.error);
        toast.success(`${file.name} attached`);
      } finally {
        setStatus(null);
        if (input.current) input.current.value = "";
      }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const result = await removeAttachment(id);
      if (!result.ok) toast.error(result.error);
    });
  }

  const total = attachments.reduce((sum, item) => sum + item.size_bytes, 0);
  const full = attachments.length >= ATTACHMENT_LIMITS.maxFiles;

  return (
    <div className="bg-card flex flex-col gap-3 rounded-3xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="flex flex-col">
          <span className="text-sm font-semibold">Attachments</span>
          <span className="text-muted-foreground text-xs">
            Sent with every first email, not with follow-ups. PDF, Word or
            image, up to {ATTACHMENT_LIMITS.maxFiles} files and{" "}
            {formatBytes(ATTACHMENT_LIMITS.maxTotalBytes)}.
          </span>
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={pending || full}
          onClick={() => input.current?.click()}
        >
          {pending ? <Loader2 className="animate-spin" /> : <Paperclip />}{" "}
          Attach file
        </Button>
        <input
          ref={input}
          type="file"
          accept={ATTACHMENT_ACCEPT}
          className="sr-only"
          aria-label="Choose a file to attach"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </div>
      {status ? (
        <p className="text-muted-foreground text-xs">{status}</p>
      ) : null}
      {attachments.length ? (
        <>
          <ul className="flex flex-col gap-1.5">
            {attachments.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm"
              >
                {item.mime_type.startsWith("image/") ? (
                  <ImageIcon className="text-muted-foreground size-4 shrink-0" />
                ) : (
                  <FileText className="text-muted-foreground size-4 shrink-0" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {item.file_name}
                </span>
                <span className="text-muted-foreground text-xs">
                  {formatBytes(item.size_bytes)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Remove ${item.file_name}`}
                  disabled={pending}
                  onClick={() => remove(item.id)}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
          <p className="bg-ember-soft text-ember-ink rounded-2xl px-3 py-2 text-xs">
            Tip: first emails with files are more likely to land in spam, and
            some people won&apos;t open files from strangers. A link (for
            example to your CV or deck) often works better. {formatBytes(total)}{" "}
            attached.
          </p>
        </>
      ) : null}
    </div>
  );
}
