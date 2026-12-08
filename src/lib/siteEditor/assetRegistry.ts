import { FESTIVAL_CONFIG } from "@/config/festival";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import { supabase } from "@/lib/supabase";

export const UNIFIED_STORAGE_BUCKET = "site-assets";
export const UNIFIED_LOCAL_ASSET_PREFIX = "/uploads/images/";
const ASSET_REGISTRY_STORAGE_KEY = "fest_editor_asset_registry_v1";

export type UploadAssetCategory = "images" | "fonts" | "icons" | "media";

const IMAGE_UPLOAD_EXTS = new Set(["png", "jpg", "jpeg", "webp", "gif", "avif"]);
const FONT_UPLOAD_EXTS = new Set(["woff2", "woff", "ttf", "otf"]);
const ICON_UPLOAD_EXTS = new Set(["svg"]);

export function sanitizeUploadFilename(
  rawFilename: string,
  fallbackExt = "bin"
): string {
  const base = (String(rawFilename || "").split(/[\\/]/).pop() || "").trim();
  const lastDot = base.lastIndexOf(".");
  const rawStem = lastDot > 0 ? base.slice(0, lastDot) : base;
  const rawExt = lastDot > 0 ? base.slice(lastDot + 1) : fallbackExt;

  const cleanStem =
    rawStem
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^[-.]+|[-.]+$/g, "")
      .slice(0, 64) || `asset-${Date.now().toString(36)}`;
  const cleanExt =
    rawExt
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "") || fallbackExt;

  return `${cleanStem}.${cleanExt}`;
}

export function resolveOrganizedUploadPaths(
  rawFilename: string,
  fallbackExt = "bin"
): {
  category: UploadAssetCategory;
  sanitizedFilename: string;
  repoPath: string;
  publicUrl: string;
} {
  const sanitizedFilename = sanitizeUploadFilename(rawFilename, fallbackExt);
  const ext = sanitizedFilename.includes(".")
    ? sanitizedFilename.split(".").pop()!.toLowerCase()
    : "";

  let category: UploadAssetCategory = "media";
  if (IMAGE_UPLOAD_EXTS.has(ext)) category = "images";
  else if (FONT_UPLOAD_EXTS.has(ext)) category = "fonts";
  else if (ICON_UPLOAD_EXTS.has(ext)) category = "icons";

  const repoPath = `public/uploads/${category}/${sanitizedFilename}`;
  const publicUrl = `/uploads/${category}/${sanitizedFilename}`;
  return { category, sanitizedFilename, repoPath, publicUrl };
}

export interface UnifiedAssetEntry {
  filename: string;
  storagePath: string;
  localPath: string;
  publicUrl: string;
  bytes?: number;
  width?: number;
  height?: number;
  compressed?: boolean;
  uploadedAt: string;
}

export function buildUnifiedStoragePath(
  filename: string,
  tenantId = FESTIVAL_CONFIG.defaultTenantId
): string {
  const cleanName = filename
    .replace(/^\/+/, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const safeName = cleanName || `asset-${Date.now().toString(36)}.webp`;
  return `${tenantId}/editor/${safeName}`;
}

export function resolveUnifiedAssetUrl(
  pathOrUrl?: string | null,
  builtinId?: string | null
): string | undefined {
  if (builtinId) {
    const b = getBuiltinAsset(builtinId);
    if (b?.url) return b.url;
  }
  if (!pathOrUrl || typeof pathOrUrl !== "string") return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("public/")) {
    return "/" + trimmed.slice("public/".length);
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/")
  ) {
    return trimmed;
  }
  return supabase.storage.from(UNIFIED_STORAGE_BUCKET).getPublicUrl(trimmed).data
    .publicUrl;
}

export function readAssetRegistry(): Record<string, UnifiedAssetEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ASSET_REGISTRY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? (parsed as Record<string, UnifiedAssetEntry>)
      : {};
  } catch {
    return {};
  }
}

export function registerUploadedAsset(entry: UnifiedAssetEntry): Record<string, UnifiedAssetEntry> {
  const current = readAssetRegistry();
  const next = {
    ...current,
    [entry.storagePath]: entry,
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(ASSET_REGISTRY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}
