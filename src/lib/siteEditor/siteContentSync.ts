import { Platform } from "react-native";
import siteContentSeed from "@/data/siteContent.json";
import { readAssetRegistry, type UnifiedAssetEntry } from "@/lib/siteEditor/assetRegistry";
import type { SiteDocument } from "@/lib/siteEditor/types";
import { validateSiteDocument } from "@/lib/siteEditor/validate";

export interface SiteContentSnapshot {
  schema: 1;
  updatedAt: string | null;
  pages: Record<string, SiteDocument>;
  assetRegistry: Record<string, UnifiedAssetEntry>;
}

const LOCAL_CONTENT_KEY = "fest_site_content_sync_v1";

export function readSyncedSiteContent(): SiteContentSnapshot {
  const fallback: SiteContentSnapshot = {
    schema: 1,
    updatedAt: null,
    pages: ((siteContentSeed as unknown as { pages?: Record<string, SiteDocument> }).pages ?? {}) as Record<
      string,
      SiteDocument
    >,
    assetRegistry: ((siteContentSeed as unknown as { assetRegistry?: Record<string, UnifiedAssetEntry> })
      .assetRegistry ?? {}) as Record<string, UnifiedAssetEntry>,
  };

  if (Platform.OS !== "web" || typeof localStorage === "undefined") {
    return fallback;
  }

  try {
    const raw = localStorage.getItem(LOCAL_CONTENT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SiteContentSnapshot>;
    return {
      schema: 1,
      updatedAt: parsed.updatedAt ?? fallback.updatedAt,
      pages: { ...fallback.pages, ...(parsed.pages ?? {}) },
      assetRegistry: { ...fallback.assetRegistry, ...(parsed.assetRegistry ?? {}) },
    };
  } catch {
    return fallback;
  }
}

export function getBundledSiteDocFallback(slug: string): SiteDocument | undefined {
  const snapshot = readSyncedSiteContent();
  const candidate = snapshot.pages[slug];
  if (!candidate) return undefined;
  const check = validateSiteDocument(candidate);
  return check.ok ? check.doc : undefined;
}

/**
 * Syncs edited SiteDocument and unified asset registry into local storage
 * and, during local dev (`__DEV__`), pushes to the Metro dev middleware so
 * `src/data/siteContent.json` stays 100% in sync with editor saves/publishes.
 */
export async function syncEditorStateToDevCode(
  slug: string,
  doc: SiteDocument,
  extraAssets?: Record<string, UnifiedAssetEntry>
): Promise<void> {
  const snapshot = readSyncedSiteContent();
  const nextSnapshot: SiteContentSnapshot = {
    schema: 1,
    updatedAt: new Date().toISOString(),
    pages: {
      ...snapshot.pages,
      [slug]: doc,
    },
    assetRegistry: {
      ...snapshot.assetRegistry,
      ...readAssetRegistry(),
      ...(extraAssets ?? {}),
    },
  };

  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    try {
      localStorage.setItem(LOCAL_CONTENT_KEY, JSON.stringify(nextSnapshot));
    } catch {
      // ignore storage quota errors
    }
  }

  if (
    typeof __DEV__ !== "undefined" &&
    __DEV__ &&
    Platform.OS === "web" &&
    typeof fetch !== "undefined"
  ) {
    try {
      await fetch("/__editor/sync-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSnapshot),
      });
    } catch {
      // Non-fatal in static preview / offline modes
    }
  }
}
