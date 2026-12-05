"use client";

import {
  Check,
  ChevronDown,
  CircleAlert,
  Loader2,
  Pause,
  RotateCcw,
  Search,
  Send,
  SkipForward,
  Wand2,
} from "lucide-react";
import Link from "next/link";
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
import { Textarea } from "@/components/ui/textarea";
import { RichEditor } from "@/components/editor/rich-editor";
import {
  approveDrafts,
  generateDrafts,
  pauseSending,
  redoDraft,
  sendApproved,
  skipDraft,
  updateDraft,
} from "@/lib/actions/drafts";
import { EMAIL_STATUS_LABELS, labelFor } from "@/lib/labels";
import { matchesSearch } from "@/lib/search";
import { cn } from "@/lib/utils";
import type { QualityReport } from "@/lib/writer/quality";

export interface ReviewEmail {
  id: string;
  /** The LeadX conversation, once the email has been sent. */
  threadId: string | null;
  subject: string | null;
  body: string;
  /** Formatted version, when the email was written with formatting. */
  bodyHtml: string | null;
  status: string;
  approved: boolean;
  scheduledAt: string | null;
  sentAt: string | null;
  error: string | null;
  isSample: boolean;
  quality: QualityReport | null;
  name: string;
  email: string;
  company: string | null;
}

function errorsOf(email: ReviewEmail) {
  return (email.quality?.issues ?? []).filter(
    (issue) => issue.severity === "error",
  );
}

function warningsOf(email: ReviewEmail) {
  return (email.quality?.issues ?? []).filter(
    (issue) => issue.severity === "warning",
  );
}

