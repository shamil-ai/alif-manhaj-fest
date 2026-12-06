import {
  BadgeCheck,
  Calendar,
  ChartBar,
  Compass,
  FolderDown,
  Home,
  Images,
  ListChecks,
  Medal,
  ShieldCheck,
  UserCheck,
} from "@/components/ui/Icons";

type IconComp = typeof Home;

/**
 * Strictly 1:1 unique Lucide icon mapping per public route/section link.
 * Guarantees zero duplicate icons across navigation menus and footer links.
 */
export const ROUTE_UNIQUE_ICONS: Record<string, IconComp> = {
  "/": Home,
  "/leaderboard": ChartBar,
  "/programs": ListChecks,
  "/schedule": Calendar,
  "/results": Medal,
  "/candidate-search": UserCheck,
  "/downloads": FolderDown,
  "/gallery": Images,
  "/login": ShieldCheck,
  verified: BadgeCheck,
};

export function getRouteUniqueIcon(href?: string): IconComp {
  if (href && href in ROUTE_UNIQUE_ICONS) {
    return ROUTE_UNIQUE_ICONS[href];
  }
  return Compass;
}
