import type { CampaignStats } from "@/lib/data/campaigns";
import { cn } from "@/lib/utils";

/** The headline numbers for a campaign or for everything. Replies are the hero. */
export function StatTiles({ stats }: { stats: CampaignStats }) {
  const tiles = [
    { label: "People", value: stats.contacts },
    { label: "Emails sent", value: stats.sent },
    { label: "Replies", value: stats.replied, hero: true },
    {
      label: "Reply rate",
      value: stats.replyRate === null ? "–" : `${stats.replyRate}%`,
    },
    { label: "Meetings", value: stats.meetings },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className={cn(
            "bg-card flex flex-col gap-1 rounded-2xl border p-4",
            tile.hero && "bg-sidebar border-transparent text-[#F6F4EE]",
          )}
        >
          <dt
            className={cn(
              "text-muted-foreground text-xs",
              tile.hero && "text-sidebar-foreground",
            )}
          >
            {tile.label}
          </dt>
          <dd
            className={cn(
              "font-display text-3xl font-bold tracking-tight",
              tile.hero && "text-signal",
            )}
          >
            {tile.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
