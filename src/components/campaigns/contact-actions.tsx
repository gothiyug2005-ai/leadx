"use client";

import {
  Ban,
  FlaskConical,
  Loader2,
  MoreHorizontal,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useRouter } from "next/navigation";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addContact,
  addSampleContacts,
  doNotContact,
  removeContact,
} from "@/lib/actions/contacts";

const FIELDS = [
  ["email", "Email", true],
  ["first_name", "First name", false],
  ["last_name", "Last name", false],
  ["company", "Company", false],
  ["role", "Role", false],
  ["note", "Something you know about them", false],
] as const;

export function AddContactDialog({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await addContact(campaignId, values);
      if (!result.ok) return setError(result.error);
      const name = values.first_name?.trim() || values.email?.trim();
      toast.success(name ? `${name} added` : "Added");
      setValues({});
      setError(null);
      setOpen(false);
      // Update the list in the background; the dialog doesn't wait for it.
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus /> Add a person
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={save} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Add a person</DialogTitle>
            <DialogDescription>
              Only the email is required. The rest makes the email personal.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map(([key, label, required]) => (
              <div
                key={key}
                className={
                  key === "email" || key === "note"
                    ? "flex flex-col gap-1.5 sm:col-span-2"
                    : "flex flex-col gap-1.5"
                }
              >
                <Label htmlFor={`contact-${key}`}>{label}</Label>
                <Input
                  id={`contact-${key}`}
                  type={key === "email" ? "email" : "text"}
                  required={required}
                  value={values[key] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({
                      ...current,
                      [key]: event.target.value,
                    }))
                  }
                />
              </div>
            ))}
          </div>
          {error ? (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              Add
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SampleContactsButton({ campaignId }: { campaignId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await addSampleContacts(campaignId);
          if (!result.ok) toast.error(result.error);
          else toast.success("Added 5 sample people");
        })
      }
    >
      {pending ? <Loader2 className="animate-spin" /> : <FlaskConical />}
      Try with sample people
    </Button>
  );
}

export function ContactMenu({
  contactId,
  name,
}: {
  contactId: string;
  name: string;
}) {
  const [pending, startTransition] = useTransition();
  function run(
    action: () => Promise<{ ok: boolean; error?: string }>,
    done: string,
  ) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) toast.error(result.error ?? "Something went wrong.");
      else toast.success(done);
    });
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Actions for ${name}`}
          disabled={pending}
        >
          {pending ? <Loader2 className="animate-spin" /> : <MoreHorizontal />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onSelect={() =>
            run(() => doNotContact(contactId), "Will never be emailed")
          }
        >
          <Ban /> Never email
        </DropdownMenuItem>
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => run(() => removeContact(contactId), "Removed")}
        >
          <Trash2 /> Remove from campaign
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
