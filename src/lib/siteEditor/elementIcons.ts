import type { ComponentType, ForwardRefExoticComponent } from "react";
import type { ProStyleConfig } from "./types";
import {
  ArrowRight,
  ArrowUp,
  Award,
  BadgeCheck,
  Bell,
  BookOpen,
  Calendar,
  ChartBar,
  Clock,
  Compass,
  Crown,
  Download,
  FileText,
  Flame,
  FolderDown,
  Gavel,
  Globe,
  Home,
  Images,
  ListChecks,
  Mail,
  MapPin,
  Medal,
  MessageCircle,
  Mic2,
  Palette,
  Phone,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  User,
  UserCheck,
  Users,
} from "@/components/ui/Icons";
import HeartIcon from "lucide-react-native/dist/esm/icons/heart.js";
import MusicIcon from "lucide-react-native/dist/esm/icons/music.js";
import ZapIcon from "lucide-react-native/dist/esm/icons/zap.js";

export type ElementIconComponent =
  | ComponentType<{
      size?: string | number;
      color?: string;
    }>
  | ForwardRefExoticComponent<any>;

export interface ElementIconDef {
  id: string;
  label: string;
  category: "Festival" | "Navigation" | "Awards" | "Media" | "Decor";
  Component: ElementIconComponent;
}

export const ELEMENT_ICONS: readonly ElementIconDef[] = [
  { id: "trophy", label: "Trophy", category: "Awards", Component: Trophy },
  { id: "medal", label: "Medal", category: "Awards", Component: Medal },
  { id: "award", label: "Award", category: "Awards", Component: Award },
  { id: "crown", label: "Crown", category: "Awards", Component: Crown },
  { id: "star", label: "Star", category: "Awards", Component: Star },
  { id: "badge-check", label: "Verified", category: "Awards", Component: BadgeCheck },
  { id: "sparkles", label: "Sparkles", category: "Decor", Component: Sparkles },
  { id: "flame", label: "Flame", category: "Decor", Component: Flame },
  { id: "heart", label: "Heart", category: "Decor", Component: HeartIcon as ElementIconComponent },
  { id: "zap", label: "Flash", category: "Decor", Component: ZapIcon as ElementIconComponent },
  { id: "palette", label: "Palette", category: "Festival", Component: Palette },
  { id: "mic", label: "Stage Mic", category: "Festival", Component: Mic2 },
  { id: "music", label: "Music", category: "Festival", Component: MusicIcon as ElementIconComponent },
  { id: "book-open", label: "Literature", category: "Festival", Component: BookOpen },
  { id: "calendar", label: "Schedule", category: "Navigation", Component: Calendar },
  { id: "clock", label: "Timer", category: "Navigation", Component: Clock },
  { id: "list-checks", label: "Programs", category: "Navigation", Component: ListChecks },
  { id: "chart-bar", label: "Scoreboard", category: "Navigation", Component: ChartBar },
  { id: "users", label: "Teams", category: "Navigation", Component: Users },
  { id: "user-check", label: "Find Me", category: "Navigation", Component: UserCheck },
  { id: "user", label: "Portal", category: "Navigation", Component: User },
  { id: "shield", label: "Admin", category: "Navigation", Component: Shield },
  { id: "shield-check", label: "Security", category: "Navigation", Component: ShieldCheck },
  { id: "gavel", label: "Judge", category: "Navigation", Component: Gavel },
  { id: "search", label: "Search", category: "Navigation", Component: Search },
  { id: "folder-down", label: "Downloads", category: "Media", Component: FolderDown },
  { id: "download", label: "Download", category: "Media", Component: Download },
  { id: "file-text", label: "Document", category: "Media", Component: FileText },
  { id: "images", label: "Gallery", category: "Media", Component: Images },
  { id: "home", label: "Home", category: "Navigation", Component: Home },
  { id: "compass", label: "Explore", category: "Navigation", Component: Compass },
  { id: "map-pin", label: "Venue", category: "Navigation", Component: MapPin },
  { id: "phone", label: "Phone", category: "Navigation", Component: Phone },
  { id: "mail", label: "Email", category: "Navigation", Component: Mail },
  { id: "message-circle", label: "Message", category: "Navigation", Component: MessageCircle },
  { id: "arrow-up", label: "Back Up", category: "Navigation", Component: ArrowUp },
  { id: "bell", label: "Alerts", category: "Navigation", Component: Bell },
  { id: "globe", label: "Web", category: "Navigation", Component: Globe },
  { id: "arrow-right", label: "Arrow", category: "Navigation", Component: ArrowRight },
];

const ICON_MAP = new Map<string, ElementIconComponent>(
  ELEMENT_ICONS.map((entry) => [entry.id, entry.Component])
);

export function getElementIconComponent(
  name?: string | null
): ElementIconComponent | null {
  if (!name || name === "none") return null;
  return ICON_MAP.get(name) ?? null;
}

