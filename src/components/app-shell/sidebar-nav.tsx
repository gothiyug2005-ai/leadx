"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NAV_ITEMS, isActivePath, type NavCounts } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function SidebarNav({ counts = {} }: { counts?: NavCounts }) {
  return <SidebarNavList pathname={usePathname()} counts={counts} />;
}

/** Renders without reading the URL; used as the loading fallback. */
export function SidebarNavList({
  pathname,
  counts = {},
}: {
  pathname: string | null;
  counts?: NavCounts;
}) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-0.5">
      {NAV_ITEMS.map((item) => {
        const active = pathname ? isActivePath(pathname, item.href) : false;
        const count = item.badge ? counts[item.badge] : undefined;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "text-sidebar-foreground flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-white",
              active && "bg-white/10 font-medium text-white",
            )}
          >
            <Icon className="size-4" aria-hidden />
            <span className="flex-1">{item.label}</span>
            {count ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none font-semibold",
                  item.href === "/today"
                    ? "bg-ember text-ember-foreground"
                    : "bg-signal text-signal-foreground",
                )}
              >
                {count > 99 ? "99+" : count}
                <span className="sr-only"> need attention</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
