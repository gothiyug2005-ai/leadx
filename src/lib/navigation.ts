import {
  BarChart3,
  BookUser,
  CornerUpLeft,
  Mail,
  Settings,
  Sun,
  type LucideIcon,
} from "lucide-react";

export type NavBadgeKey = "replies";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone tab bar. Settings lives in the account menu there. */
  inTabBar: boolean;
  badge?: NavBadgeKey;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/today", label: "Today", icon: Sun, inTabBar: true },
  { href: "/campaigns", label: "Campaigns", icon: Mail, inTabBar: true },
  { href: "/contacts", label: "Contacts", icon: BookUser, inTabBar: true },
  {
    href: "/replies",
    label: "Replies",
    icon: CornerUpLeft,
    inTabBar: true,
    badge: "replies",
  },
  { href: "/results", label: "Results", icon: BarChart3, inTabBar: true },
  { href: "/settings", label: "Settings", icon: Settings, inTabBar: false },
];

export type NavCounts = Partial<Record<NavBadgeKey, number>>;

export function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
