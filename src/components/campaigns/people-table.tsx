"use client";

import { Loader2, Search, Trash2, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ContactMenu } from "@/components/campaigns/contact-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { removeContacts } from "@/lib/actions/contacts";
import { generateDrafts } from "@/lib/actions/drafts";
import { CONTACT_STATUS_LABELS, labelFor } from "@/lib/labels";
import { matchesSearch } from "@/lib/search";

export interface PeopleRow {
  id: string;
  name: string;
  email: string;
  company: string | null;
  role: string | null;
  status: string;
  isSample: boolean;
  /** Already has a first email (drafted or sent). */
  hasEmail: boolean;
  /** Opted out, bounced or never-email. */
  blocked: boolean;
}

const STATUS_VARIANT: Record<
  string,
  "sent" | "replied" | "draft" | "approved"
> = {
  contacted: "sent",
  replied: "replied",
  meeting: "replied",
  won: "approved",
};

/** The people in a campaign, with ticks to write emails for (or remove) only some of them. */
export function PeopleTable({
  campaignId,
  rows,
  hasEmailTemplate,
}: {
  campaignId: string;
  rows: PeopleRow[];
  hasEmailTemplate: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();

  const chosen = rows.filter((row) => selected.has(row.id));
  const writable = chosen.filter((row) => !row.hasEmail && !row.blocked);
  const shown = rows.filter((row) =>
    matchesSearch(query, row.name, row.email, row.company, row.role),
  );
  const allSelected =
    shown.length > 0 && shown.every((row) => selected.has(row.id));

  function toggle(id: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function writeSelected() {
    if (!hasEmailTemplate) {
      router.push(`/campaigns/${campaignId}/write`);
      return;
    }
    startTransition(async () => {
      let total = 0;
      for (let round = 0; round < 50; round += 1) {
        setProgress(`Writing… ${total} done`);
        const result = await generateDrafts(
          campaignId,
          writable.map((row) => row.id),
        );
        if (!result.ok) {
          setProgress(null);
          return void toast.error(result.error);
        }
        total += result.data.created;
        if (result.data.remaining === 0 || result.data.created === 0) break;
      }
      setProgress(null);
      toast.success(
        `${total} ${total === 1 ? "email" : "emails"} ready to review`,
      );
      router.push(`/campaigns/${campaignId}/review`);
    });
  }

  function removeSelected() {
    if (
      !window.confirm(
        `Remove ${chosen.length} ${chosen.length === 1 ? "person" : "people"} from this campaign? Their unsent drafts go too.`,
      )
    )
      return;
    startTransition(async () => {
      const result = await removeContacts(chosen.map((row) => row.id));
      if (!result.ok) return void toast.error(result.error);
      toast.success(`${result.data.removed} removed`);
      setSelected(new Set());
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email or company"
            className="pl-9"
            aria-label="Search people"
          />
        </div>
        {query ? (
          <span className="text-muted-foreground text-sm">
            {shown.length} of {rows.length}
          </span>
        ) : null}
      </div>
      {selected.size ? (
        <div className="bg-foreground text-background sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2.5 text-sm shadow-lg">
          <span className="font-semibold">{selected.size} selected</span>
          <button
            type="button"
            className="underline-offset-2 opacity-80 hover:underline"
            onClick={() => setSelected(new Set())}
          >
            Clear
          </button>
          <span className="ml-auto flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="signal"
              disabled={pending || writable.length === 0}
              onClick={writeSelected}
              title={
                writable.length
                  ? undefined
                  : "Everyone selected already has an email, or can't be emailed"
              }
            >
              {pending && progress ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Wand2 />
              )}
              {progress ?? `Write emails for ${writable.length}`}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={pending}
              onClick={removeSelected}
            >
              <Trash2 /> Remove
            </Button>
          </span>
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">
          Tick people to write emails for just them, or remove them. Otherwise
          the next step writes an email for everyone.
        </p>
      )}
      <div className="bg-card overflow-x-auto rounded-3xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            <tr>
              <th className="w-10 py-2.5 pl-4">
                <Checkbox
                  checked={
                    allSelected ? true : selected.size ? "indeterminate" : false
                  }
                  onCheckedChange={(value) =>
                    setSelected((current) => {
                      const next = new Set(current);
                      for (const row of shown) {
                        if (value === true) next.add(row.id);
                        else next.delete(row.id);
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
              <th className="hidden px-4 py-2.5 lg:table-cell">Role</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-2 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr
                key={row.id}
                className="has-[[data-state=checked]]:bg-mint/30 border-t"
              >
                <td className="py-2.5 pl-4">
                  <Checkbox
                    checked={selected.has(row.id)}
                    onCheckedChange={(value) => toggle(row.id, value === true)}
                    aria-label={`Select ${row.name}`}
                  />
                </td>
                <td className="px-3 py-2.5 font-medium">
                  {row.name}
                  {row.isSample ? (
                    <Badge variant="draft" className="ml-2">
                      Sample
                    </Badge>
                  ) : null}
                </td>
                <td className="text-muted-foreground px-4 py-2.5 break-all">
                  {row.email}
                </td>
                <td className="hidden px-4 py-2.5 md:table-cell">
                  {row.company ?? "–"}
                </td>
                <td className="hidden px-4 py-2.5 lg:table-cell">
                  {row.role ?? "–"}
                </td>
                <td className="px-4 py-2.5">
                  <Badge variant={STATUS_VARIANT[row.status] ?? "draft"}>
                    {row.status === "to_contact" && row.hasEmail
                      ? "Email written"
                      : labelFor(CONTACT_STATUS_LABELS, row.status)}
                  </Badge>
                </td>
                <td className="px-2 py-2.5 text-right">
                  <ContactMenu contactId={row.id} name={row.name} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length ? (
          <p className="text-muted-foreground border-t px-4 py-6 text-center text-sm">
            No one matches &ldquo;{query}&rdquo;.
          </p>
        ) : null}
      </div>
    </div>
  );
}
