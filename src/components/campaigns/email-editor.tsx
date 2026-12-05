"use client";

import {
  ArrowRight,
  CircleAlert,
  Loader2,
  Sparkles,
  Wand2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  AttachmentsPanel,
  type AttachmentItem,
} from "@/components/campaigns/attachments-panel";
import {
  SaveTemplateButton,
  StartFromDialog,
  type PastCampaign,
  type SavedEmail,
} from "@/components/campaigns/email-library";
import {
  EMAIL_CONTENT_CLASS,
  RichEditor,
  type RichEditorHandle,
} from "@/components/editor/rich-editor";
import { saveEmailTemplate } from "@/lib/actions/campaigns";
import { discardDrafts, generateDrafts } from "@/lib/actions/drafts";
import {
  MERGE_FIELDS,
  normalizeKey,
  renderHtmlTemplate,
  renderTemplate,
  suggestBlank,
  type TemplateContact,
} from "@/lib/templates/render";
import { cn } from "@/lib/utils";
import { emailTemplateSchema, type WriteMode } from "@/lib/validation/campaign";
import { checkMessage } from "@/lib/writer/quality";

export interface EditorCampaign {
  id: string;
  name: string;
  goalLabel: string;
  write_mode: WriteMode;
  subject_template: string;
  body_template: string;
  /** The formatted email; older campaigns get theirs from the plain text. */
  body_html_template: string;
  follow_ups_enabled: boolean;
  follow_up_1_template: string;
  follow_up_2_template: string;
}

