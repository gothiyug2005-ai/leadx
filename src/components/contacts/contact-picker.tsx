"use client";

import { Loader2, Search, UsersRound } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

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

/** Add people from your other campaigns to this one. */
export function AddFromContactsDialog({
  campaignId,
  people,
}: {
  campaignId: string;
  /** Everyone not already in this campaign. */
  people: MasterContact[];
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const available = useMemo(
    () => people.filter((person) => !person.blocked),
    [people],
  );
  const shown = filterContacts(available, query);
  const allShown =
    shown.length > 0 && shown.every((person) => selected.has(person.email));

  function setOne(email: string, on: boolean) {
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(email);
      else next.delete(email);
      return next;
    });
  }

  function add() {
    startTransition(async () => {
      const ids = available
        .filter((person) => selected.has(person.email))
        .map((person) => person.latestContactId);
      const result = await addExistingContacts(campaignId, ids);
      if (!result.ok) return void toast.error(result.error);
      toast.success(
        `${result.data.added} added${result.data.skipped ? `, ${result.data.skipped} skipped (already here or can't be emailed)` : ""}`,
      );
      setSelected(new Set());
      setOpen(false);
    });
  }

  if (!available.length) return null;
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <UsersRound /> Add from your contacts
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add from your contacts</DialogTitle>
            <DialogDescription>
              People from your other campaigns. Anyone who opted out or bounced
              isn&apos;t shown.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search
              className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email, company or campaign"
              className="pl-9"
              aria-label="Search contacts"
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              {selected.size} of {available.length} selected
            </span>
            <button
              type="button"
              className="text-signal-ink font-semibold hover:underline"
              onClick={() =>
                setSelected((current) => {
                  const next = new Set(current);
                  for (const person of shown) {
                    if (allShown) next.delete(person.email);
                    else next.add(person.email);
                  }
                  return next;
                })
              }
            >
              {allShown ? "Unselect shown" : "Select shown"}
            </button>
          </div>
          <ul className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1">
            {shown.map((person) => (
              <li key={person.email}>
                <label className="hover:bg-secondary/60 flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2">
                  <Checkbox
                    checked={selected.has(person.email)}
                    onCheckedChange={(value) =>
                      setOne(person.email, value === true)
                    }
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">
                      {person.name}
                      {person.company ? (
                        <span className="text-muted-foreground font-normal">
                          {" "}
                          · {person.company}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-muted-foreground truncate text-xs">
                      {person.email} ·{" "}
                      {person.campaigns.map((c) => c.name).join(", ")}
                    </span>
                  </span>
                </label>
              </li>
            ))}
            {!shown.length ? (
              <li className="text-muted-foreground p-2 text-sm">
                No one matches.
              </li>
            ) : null}
          </ul>
          <DialogFooter>
            <Button
              variant="signal"
              disabled={pending || selected.size === 0}
              onClick={add}
            >
              {pending ? <Loader2 className="animate-spin" /> : null} Add{" "}
              {selected.size || ""} to campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
