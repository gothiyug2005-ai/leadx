"use client";

import { Loader2, MoreHorizontal, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteCampaign } from "@/lib/actions/campaigns";

/** Campaign actions: for now, delete (with a clear confirmation). */
export function CampaignMenu({
  campaignId,
  name,
  sent,
}: {
  campaignId: string;
  name: string;
  sent: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={`Actions for ${name}`}
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setConfirming(true)}
          >
            <Trash2 /> Delete campaign
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &ldquo;{name}&rdquo;?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the campaign, its people, drafts, scheduled emails,
              follow-ups, conversations and attached files from LeadX. It
              can&apos;t be undone.
              {sent
                ? ` The ${sent} ${sent === 1 ? "email" : "emails"} already sent stay in your Gmail.`
                : ""}{" "}
              Your never-email list is kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Keep it</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => startTransition(() => deleteCampaign(campaignId))}
            >
              {pending ? <Loader2 className="animate-spin" /> : <Trash2 />}{" "}
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
