import type { Metadata } from "next";
import { BookUser } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { ContactsTable } from "@/components/contacts/contacts-table";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth";
import { getMasterContacts } from "@/lib/data/campaigns";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Contacts" };

export default function ContactsPage() {
  return (
    <div data-wide className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">
          Your{" "}
          <span className="text-signal-ink font-serif font-normal italic">
            contacts
          </span>
        </h1>
        <p className="text-muted-foreground">
          Everyone from all your campaigns, once each. Pick people to add them
          to another campaign.
        </p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <Contacts />
      </Suspense>
    </div>
  );
}

async function Contacts() {
  await requireUser();
  const supabase = await createClient();
  const [people, { data: campaigns }] = await Promise.all([
    getMasterContacts(),
    supabase
      .from("campaigns")
      .select("id, name")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (!people.length) {
    return (
      <EmptyState
        icon={BookUser}
        title="No contacts yet"
        description="People you upload or add to any campaign appear here, so you can reach them again in another campaign."
        action={
          <Button asChild>
            <Link href="/campaigns/new">Start a campaign</Link>
          </Button>
        }
      />
    );
  }
  return <ContactsTable people={people} campaigns={campaigns ?? []} />;
}
