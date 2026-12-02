import { NextResponse, type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { toCsv } from "@/lib/export/csv";
import {
  CLASSIFICATION_LABELS,
  CONTACT_STATUS_LABELS,
  labelFor,
} from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";

/** Everyone in one campaign (or all campaigns) with what happened, as CSV. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user)
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  const campaignId = request.nextUrl.searchParams.get("campaign");
  if (campaignId && !/^[0-9a-f-]{36}$/i.test(campaignId))
    return NextResponse.json({ error: "Unknown campaign." }, { status: 400 });

  const supabase = await createClient();
  let query = supabase
    .from("contacts")
    .select(
      "email, first_name, last_name, company, role, note, status, do_not_contact, is_sample, created_at, campaign:campaigns(name), messages(type, status, sent_at), threads(classification, last_inbound_at)",
    )
    .order("created_at", { ascending: true })
    .limit(20000);
  if (campaignId) query = query.eq("campaign_id", campaignId);
  const { data: contacts, error } = await query;
  if (error)
    return NextResponse.json(
      { error: "Could not export right now." },
      { status: 500 },
    );

  const headers = [
    "Campaign",
    "First name",
    "Last name",
    "Email",
    "Company",
    "Role",
    "Status",
    "First emailed",
    "Emails sent",
    "Last reply",
    "Reply type",
    "Never email",
    "Sample",
    "Note",
    "Added",
  ];
  const rows = (contacts ?? []).map((contact) => {
    const sent = (contact.messages ?? [])
      .filter(
        (message) => message.status === "sent" && message.type !== "reply",
      )
      .map((message) => message.sent_at)
      .filter((value): value is string => Boolean(value))
      .sort();
    const thread = [...(contact.threads ?? [])]
      .filter((item) => item.last_inbound_at)
      .sort((a, b) =>
        (b.last_inbound_at ?? "").localeCompare(a.last_inbound_at ?? ""),
      )[0];
    return [
      contact.campaign?.name ?? "",
      contact.first_name,
      contact.last_name,
      contact.email,
      contact.company,
      contact.role,
      labelFor(CONTACT_STATUS_LABELS, contact.status),
      sent[0] ?? "",
      sent.length,
      thread?.last_inbound_at ?? "",
      labelFor(CLASSIFICATION_LABELS, thread?.classification),
      contact.do_not_contact ? "Yes" : "",
      contact.is_sample ? "Yes" : "",
      contact.note,
      contact.created_at,
    ];
  });

  const day = new Date().toISOString().slice(0, 10);
  return new NextResponse(toCsv(headers, rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="leadx-contacts-${day}.csv"`,
      "cache-control": "no-store",
    },
  });
}