export function ReviewList({
  campaignId,
  drafts: serverDrafts,
  outgoing,
  withoutEmail,
  remainingToday,
  dailyCap,
  sendingFrom,
  timeZone,
  backgroundJobs,
}: {
  campaignId: string;
  drafts: ReviewEmail[];
  outgoing: ReviewEmail[];
  withoutEmail: number;
  remainingToday: number;
  dailyCap: number;
  /** The Gmail address, or null when sends are simulated. */
  sendingFrom: string | null;
  timeZone: string;
  /** False when nothing will send scheduled emails and follow-ups. */
  backgroundJobs: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState("");

  // Ticks change on screen at once and are saved in the background. When the
  // page brings fresh data from the server (after an edit or a send), start
  // again from what the server says.
  const serverKey = serverDrafts
    .map((draft) => `${draft.id}:${draft.approved ? 1 : 0}`)
    .join(",");
  const [selection, setSelection] = useState(() => ({
    key: serverKey,
    ids: new Set(serverDrafts.filter((d) => d.approved).map((d) => d.id)),
  }));
  if (selection.key !== serverKey) {
    setSelection({
      key: serverKey,
      ids: new Set(serverDrafts.filter((d) => d.approved).map((d) => d.id)),
    });
  }
  const selected = selection.ids;
  function tick(ids: string[], on: boolean) {
    if (!ids.length) return;
    setSelection((current) => {
      const next = new Set(current.ids);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return { ...current, ids: next };
    });
    void approveDrafts(ids, on).then((result) => {
      if (!result.ok) toast.error(result.error);
    });
  }
  const drafts = serverDrafts.map((draft) => ({
    ...draft,
    approved: selected.has(draft.id),
  }));

  const find = (email: ReviewEmail) =>
    matchesSearch(query, email.name, email.email, email.company, email.subject);
  const shownDrafts = drafts.filter(find);
  const shownOutgoing = outgoing.filter(find);
  const approved = drafts.filter((draft) => draft.approved);
  const blocked = drafts.filter((draft) => errorsOf(draft).length > 0);
  const approvable = shownDrafts.filter(
    (draft) => !draft.approved && errorsOf(draft).length === 0,
  );
  // Without Gmail only sample people can be emailed, and only as a simulation.
  const sendable = sendingFrom
    ? approved
    : approved.filter((draft) => draft.isSample);
  const waiting = approved.length - sendable.length;
  const now = sendable.slice(0, remainingToday).length;
  const later = sendable.length - now;
  const scheduled = outgoing.filter((email) => email.status === "scheduled");

  function run<T>(
    action: () => Promise<{ ok: true; data: T } | { ok: false; error: string }>,
    done?: (data: T) => string | null,
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) return void toast.error(result.error);
      const message = done?.(result.data);
      if (message) toast.success(message);
    });
  }

  const format = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat("en-GB", {
          timeZone,
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(iso))
      : "";

  return (
    <div className="flex flex-col gap-6">
      {drafts.length + outgoing.length > 0 ? (
        <div className="flex items-center gap-3">
          <div className="relative max-w-sm flex-1">
            <Search
              className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, email, company or subject"
              className="pl-9"
              aria-label="Search emails"
            />
          </div>
          {query ? (
            <span className="text-muted-foreground text-sm">
              {shownDrafts.length + shownOutgoing.length} of{" "}
              {drafts.length + outgoing.length}
            </span>
          ) : null}
        </div>
      ) : null}

      {!backgroundJobs && sendingFrom && scheduled.length ? (
        <div
          role="alert"
          className="bg-ember-soft text-ember-ink flex flex-col gap-1 rounded-3xl px-4 py-3 text-sm"
        >
          <span className="font-semibold">
            {scheduled.length} scheduled{" "}
            {scheduled.length === 1 ? "email is" : "emails are"} waiting, and
            nothing is set up to send {scheduled.length === 1 ? "it" : "them"}.
          </span>
          <span>
            Scheduled emails and follow-ups are sent by a background job, which
            isn&apos;t switched on for this site yet. Whoever set up LeadX needs
            to connect Inngest (see &ldquo;Background jobs&rdquo; in the setup
            guide). Until then, only the first email goes out when you press
            Send.
          </span>
        </div>
      ) : null}
      {withoutEmail > 0 ? (
        <div className="bg-mint/50 border-mint-strong flex flex-col gap-3 rounded-3xl border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm">
            <span className="font-semibold">{withoutEmail}</span>{" "}
            {withoutEmail === 1 ? "person doesn't" : "people don't"} have an
            email yet.
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () => generateDrafts(campaignId),
                (data) =>
                  `${data.created} written${data.remaining ? `, ${data.remaining} to go: click again` : ""}`,
              )
            }
          >
            <Wand2 /> Write them now
          </Button>
        </div>
      ) : null}

      {drafts.length ? (
        <section className="flex flex-col gap-3" aria-label="Review drafts">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold">Review drafts</h2>
              <Badge variant="draft">{drafts.length} waiting</Badge>
              {blocked.length ? (
                <Badge variant="replied">{blocked.length} need a fix</Badge>
              ) : null}
            </div>
            <Button
              variant="signal"
              size="sm"
              disabled={pending || approved.length === 0}
              onClick={() => setConfirming(true)}
            >
              <Send /> Send to {approved.length} selected
            </Button>
          </div>

          <div className="bg-secondary/60 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-2.5 text-sm">
            <span>
              <span className="font-semibold">{approved.length}</span> of{" "}
              {drafts.length} selected to send. Tick the people you want to
              email; the rest stay here as drafts.
            </span>
            <span className="ml-auto flex gap-1.5">
              {approvable.length ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    tick(
                      approvable.map((draft) => draft.id),
                      true,
                    )
                  }
                >
                  <Check /> Select all ready
                </Button>
              ) : null}
              {approved.length ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    tick(
                      approved.map((draft) => draft.id),
                      false,
                    )
                  }
                >
                  Clear
                </Button>
              ) : null}
            </span>
          </div>

          <ul className="bg-card divide-y overflow-hidden rounded-3xl border">
            {shownDrafts.map((draft) => (
              <DraftRow
                key={draft.id}
                draft={draft}
                open={open === draft.id}
                onToggle={() => setOpen(open === draft.id ? null : draft.id)}
                pending={pending}
                run={run}
                onTick={(on) => tick([draft.id], on)}
              />
            ))}
          </ul>
        </section>
      ) : null}

      {outgoing.length ? (
        <section className="flex flex-col gap-3" aria-label="On their way">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">
              On their way and sent
            </h2>
            {scheduled.length ? (
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() =>
                  run(
                    () => pauseSending(campaignId),
                    () => "Paused. Scheduled emails are back in review.",
                  )
                }
              >
                <Pause /> Pause sending
              </Button>
            ) : null}
          </div>
          <ul className="bg-card divide-y overflow-hidden rounded-3xl border">
            {shownOutgoing.map((email) => (
              <li
                key={email.id}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4"
              >
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{email.name}</span>{" "}
                  <span className="text-muted-foreground text-sm">
                    {email.company ? `· ${email.company}` : ""}
                  </span>
                  <span className="text-muted-foreground block truncate text-sm">
                    {email.subject}
                  </span>
                  {email.error ? (
                    <span className="text-destructive block text-xs">
                      {email.error}
                    </span>
                  ) : null}
                  {email.threadId ? (
                    <Link
                      href={`/replies/${email.threadId}`}
                      className="text-signal-ink text-xs font-semibold hover:underline"
                    >
                      {email.isSample
                        ? "Open conversation · try a reply"
                        : "Open conversation"}
                    </Link>
                  ) : null}
                </span>
                <span className="text-muted-foreground font-mono text-xs">
                  {email.status === "sent"
                    ? format(email.sentAt)
                    : format(email.scheduledAt)}
                </span>
                <Badge
                  variant={
                    email.status === "sent"
                      ? "sent"
                      : email.status === "failed"
                        ? "replied"
                        : "draft"
                  }
                >
                  {email.status === "sent" && email.isSample
                    ? "Sent (simulated)"
                    : labelFor(EMAIL_STATUS_LABELS, email.status)}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {sendingFrom
                ? `Send ${sendable.length} ${sendable.length === 1 ? "email" : "emails"}?`
                : `Simulate ${sendable.length} sample ${sendable.length === 1 ? "email" : "emails"}?`}
            </DialogTitle>
            <DialogDescription>
              {sendingFrom
                ? `From ${sendingFrom}. `
                : "Gmail isn't connected, so only sample people can be emailed, and nothing is really sent. "}
              Your daily limit is {dailyCap}.
            </DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col gap-2 text-sm">
            <li className="flex items-center gap-2">
              <span className="bg-signal size-2 rounded-full" aria-hidden />
              <span>
                <span className="font-semibold">{now}</span> today, a few
                minutes apart, starting now
              </span>
            </li>
            {later ? (
              <li className="flex items-center gap-2">
                <span
                  className="bg-muted-foreground size-2 rounded-full"
                  aria-hidden
                />
                <span>
                  <span className="font-semibold">{later}</span> on the next
                  weekday mornings (today&apos;s limit is reached)
                </span>
              </li>
            ) : null}
            {waiting ? (
              <li className="flex items-center gap-2">
                <span className="bg-ember size-2 rounded-full" aria-hidden />
                <span>
                  <span className="font-semibold">{waiting}</span> real{" "}
                  {waiting === 1 ? "email waits" : "emails wait"} until you
                  connect Gmail in Settings
                </span>
              </li>
            ) : null}
            <li className="text-muted-foreground">
              Anyone who replies or unsubscribes is never followed up.
            </li>
          </ul>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirming(false)}>
              Not yet
            </Button>
            <Button
              variant="signal"
              disabled={pending || sendable.length === 0}
              onClick={() =>
                run(
                  () =>
                    sendApproved(
                      campaignId,
                      approved.map((draft) => draft.id),
                    ),
                  (data) => {
                    setConfirming(false);
                    if (data.firstError) toast.error(data.firstError);
                    if (data.waitingForGmail)
                      toast.info(
                        `${data.waitingForGmail} real ${data.waitingForGmail === 1 ? "email waits" : "emails wait"} until you connect Gmail in Settings.`,
                      );
                    const later = data.queued - data.sentNow;
                    return data.simulated
                      ? `Simulated ${data.sentNow} sample ${data.sentNow === 1 ? "email" : "emails"}${later ? `, ${later} scheduled` : ""}`
                      : `${data.sentNow} sent now, ${later} going out a few minutes apart`;
                  },
                )
              }
            >
              {pending ? <Loader2 className="animate-spin" /> : <Send />}
              {sendingFrom ? "Send" : "Simulate send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DraftRow({
  draft,
  open,
  onToggle,
  pending,
  run,
  onTick,
}: {
  draft: ReviewEmail;
  open: boolean;
  onToggle: () => void;
  pending: boolean;
  run: <T>(
    action: () => Promise<{ ok: true; data: T } | { ok: false; error: string }>,
    done?: (data: T) => string | null,
  ) => void;
  onTick: (on: boolean) => void;
}) {
  const [subject, setSubject] = useState(draft.subject ?? "");
  const [body, setBody] = useState(draft.body);
  // Formatted drafts: what the editor first showed, and what it shows now.
  const [html, setHtml] = useState<{ start: string; now: string } | null>(null);
  const errors = errorsOf(draft);
  const warnings = warningsOf(draft);
  const changed =
    subject !== (draft.subject ?? "") ||
    (draft.bodyHtml
      ? html !== null && html.start !== html.now
      : body !== draft.body);

  return (
    <li className={cn(open && "bg-secondary/40")}>
      <div className="flex items-start gap-3 px-4 py-3">
        <Checkbox
          checked={draft.approved}
          disabled={errors.length > 0 && !draft.approved}
          onCheckedChange={(value) => onTick(value === true)}
          className="mt-1"
          aria-label={`Send to ${draft.name}`}
        />
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 flex-col items-start gap-0.5 text-left"
        >
          <span className="flex w-full items-center gap-2">
            <span className="font-medium">{draft.name}</span>
            <span className="text-muted-foreground truncate text-sm">
              {draft.company ? `· ${draft.company}` : ""}
            </span>
            {draft.isSample ? <Badge variant="draft">Sample</Badge> : null}
            <ChevronDown
              className={cn(
                "text-muted-foreground ml-auto size-4 shrink-0 transition-transform",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </span>
          <span className="text-sm font-medium">{draft.subject}</span>
          <span className="text-muted-foreground line-clamp-1 text-sm">
            {draft.body.replace(/\s+/g, " ")}
          </span>
          {errors.length ? (
            <span className="text-destructive flex items-center gap-1 text-xs">
              <CircleAlert className="size-3.5" /> {errors[0]!.message}
            </span>
          ) : null}
        </button>
      </div>
      {open ? (
        <div className="flex flex-col gap-3 px-4 pb-4 sm:pl-11">
          <p className="text-muted-foreground text-xs break-all">
            To: {draft.email}
          </p>
          <Input
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            aria-label="Subject"
          />
          {draft.bodyHtml ? (
            <RichEditor
              label="Email"
              minHeight="12rem"
              initialHtml={draft.bodyHtml}
              onChange={(change) =>
                setHtml((current) => ({
                  start: current?.start ?? change.html,
                  now: change.html,
                }))
              }
            />
          ) : (
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={9}
              aria-label="Email"
            />
          )}
          {warnings.length ? (
            <ul className="text-muted-foreground flex flex-col gap-0.5 text-xs">
              {warnings.map((issue) => (
                <li key={issue.message}>• {issue.message}</li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={pending || !changed}
              onClick={() =>
                run(
                  () =>
                    updateDraft(
                      draft.id,
                      draft.bodyHtml
                        ? { subject, body_html: html?.now ?? draft.bodyHtml }
                        : { subject, body },
                    ),
                  () => "Saved. Approve it when you're happy.",
                )
              }
            >
              Save changes
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={() =>
                run(
                  () => redoDraft(draft.id),
                  () => "Rewritten",
                )
              }
            >
              <RotateCcw /> Write again
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                run(
                  () => skipDraft(draft.id),
                  () => "Skipped",
                )
              }
            >
              <SkipForward /> Skip this person
            </Button>
          </div>
        </div>
      ) : null}
    </li>
  );
}
