"use client";

import { FileSpreadsheet, Loader2, Upload, X } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { importContacts } from "@/lib/actions/contacts";
import {
  MAX_CONTACTS,
  SKIP_REASON_LABELS,
  buildContacts,
  cleanTable,
  mapColumns,
  parseCsvText,
  validateContacts,
  type ColumnKey,
  type ColumnMap,
} from "@/lib/contacts/sheet";
import { cn } from "@/lib/utils";

const FIELDS: { key: ColumnKey; label: string }[] = [
  { key: "email", label: "Email" },
  { key: "first_name", label: "First name" },
  { key: "last_name", label: "Last name" },
  { key: "full_name", label: "Full name" },
  { key: "company", label: "Company" },
  { key: "role", label: "Role" },
  { key: "note", label: "Note" },
];

const MAX_BYTES = 5 * 1024 * 1024;

async function readFile(file: File): Promise<string[][]> {
  if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import("read-excel-file/browser");
    return cleanTable((await readSheet(file)) as unknown[][]);
  }
  return parseCsvText(await file.text());
}

export function UploadContacts({
  campaignId,
  existingEmails,
}: {
  campaignId: string;
  existingEmails: string[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [table, setTable] = useState<string[][] | null>(null);
  const [map, setMap] = useState<ColumnMap>({});
  const [confirmed, setConfirmed] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function load(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES) return setError("That file is over 5 MB.");
    if (!/\.(csv|txt|xlsx)$/i.test(file.name))
      return setError("Upload a .csv or .xlsx file.");
    try {
      const rows = await readFile(file);
      if (rows.length < 2)
        return setError("The file needs a header row and at least one person.");
      setFileName(file.name);
      setTable(rows);
      setMap(mapColumns(rows[0]!));
      setConfirmed(false);
    } catch {
      setError("LeadX could not read that file. Try saving it as CSV.");
    }
  }

  function reset() {
    setTable(null);
    setFileName(null);
    setMap({});
    if (input.current) input.current.value = "";
  }

  const headers = table?.[0] ?? [];
  const drafts = table ? buildContacts(table, map) : [];
  const checked = validateContacts(drafts, {
    existingEmails: new Set(existingEmails),
    suppressed: new Set(),
  });

  function save() {
    if (map.email === undefined)
      return setError("Choose which column has the email addresses.");
    if (!confirmed)
      return setError(
        "Confirm you have a good reason to contact these people.",
      );
    setError(null);
    startTransition(async () => {
      const result = await importContacts(campaignId, {
        fileName: fileName ?? "",
        rows: checked.ready,
        skipped: checked.skipped,
        confirmed: true,
      });
      if (!result.ok) return setError(result.error);
      toast.success(
        `Added ${result.data.imported} ${result.data.imported === 1 ? "person" : "people"}` +
          (result.data.skipped.length
            ? `, skipped ${result.data.skipped.length}`
            : ""),
      );
      reset();
    });
  }

  if (!table) {
    return (
      <div className="flex flex-col gap-2">
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void load(event.dataTransfer.files[0]);
          }}
          className={cn(
            "bg-card hover:border-foreground/40 flex cursor-pointer flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center transition-colors",
            dragging && "border-signal bg-mint/40",
          )}
        >
          <span className="bg-mint text-signal-ink grid size-12 place-items-center rounded-2xl">
            <Upload className="size-5" aria-hidden />
          </span>
          <span className="font-display text-xl font-bold">
            Drop your spreadsheet here
          </span>
          <span className="text-muted-foreground max-w-md text-sm">
            CSV or Excel (.xlsx). One person per row with an email column.
            Names, company, role and a note make emails more personal.
          </span>
          <span className="bg-primary text-primary-foreground rounded-full px-4 py-2 text-sm font-semibold">
            Choose file
          </span>
          <input
            ref={input}
            type="file"
            accept=".csv,.txt,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(event) => void load(event.target.files?.[0])}
          />
        </label>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  const preview = drafts.slice(0, 5);
  return (
    <div className="bg-card flex flex-col gap-5 rounded-3xl border p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 font-semibold">
          <FileSpreadsheet className="text-signal-ink size-5 shrink-0" />
          <span className="truncate">{fileName}</span>
          <span className="text-muted-foreground text-sm font-normal">
            {table.length - 1} rows
          </span>
        </span>
        <Button variant="ghost" size="sm" onClick={reset}>
          <X /> Choose another
        </Button>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Match your columns</p>
        <div className="grid gap-2 sm:grid-cols-4">
          {FIELDS.map((field) => (
            <label key={field.key} className="flex flex-col gap-1 text-xs">
              <span className="text-muted-foreground">
                {field.label}
                {field.key === "email" ? " *" : ""}
              </span>
              <select
                className="bg-background h-9 rounded-xl border px-2 text-sm"
                value={map[field.key] ?? ""}
                onChange={(event) =>
                  setMap((current) => {
                    const next = { ...current };
                    if (event.target.value === "") delete next[field.key];
                    else next[field.key] = Number(event.target.value);
                    return next;
                  })
                }
              >
                <option value="">Not in file</option>
                {headers.map((header, index) => (
                  <option key={index} value={index}>
                    {header || `Column ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Other columns are kept too, and can be used in your email as{" "}
          <code className="font-mono">{"{column_name}"}</code>.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-muted-foreground font-mono text-[11px] tracking-wider uppercase">
            <tr>
              <th className="px-3 py-2">Row</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Company</th>
              <th className="px-3 py-2">Role</th>
            </tr>
          </thead>
          <tbody>
            {preview.map((draft) => (
              <tr key={draft.row} className="border-t">
                <td className="text-muted-foreground px-3 py-2 font-mono">
                  {draft.row}
                </td>
                <td className="px-3 py-2">{draft.email || "–"}</td>
                <td className="px-3 py-2">
                  {[draft.first_name, draft.last_name]
                    .filter(Boolean)
                    .join(" ") || "–"}
                </td>
                <td className="px-3 py-2">{draft.company ?? "–"}</td>
                <td className="px-3 py-2">{draft.role ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        <span className="bg-mint text-signal-ink rounded-full px-3 py-1 font-medium">
          {checked.ready.length} ready
        </span>
        {Object.entries(
          checked.skipped.reduce<Record<string, number>>((counts, skip) => {
            counts[skip.reason] = (counts[skip.reason] ?? 0) + 1;
            return counts;
          }, {}),
        ).map(([reason, count]) => (
          <span
            key={reason}
            className="bg-ember-soft text-ember-ink rounded-full px-3 py-1 font-medium"
          >
            {count} skipped:{" "}
            {SKIP_REASON_LABELS[reason as keyof typeof SKIP_REASON_LABELS]}
          </span>
        ))}
      </div>
      {drafts.length > MAX_CONTACTS ? (
        <p className="text-muted-foreground text-xs">
          Only the first {MAX_CONTACTS} people are added per upload.
        </p>
      ) : null}

      <label className="flex items-start gap-2 rounded-2xl border p-3 text-sm">
        <Checkbox
          checked={confirmed}
          onCheckedChange={(value) => setConfirmed(value === true)}
          className="mt-0.5"
          aria-label="I have a good reason to contact these people"
        />
        <span>
          I have a genuine reason to contact these people, and I&apos;ll stop if
          anyone asks me to.
        </span>
      </label>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button
          variant="signal"
          onClick={save}
          disabled={pending || checked.ready.length === 0}
        >
          {pending ? <Loader2 className="animate-spin" /> : null}
          Add {checked.ready.length}{" "}
          {checked.ready.length === 1 ? "person" : "people"}
        </Button>
      </div>
    </div>
  );
}
