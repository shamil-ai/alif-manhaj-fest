import type { ResponsiveBreakpointKey } from "@/lib/siteEditor/types";

export type DeviceCategory = "custom" | "mobile" | "tablet" | "desktop";

export interface DevicePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  category: DeviceCategory;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  { id: "custom", label: "Custom", width: 390, height: 844, category: "custom" },
  { id: "iphone-se", label: "iPhone SE", width: 375, height: 667, category: "mobile" },
  { id: "iphone-8", label: "iPhone 8", width: 375, height: 667, category: "mobile" },
  { id: "iphone-8-plus", label: "iPhone 8+", width: 414, height: 736, category: "mobile" },
  { id: "iphone-x", label: "iPhone X", width: 375, height: 812, category: "mobile" },
  { id: "galaxy-s5", label: "Galaxy S5", width: 360, height: 640, category: "mobile" },
  { id: "pixel-2", label: "Pixel 2", width: 411, height: 731, category: "mobile" },
  { id: "pixel-2-xl", label: "Pixel 2 XL", width: 411, height: 823, category: "mobile" },
  { id: "nexus-5x", label: "Nexus 5X", width: 412, height: 732, category: "mobile" },
  { id: "nexus-6p", label: "Nexus 6P", width: 412, height: 732, category: "mobile" },
  { id: "ipad", label: "iPad", width: 768, height: 1024, category: "tablet" },
  { id: "ipad-pro", label: "iPad Pro", width: 1024, height: 1366, category: "tablet" },
  { id: "nexus-7", label: "Nexus 7", width: 600, height: 960, category: "tablet" },
  { id: "nexus-10", label: "Nexus 10", width: 800, height: 1280, category: "tablet" },
  { id: "laptop", label: "Laptop", width: 1024, height: 768, category: "desktop" },
  { id: "laptop-l", label: "Laptop L", width: 1440, height: 900, category: "desktop" },
  { id: "laptop-xl", label: "Laptop XL", width: 1920, height: 1080, category: "desktop" },
  { id: "uhd-4k", label: "UHD 4K", width: 2560, height: 1440, category: "desktop" },
];

export const VIEWPORT_WIDTH_MIN = 320;
export const VIEWPORT_WIDTH_MAX = 2560;
export const VIEWPORT_HEIGHT_MIN = 480;
export const VIEWPORT_HEIGHT_MAX = 1600;
export const VIEWPORT_SCALE_MIN = 0.12;
export const VIEWPORT_SCALE_SLIDER_MIN = 0.2;
export const VIEWPORT_SCALE_MAX = 1.5;

export function classifyViewportBreakpoint(width: number): ResponsiveBreakpointKey {
  if (width < 768) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

export function getCanonicalArtboardWidth(bp: ResponsiveBreakpointKey): number {
  if (bp === "desktop") return 1280;
  if (bp === "tablet") return 768;
  return 390;
}

export function computeAutoFitZoom(
  viewportWidth: number,
  containerWidth: number,
  isWide = false,
  layersOpen = false
): number {
  const safeViewportW = Math.max(VIEWPORT_WIDTH_MIN, viewportWidth);
  const avail = isWide
    ? Math.max(320, containerWidth - (layersOpen ? 360 : 80))
    : Math.max(260, containerWidth - 28);
  const raw = avail / safeViewportW;
  return Math.round(Math.min(VIEWPORT_SCALE_MAX, Math.max(VIEWPORT_SCALE_MIN, raw)) * 100) / 100;
}

export function getDeviceBadgeLabel(
  presetId: string,
  viewportWidth: number
): string {
  const bp = classifyViewportBreakpoint(viewportWidth);
  const preset = DEVICE_PRESETS.find((p) => p.id === presetId);
  if (preset && preset.id !== "custom") {
    return `${preset.label} ${viewportWidth}px`;
  }
  const bpName =
    bp === "desktop" ? "Desktop" : bp === "tablet" ? "Tablet" : "Mobile";
  return `${bpName} ${viewportWidth}px`;
}