export function EmailEditor({
  campaign,
  previewContacts,
  customColumns,
  aiConnected,
  unsentDrafts,
  sourceText,
  savedEmails,
  pastCampaigns,
  attachments,
}: {
  campaign: EditorCampaign;
  savedEmails: SavedEmail[];
  pastCampaigns: PastCampaign[];
  attachments: AttachmentItem[];
  previewContacts: (TemplateContact & { id: string })[];
  customColumns: string[];
  aiConnected: boolean;
  unsentDrafts: number;
  sourceText: string;
}) {
  const router = useRouter();
  const body = useRef<RichEditorHandle>(null);
  const [mode, setMode] = useState<WriteMode>(campaign.write_mode);
  const [subject, setSubject] = useState(campaign.subject_template);
  const [text, setText] = useState(campaign.body_template);
  const [html, setHtml] = useState(campaign.body_html_template);
  const [followUps, setFollowUps] = useState(campaign.follow_ups_enabled);
  const [followUp1, setFollowUp1] = useState(campaign.follow_up_1_template);
  const [followUp2, setFollowUp2] = useState(campaign.follow_up_2_template);
  const [replace, setReplace] = useState(true);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const values = {
    write_mode: mode,
    subject_template: subject,
    body_template: text,
    body_html_template: html,
    follow_ups_enabled: followUps,
    follow_up_1_template: followUp1,
    follow_up_2_template: followUp2,
  };

  const contact = previewContacts[previewIndex] ?? null;
  const preview = contact
    ? {
        subject: renderTemplate(subject, contact),
        body: renderTemplate(text, contact),
        html: renderHtmlTemplate(html, contact).html,
      }
    : null;
  const missing = preview
    ? [...new Set([...preview.subject.missing, ...preview.body.missing])]
    : [];
  const quality = preview
    ? checkMessage({
        type: "initial",
        subject: preview.subject.text,
        body: preview.body.text,
        sourceText: `${sourceText}\n${text}`,
        missing,
      })
    : null;

  function insert(field: string) {
    body.current?.insertText(`{${field}}`);
  }

  // Blanks LeadX doesn't recognise, with a suggested replacement if there is one.
  const known = new Set([
    ...MERGE_FIELDS,
    "email",
    ...customColumns.map(normalizeKey),
  ]);
  const blanks = [
    ...new Set(
      [
        ...`${subject}\n${text}`.matchAll(
          /\{([^{}|\n<>]{1,60})(?:\|[^{}\n<>]*)?\}/g,
        ),
      ].map((match) => match[1]!.trim()),
    ),
  ]
    .filter((raw) => !known.has(normalizeKey(raw)))
    .map((raw) => ({ raw, suggestion: suggestBlank(raw, customColumns) }));

  function renameBlank(raw: string, to: string) {
    const swap = (value: string) =>
      value.split(`{${raw}}`).join(`{${to}}`).split(`{${raw}|`).join(`{${to}|`);
    setSubject(swap);
    body.current?.setHtml(swap(html));
  }

  function save(thenWrite: boolean) {
    const parsed = emailTemplateSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the email.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const saved = await saveEmailTemplate(campaign.id, values);
      if (!saved.ok) return setError(saved.error);
      if (!thenWrite) return void toast.success("Saved");
      if (unsentDrafts && replace) {
        const discarded = await discardDrafts(campaign.id);
        if (!discarded.ok) return setError(discarded.error);
      }
      let total = 0;
      for (let round = 0; round < 50; round += 1) {
        setProgress(
          mode === "ai"
            ? `Writing personal emails… ${total} done`
            : "Filling in the emails…",
        );
        const result = await generateDrafts(campaign.id);
        if (!result.ok) {
          setProgress(null);
          return setError(result.error);
        }
        total += result.data.created;
        if (result.data.remaining === 0 || result.data.created === 0) break;
      }
      setProgress(null);
      toast.success(
        total ? `${total} emails ready to review` : "All emails are up to date",
      );
      router.push(`/campaigns/${campaign.id}/review`);
    });
  }

  const fields = [...MERGE_FIELDS, ...customColumns];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col gap-5">
        <div
          className="grid grid-cols-2 gap-2"
          role="radiogroup"
          aria-label="How to write"
        >
          {(
            [
              [
                "template",
                "Template",
                "One email with blanks, filled in for each person. Free and instant.",
              ],
              [
                "ai",
                "AI-personalised",
                "A short personal version for each person, from your template.",
              ],
            ] as const
          ).map(([value, label, description]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                "bg-card hover:border-foreground/40 flex flex-col items-start gap-0.5 rounded-2xl border p-3.5 text-left transition-colors",
                mode === value &&
                  "border-foreground ring-foreground bg-mint/40 ring-1",
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                {value === "ai" ? (
                  <Sparkles className="text-signal-ink size-4" />
                ) : null}
                {label}
              </span>
              <span className="text-muted-foreground text-xs">
                {description}
              </span>
            </button>
          ))}
        </div>
        {mode === "ai" && !aiConnected ? (
          <p className="bg-ember-soft text-ember-ink rounded-2xl px-3.5 py-2.5 text-sm">
            AI isn&apos;t connected yet, so AI mode fills in your template as a
            labelled sample. Add an Anthropic key to get real personal emails.
          </p>
        ) : null}

        {mode === "ai" ? (
          <p className="text-muted-foreground text-xs">
            AI writes each email as plain text, using yours as a guide.
            Formatting and tables are kept only in Template mode.
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <StartFromDialog
            campaignId={campaign.id}
            saved={savedEmails}
            campaigns={pastCampaigns}
            goalLabel={campaign.goalLabel}
          />
          <SaveTemplateButton
            defaultName={campaign.name}
            getEmail={() => ({
              subject,
              body_html: html,
              follow_up_1: followUps ? followUp1 : "",
              follow_up_2: followUps ? followUp2 : "",
            })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email-subject">Subject</Label>
          <Input
            id="email-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={200}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-end justify-between gap-2">
            <Label htmlFor="email-body">Email</Label>
            <span className="text-muted-foreground text-xs">
              Click to insert a blank
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {fields.map((field) => (
              <button
                key={field}
                type="button"
                onClick={() => insert(field)}
                className="bg-mint text-signal-ink hover:bg-mint-strong rounded-full px-2.5 py-1 font-mono text-xs"
              >
                {`{${field}}`}
              </button>
            ))}
          </div>
          <RichEditor
            ref={body}
            label="Email"
            initialHtml={campaign.body_html_template}
            onChange={(change) => {
              setHtml(change.html);
              setText(change.text);
            }}
          />
          {blanks.length ? (
            <ul className="flex flex-col gap-1.5" aria-label="Blanks to check">
              {blanks.map(({ raw, suggestion }) => (
                <li
                  key={raw}
                  className="bg-ember-soft text-ember-ink flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl px-3 py-2 text-xs"
                >
                  <span>
                    <code className="font-mono font-semibold">{`{${raw}}`}</code>{" "}
                    {suggestion
                      ? "isn't a column in your list."
                      : "isn't a column in your list, so it will be left empty. Add the column to your spreadsheet, or type the text in."}
                  </span>
                  {suggestion ? (
                    <button
                      type="button"
                      onClick={() => renameBlank(raw, suggestion)}
                      className="bg-background text-foreground hover:bg-mint inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium"
                    >
                      Use <code className="font-mono">{`{${suggestion}}`}</code>{" "}
                      instead <ArrowRight className="size-3" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-muted-foreground text-xs">
            Add a fallback for empty cells like{" "}
            <code className="font-mono">{"{first_name|there}"}</code>. Paste
            from Word or Google Docs to keep bold, links, lists and tables. Keep
            it short, with one ask.
          </p>
        </div>

        <AttachmentsPanel campaignId={campaign.id} attachments={attachments} />

        <div className="bg-card flex flex-col gap-4 rounded-3xl border p-4">
          <label className="flex items-start justify-between gap-3">
            <span className="flex flex-col">
              <span className="text-sm font-semibold">
                Follow up automatically if there&apos;s no reply
              </span>
              <span className="text-muted-foreground text-xs">
                Day 3 and day 7, on a weekday morning. Any reply stops them.
              </span>
            </span>
            <Switch
              checked={followUps}
              onCheckedChange={setFollowUps}
              aria-label="Follow up automatically"
            />
          </label>
          {followUps ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="follow-up-1">Follow-up on day 3</Label>
                <Textarea
                  id="follow-up-1"
                  value={followUp1}
                  onChange={(event) => setFollowUp1(event.target.value)}
                  rows={4}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="follow-up-2">Last follow-up on day 7</Label>
                <Textarea
                  id="follow-up-2"
                  value={followUp2}
                  onChange={(event) => setFollowUp2(event.target.value)}
                  rows={4}
                />
              </div>
            </>
          ) : null}
        </div>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
        <div className="bg-card flex flex-col gap-3 rounded-3xl border p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground font-mono text-xs tracking-wider uppercase">
              Preview{mode === "ai" ? " · before AI" : ""}
            </span>
            {previewContacts.length > 1 ? (
              <div className="flex gap-1">
                {previewContacts.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewIndex(index)}
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-xs",
                      index === previewIndex &&
                        "bg-primary text-primary-foreground border-primary",
                    )}
                  >
                    {item.first_name ?? item.email.split("@")[0]}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {preview && contact ? (
            <>
              <p className="text-muted-foreground text-xs break-all">
                To: {contact.email}
              </p>
              <p className="font-display font-semibold">
                {preview.subject.text || "(no subject)"}
              </p>
              {mode === "template" ? (
                <div
                  className={cn("overflow-x-auto", EMAIL_CONTENT_CLASS)}
                  // The editor's own output; spreadsheet values are escaped.
                  dangerouslySetInnerHTML={{ __html: preview.html }}
                />
              ) : (
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {preview.body.text}
                </p>
              )}
              {attachments.length ? (
                <p className="text-muted-foreground flex flex-wrap gap-1.5 text-xs">
                  {attachments.map((item) => (
                    <span
                      key={item.id}
                      className="rounded-full border px-2 py-0.5"
                    >
                      📎 {item.file_name}
                    </span>
                  ))}
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-muted-foreground text-sm">
              Add people to see your email filled in for them.
            </p>
          )}
        </div>

        {quality && quality.issues.length ? (
          <div className="flex flex-col gap-2 rounded-3xl border p-4">
            <p className="flex items-center gap-1.5 text-sm font-semibold">
              <CircleAlert className="size-4" /> Worth a look
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              {quality.issues.map((issue) => (
                <li
                  key={issue.message}
                  className={
                    issue.severity === "error"
                      ? "text-destructive"
                      : "text-muted-foreground"
                  }
                >
                  • {issue.message}
                </li>
              ))}
            </ul>
          </div>
        ) : quality ? (
          <p className="bg-mint text-signal-ink rounded-2xl px-4 py-3 text-sm font-medium">
            Looks good: short, one ask, polite opt-out.
          </p>
        ) : null}

        {unsentDrafts ? (
          <label className="flex items-start gap-2 text-sm">
            <Checkbox
              checked={replace}
              onCheckedChange={(value) => setReplace(value === true)}
              className="mt-0.5"
              aria-label="Replace unsent drafts"
            />
            Replace the {unsentDrafts} unsent{" "}
            {unsentDrafts === 1 ? "draft" : "drafts"} with this version
          </label>
        ) : null}

        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => save(false)}
          >
            Save
          </Button>
          <Button
            variant="signal"
            disabled={pending || previewContacts.length === 0}
            onClick={() => save(true)}
          >
            {pending ? <Loader2 className="animate-spin" /> : <Wand2 />}
            {progress ?? "Save and write emails"}
          </Button>
        </div>
      </aside>
    </div>
  );
}
