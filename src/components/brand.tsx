import { cn } from "@/lib/utils";

const SIZES = {
  sm: { word: "text-lg", tile: "size-6 rounded-[7px] text-sm" },
  md: { word: "text-2xl", tile: "size-8 rounded-[9px] text-lg" },
  lg: { word: "text-6xl", tile: "size-20 rounded-[22px] text-5xl" },
} as const;

/**
 * The LeadX logo: "lead" plus a bold X in a tilted signal-green tile.
 * The word follows the surrounding text colour, so it works on ink and paper.
 */
export function Brand({
  className,
  size = "md",
  iconOnly = false,
}: {
  className?: string;
  size?: keyof typeof SIZES;
  iconOnly?: boolean;
}) {
  const sizes = SIZES[size];
  return (
    <span
      role="img"
      aria-label="LeadX"
      className={cn(
        "font-display inline-flex items-center gap-1.5 leading-none font-bold tracking-[-0.04em]",
        sizes.word,
        className,
      )}
    >
      {iconOnly ? null : <span aria-hidden>lead</span>}
      <span
        aria-hidden
        className={cn(
          "bg-signal text-signal-foreground grid -rotate-6 place-items-center tracking-normal",
          sizes.tile,
        )}
      >
        X
      </span>
    </span>
  );
}
