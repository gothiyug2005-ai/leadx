"use client";

import {
  BookmarkPlus,
  FileStack,
  Loader2,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteTemplate,
  saveTemplate,
  applyEmailFrom,
} from "@/lib/actions/library";

export interface SavedEmail {
  id: string;
  name: string;
  subject: string;
}

export interface PastCampaign {
  id: string;
  name: string;
}

type Source =
  | { kind: "template"; id: string }
  | { kind: "campaign"; id: string }
  | { kind: "starter" };

/** Pick an email to start from: a saved one, another campaign's, or the starter. */
export function StartFromDialog({
  campaignId,
  saved,
  campaigns,
  goalLabel,
}: {
  campaignId: string;
  saved: SavedEmail[];
  campaigns: PastCampaign[];
  goalLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);

  function use(source: Source, key: string) {
    setBusy(key);
    startTransition(async () => {
      const result = await applyEmailFrom(campaignId, source);
      setBusy(null);
      if (!result.ok) return void toast.error(result.error);
      toast.success("Email replaced. Edit it as you like.");
      setOpen(false);
    });
  }

  function remove(id: string) {
    setBusy(`del-${id}`);
    startTransition(async () => {
      const result = await deleteTemplate(id);
      setBusy(null);
      if (!result.ok) toast.error(result.error);
      else toast.success("Saved email deleted");
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <FileStack /> Start from…
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Start from another email</DialogTitle>
            <DialogDescription>
              This replaces the email and follow-ups below. Drafts already
              written stay as they are.
            </DialogDescription>
          </DialogHeader>

          <Section title="Your saved emails">
            {saved.length ? (
              saved.map((item) => (
                <Row
                  key={item.id}
                  title={item.name}
                  detail={item.subject}
                  loading={busy === `tpl-${item.id}`}
                  disabled={pending}
                  onUse={() =>
                    use({ kind: "template", id: item.id }, `tpl-${item.id}`)
                  }
                  extra={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete saved email ${item.name}`}
                      disabled={pending}
                      onClick={() => remove(item.id)}
                    >
                      {busy === `del-${item.id}` ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Trash2 />
                      )}
                    </Button>
                  }
                />
              ))
            ) : (
              <p className="text-muted-foreground text-sm">
                None yet. Use &ldquo;Save as template&rdquo; on any email to
                reuse it here.
              </p>
            )}
          </Section>

          {campaigns.length ? (
            <Section title="Your other campaigns">
              {campaigns.map((item) => (
                <Row
                  key={item.id}
                  title={item.name}
                  detail="Its first email and follow-ups"
                  loading={busy === `cmp-${item.id}`}
                  disabled={pending}
                  onUse={() =>
                    use({ kind: "campaign", id: item.id }, `cmp-${item.id}`)
                  }
                />
              ))}
            </Section>
          ) : null}

          <Section title="Start fresh">
            <Row
              title={`Starter email for ${goalLabel.toLowerCase()}`}
              detail="LeadX's suggested email, filled with your details"
              icon={<Sparkles className="text-signal-ink size-4" />}
              loading={busy === "starter"}
              disabled={pending}
              onUse={() => use({ kind: "starter" }, "starter")}
            />
          </Section>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground font-mono text-xs tracking-wider uppercase">
        {title}
      </p>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  );
}

function Row({
  title,
  detail,
  icon,
  loading,
  disabled,
  onUse,
  extra,
}: {
  title: string;
  detail: string;
  icon?: React.ReactNode;
  loading: boolean;
  disabled: boolean;
  onUse: () => void;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 rounded-2xl border p-2.5 pl-3.5">
      {icon}
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-semibold">{title}</span>
        <span className="text-muted-foreground truncate text-xs">{detail}</span>
      </div>
      {extra}
      <Button size="sm" variant="outline" disabled={disabled} onClick={onUse}>
        {loading ? <Loader2 className="animate-spin" /> : null} Use
      </Button>
    </div>
  );
}

/** Save the current email so other campaigns can start from it. */
export function SaveTemplateButton({
  getEmail,
  defaultName,
}: {
  getEmail: () => {
    subject: string;
    body_html: string;
    follow_up_1: string;
    follow_up_2: string;
  };
  defaultName: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveTemplate({ name, ...getEmail() });
      if (!result.ok) return setError(result.error);
      toast.success("Saved. Pick it from “Start from…” in any campaign.");
      setOpen(false);
    });
  }

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <BookmarkPlus /> Save as template
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={save} className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>Save this email</DialogTitle>
              <DialogDescription>
                Saves the subject, email and follow-ups so you can reuse them in
                other campaigns.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="template-name">Name</Label>
              <Input
                id="template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                autoFocus
              />
            </div>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="submit" variant="signal" disabled={pending}>
                {pending ? <Loader2 className="animate-spin" /> : null} Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
