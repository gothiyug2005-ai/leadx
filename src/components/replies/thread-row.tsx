import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { CLASSIFICATION_LABELS, labelFor } from "@/lib/labels";
import type { ReplyThread } from "@/lib/data/replies";
import { cn } from "@/lib/utils";

export function ThreadRow({
  thread,
  timeZone,
}: {
  thread: ReplyThread;
  timeZone: string;
}) {
  const time = thread.last_message_at
    ? new Intl.DateTimeFormat("en", {
        timeZone,
        month: "short",
        day: "numeric",
      }).format(new Date(thread.last_message_at))
    : "";
  return (
    <li>
      <Link
        href={`/replies/${thread.id}`}
        className={cn(
          "group bg-card hover:border-foreground/30 flex items-center gap-3 rounded-2xl border px-4 py-3 transition-colors",
          thread.needs_attention && "border-ember/50",
        )}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "truncate",
                thread.needs_attention ? "font-semibold" : "font-medium",
              )}
            >
              {[thread.contact?.first_name, thread.contact?.last_name]
                .filter(Boolean)
                .join(" ") ||
                thread.contact?.email ||
                "Unknown"}
            </span>
            {thread.classification ? (
              <Badge
                variant={
                  thread.classification === "opt_out"
                    ? "destructive"
                    : thread.classification === "interested"
                      ? "replied"
                      : "draft"
                }
              >
                {labelFor(CLASSIFICATION_LABELS, thread.classification)}
              </Badge>
            ) : null}
            {thread.is_sample ? <Badge variant="draft">Sample</Badge> : null}
            <span className="text-muted-foreground ml-auto text-xs">
              {time}
            </span>
          </div>
          <span className="text-muted-foreground truncate text-sm">
            {[thread.contact?.company, thread.contact?.campaign?.name]
              .filter(Boolean)
              .join(" · ")}
          </span>
          {thread.snippet ? (
            <span className="text-muted-foreground line-clamp-1 text-sm">
              {thread.snippet}
            </span>
          ) : null}
        </div>
        <ArrowRight
          className="text-muted-foreground size-4 shrink-0 transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </li>
  );
}
