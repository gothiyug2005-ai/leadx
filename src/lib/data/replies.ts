import "server-only";

import { cache } from "react";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const CONTACT =
  "contact:contacts(id, first_name, last_name, email, company, role, status, campaign:campaigns(id, name))";

export const listThreads = cache(async () => {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("threads")
    .select(
      `id, subject, snippet, classification, needs_attention, last_message_at, last_inbound_at, is_sample, ${CONTACT}`,
    )
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(300);
  const threads = data ?? [];
  return {
    error: Boolean(error),
    needsReply: threads.filter((thread) => thread.needs_attention),
    answered: threads.filter(
      (thread) => !thread.needs_attention && thread.last_inbound_at,
    ),
  };
});

export type ReplyThread = Awaited<
  ReturnType<typeof listThreads>
>["needsReply"][number];

export const getThread = cache(async (id: string) => {
  await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("threads")
    .select(
      `id, subject, classification, classification_reason, suggested_reply, needs_attention, handled_at, is_sample, sequence_id, ${CONTACT}, thread_messages(id, direction, kind, from_email, from_name, body_text, sent_at)`,
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  return {
    ...data,
    thread_messages: [...(data.thread_messages ?? [])].sort((a, b) =>
      a.sent_at.localeCompare(b.sent_at),
    ),
  };
});

export type ThreadDetail = NonNullable<Awaited<ReturnType<typeof getThread>>>;