export interface ContextualStyleMeta {
  iconName: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

export function getContextualIconAndColor(
  label?: string,
  href?: string
): ContextualStyleMeta {
  const h = (href ?? "").toLowerCase();
  const t = (label ?? "").toLowerCase();

  if (h.includes("/results") || t.includes("result") || t.includes("winner")) {
    return {
      iconName: "medal",
      color: "#FFFFFF",
      bgColor: "#0038FF",
      borderColor: "#0038FF",
    };
  }
  if (h.includes("/leaderboard") || t.includes("score") || t.includes("leader")) {
    return {
      iconName: "trophy",
      color: "#FFFFFF",
      bgColor: "#0038FF",
      borderColor: "#0038FF",
    };
  }
  if (h.includes("/programs") || t.includes("program") || t.includes("event")) {
    return {
      iconName: "list-checks",
      color: "#FFFFFF",
      bgColor: "#E6007E",
      borderColor: "#E6007E",
    };
  }
  if (h.includes("/schedule") || t.includes("schedule") || t.includes("time")) {
    return {
      iconName: "calendar",
      color: "#FFFFFF",
      bgColor: "#00A878",
      borderColor: "#00A878",
    };
  }
  if (h.includes("/candidate-search") || t.includes("find me") || t.includes("chest")) {
    return {
      iconName: "user-check",
      color: "#FFFFFF",
      bgColor: "#E6007E",
      borderColor: "#E6007E",
    };
  }
  if (h.includes("/downloads") || t.includes("download") || t.includes("circular")) {
    return {
      iconName: "folder-down",
      color: "#FFFFFF",
      bgColor: "#FF5500",
      borderColor: "#FF5500",
    };
  }
  if (h.includes("/gallery") || t.includes("gallery") || t.includes("photo")) {
    return {
      iconName: "images",
      color: "#FFFFFF",
      bgColor: "#00A878",
      borderColor: "#00A878",
    };
  }
  if (h.includes("/admin") || t.includes("admin")) {
    return {
      iconName: "shield",
      color: "#FFFFFF",
      bgColor: "#0038FF",
      borderColor: "#0038FF",
    };
  }
  if (h.includes("/judge") || t.includes("judge")) {
    return {
      iconName: "gavel",
      color: "#FFFFFF",
      bgColor: "#E6007E",
      borderColor: "#E6007E",
    };
  }
  if (h.includes("/team") || t.includes("team")) {
    return {
      iconName: "users",
      color: "#FFFFFF",
      bgColor: "#00A878",
      borderColor: "#00A878",
    };
  }
  if (h.includes("/candidate") || t.includes("candidate")) {
    return {
      iconName: "award",
      color: "#FFFFFF",
      bgColor: "#FF5500",
      borderColor: "#FF5500",
    };
  }
  if (h.includes("/login") || t.includes("portal")) {
    return {
      iconName: "shield-check",
      color: "#FFFFFF",
      bgColor: "#00A878",
      borderColor: "#00A878",
    };
  }
  if (t.includes("theme") || t.includes("fiesta") || t.includes("art")) {
    return {
      iconName: "sparkles",
      color: "#FFFFFF",
      bgColor: "#E6007E",
      borderColor: "#E6007E",
    };
  }
  return {
    iconName: "compass",
    color: "#FFFFFF",
    bgColor: "#0038FF",
    borderColor: "#0038FF",
  };
}

export interface ColorPalettePreset {
  id: string;
  label: string;
  iconColor: string;
  bgColor: string;
  borderColor: string;
}

export const HARMONIOUS_COLOR_PALETTES: readonly ColorPalettePreset[] = [
  {
    id: "cobalt",
    label: "Cobalt",
    iconColor: "#FFFFFF",
    bgColor: "#0038FF",
    borderColor: "#3B82F6",
  },
  {
    id: "magenta",
    label: "Magenta",
    iconColor: "#FFFFFF",
    bgColor: "#E6007E",
    borderColor: "#F472B6",
  },
  {
    id: "emerald",
    label: "Emerald",
    iconColor: "#FFFFFF",
    bgColor: "#00A878",
    borderColor: "#34D399",
  },
  {
    id: "amber",
    label: "Sunset",
    iconColor: "#FFFFFF",
    bgColor: "#FF5500",
    borderColor: "#FB923C",
  },
  {
    id: "soft-blue",
    label: "Ice Tint",
    iconColor: "#0038FF",
    bgColor: "#EFF6FF",
    borderColor: "#93C5FD",
  },
  {
    id: "glass-dark",
    label: "Obsidian",
    iconColor: "#38BDF8",
    bgColor: "#0F172A",
    borderColor: "#334155",
  },
];

export const DEFAULT_PRO_STYLE: ProStyleConfig = {
  padding: { top: 0, right: 0, bottom: 0, left: 0, linked: true },
  margin: { top: 0, right: 0, bottom: 0, left: 0, linked: true },
  borderRadius: { tl: 0, tr: 0, br: 0, bl: 0, linked: true },
  blendMode: "normal",
  clipMask: "none",
  flipX: false,
  flipY: false,
  rotate3d: { x: 0, y: 0, perspective: 800 },
  adjustments: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    warmth: 0,
    blur: 0,
    vignette: 0,
  },
  visibility: { mobile: true, desktop: true },
};

/** Build a complete ProStyleConfig with optional overrides merged cleanly. */
export function makeDefaultProStyle(
  overrides?: Partial<ProStyleConfig>
): ProStyleConfig {
  return {
    ...DEFAULT_PRO_STYLE,
    ...overrides,
    padding: { ...DEFAULT_PRO_STYLE.padding, ...(overrides?.padding ?? {}) },
    margin: { ...DEFAULT_PRO_STYLE.margin, ...(overrides?.margin ?? {}) },
    borderRadius: {
      ...DEFAULT_PRO_STYLE.borderRadius,
      ...(overrides?.borderRadius ?? {}),
    },
    rotate3d: { ...DEFAULT_PRO_STYLE.rotate3d, ...(overrides?.rotate3d ?? {}) },
    adjustments: {
      ...DEFAULT_PRO_STYLE.adjustments,
      ...(overrides?.adjustments ?? {}),
    },
    visibility: {
      ...DEFAULT_PRO_STYLE.visibility,
      ...(overrides?.visibility ?? {}),
    },
  };
}
