"use client";

import { Loader2, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { addExistingContacts } from "@/lib/actions/contacts";
import { filterContacts, type MasterContact } from "@/lib/contacts/master";
import { CONTACT_STATUS_LABELS, labelFor } from "@/lib/labels";
import { cn } from "@/lib/utils";

const PAGE = 100;

export function ContactsTable({
  people,
  campaigns,
}: {
  people: MasterContact[];
  campaigns: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [choosing, setChoosing] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const shown = filterContacts(people, query);
  const visible = shown.slice(0, limit);
  const selectable = shown.filter((person) => !person.blocked);
  const allShown =
    selectable.length > 0 &&
    selectable.every((person) => selected.has(person.email));

  function setOne(email: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(email);
      else next.delete(email);
      return next;
    });
  }

  function addTo(campaignId: string) {
    setTarget(campaignId);
    startTransition(async () => {
      const ids = people
        .filter((person) => selected.has(person.email))
        .map((person) => person.latestContactId);
      const result = await addExistingContacts(campaignId, ids);
      setTarget(null);
      if (!result.ok) return void toast.error(result.error);
      const name = campaigns.find((c) => c.id === campaignId)?.name;
      toast.success(
        `${result.data.added} added to ${name ?? "the campaign"}${result.data.skipped ? `, ${result.data.skipped} already there or can't be emailed` : ""}`,
        {
          action: {
            label: "Open",
            onClick: () => router.push(`/campaigns/${campaignId}/people`),
          },
        },
      );
      setSelected(new Set());
      setChoosing(false);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setLimit(PAGE);
            }}
            placeholder="Search name, email, company or campaign"
            className="pl-9"
            aria-label="Search contacts"
          />
        </div>
        <span className="text-muted-foreground text-sm">
          {shown.length} of {people.length}{" "}
          {people.length === 1 ? "person" : "people"}
        </span>
      </div>

      {selected.size ? (
        <div className="bg-foreground text-background sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2.5 text-sm shadow-lg">
          <span className="font-semibold">{selected.size} selected</span>
          <button
            type="button"
            className="opacity-80 hover:underline"
            onClick={() => setSelected(new Set())}
          >
            Clear
          </button>
          <Button
            size="sm"
            variant="signal"
            className="ml-auto"
            onClick={() => setChoosing(true)}
          >
            <Plus /> Add to campaign
          </Button>
        </div>
      ) : null}

      <div className="bg-card overflow-x-auto rounded-3xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            <tr>
              <th className="w-10 py-2.5 pl-4">
                <Checkbox
                  checked={
                    allShown ? true : selected.size ? "indeterminate" : false
                  }
                  onCheckedChange={() =>
                    setSelected((current) => {
                      const next = new Set(current);
                      for (const person of selectable) {
                        if (allShown) next.delete(person.email);
                        else next.add(person.email);
                      }
                      return next;
                    })
                  }
                  aria-label="Select everyone shown"
                />
              </th>
              <th className="px-3 py-2.5">Name</th>
              <th className="px-4 py-2.5">Email</th>
              <th className="hidden px-4 py-2.5 md:table-cell">Company</th>
              <th className="hidden px-4 py-2.5 lg:table-cell">Campaigns</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((person) => (
              <tr
                key={person.email}
                className={cn(
                  "border-t",
                  selected.has(person.email) && "bg-mint/30",
                  person.blocked && "text-muted-foreground",
                )}
              >
                <td className="py-2.5 pl-4">
                  <Checkbox
                    checked={selected.has(person.email)}
                    disabled={person.blocked}
                    onCheckedChange={(value) =>
                      setOne(person.email, value === true)
                    }
                    aria-label={`Select ${person.name}`}
                  />
                </td>
                <td className="px-3 py-2.5 font-medium">{person.name}</td>
                <td className="text-muted-foreground px-4 py-2.5 break-all">
                  {person.email}
                </td>
                <td className="hidden px-4 py-2.5 md:table-cell">
                  {person.company ?? "–"}
                </td>
                <td className="hidden px-4 py-2.5 lg:table-cell">
                  <span className="flex flex-wrap gap-1">
                    {person.campaigns.map((campaign) => (
                      <Link
                        key={campaign.id}
                        href={`/campaigns/${campaign.id}/people`}
                        className="hover:border-foreground/40 rounded-full border px-2 py-0.5 text-xs"
                      >
                        {campaign.name}
                      </Link>
                    ))}
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  <Badge
                    variant={
                      person.blocked
                        ? "draft"
                        : ["replied", "meeting", "won"].includes(person.status)
                          ? "replied"
                          : person.status === "contacted"
                            ? "sent"
                            : "draft"
                    }
                  >
                    {person.blocked &&
                    !["unsubscribed", "bounced"].includes(person.status)
                      ? "Never email"
                      : labelFor(CONTACT_STATUS_LABELS, person.status)}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length > limit ? (
        <Button
          variant="outline"
          className="self-center"
          onClick={() => setLimit(limit + PAGE)}
        >
          Show more ({shown.length - limit} left)
        </Button>
      ) : null}

      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add {selected.size} {selected.size === 1 ? "person" : "people"}{" "}
              to…
            </DialogTitle>
            <DialogDescription>
              Anyone already in that campaign is skipped. You&apos;ll review
              every email before it&apos;s sent.
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-1.5">
            {campaigns.map((campaign) => (
              <li key={campaign.id}>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => addTo(campaign.id)}
                  className="hover:border-foreground/40 flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-medium disabled:opacity-50"
                >
                  {campaign.name}
                  {target === campaign.id ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button asChild variant="ghost">
              <Link href="/campaigns/new">Start a new campaign instead</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
