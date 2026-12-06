import { FESTIVAL_CONFIG } from "@/config/festival";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import { supabase } from "@/lib/supabase";

export const UNIFIED_STORAGE_BUCKET = "site-assets";
export const UNIFIED_LOCAL_ASSET_PREFIX = "/assets/editor/";
const ASSET_REGISTRY_STORAGE_KEY = "fest_editor_asset_registry_v1";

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
