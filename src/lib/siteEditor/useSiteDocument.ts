import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useQuery } from "@tanstack/react-query";
import {
  adminGetDraft,
  adminGetSitePage,
  getPublicSitePage,
} from "@/lib/api/siteEditorApi";
import { buildDefaultHomeDocument } from "@/lib/siteEditor/defaultDocument";
import { getBundledSiteDocFallback } from "@/lib/siteEditor/siteContentSync";
import { SAMPLE_SITE_DOCUMENT } from "@/lib/siteEditor/__fixtures__/sampleDocument";
import type { SiteDocument } from "@/lib/siteEditor/types";
import { validateSiteDocument } from "@/lib/siteEditor/validate";
import { isSuperAdminRole, useAuthStore } from "@/stores/useAuthStore";

const CACHE_PREFIX = "fest_site_doc_v1_";

function readCachedSiteDoc(slug: string): SiteDocument | undefined {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") {
    return undefined;
  }
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${slug}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as unknown;
    const check = validateSiteDocument(parsed);
    return check.ok ? check.doc : undefined;
  } catch {
    return undefined;
  }
}

function writeCachedSiteDoc(slug: string, doc: SiteDocument): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(`${CACHE_PREFIX}${slug}`, JSON.stringify(doc));
  } catch {
    // Ignore storage quota errors
  }
}

function isSampleQueryActive(): boolean {
  if (!__DEV__ || Platform.OS !== "web" || typeof window === "undefined") {
    return false;
  }
  try {
    return new URLSearchParams(window.location.search).get("siteDoc") === "sample";
  } catch {
    return false;
  }
}

export function getSiteDocQueryKey(slug: string, preview = false) {
  return ["public-site-document", slug, preview ? "preview" : "live"] as const;
}

/**
 * Loads a published SiteDocument (or admin draft when preview=true).
 * First paint uses localStorage cache or code defaults so layout never jumps.
 */
export function useSiteDocument(
  slug = "home",
  opts?: { preview?: boolean }
): {
  document: SiteDocument;
  isDraftPreview: boolean;
  isFetching: boolean;
  hasCustomDoc: boolean;
} {
  const profile = useAuthStore((s) => s.profile);
  const canPreview =
    Boolean(opts?.preview) &&
    isSuperAdminRole(profile?.role_key) &&
    profile?.is_active !== false;
  const useSample = isSampleQueryActive();
  const [hasRemoteDoc, setHasRemoteDoc] = useState(false);

  const [fallbackDoc] = useState<SiteDocument>(() => {
    if (useSample) return SAMPLE_SITE_DOCUMENT;
    const cached = readCachedSiteDoc(slug);
    if (cached) return cached;
    return getBundledSiteDocFallback(slug) ?? buildDefaultHomeDocument();
  });

  const { data, isFetching } = useQuery({
    queryKey: getSiteDocQueryKey(slug, canPreview),
    initialData: fallbackDoc,
    initialDataUpdatedAt: 0,
    staleTime: 60_000,
    refetchOnWindowFocus: true,
    retry: 0,
    queryFn: async (): Promise<SiteDocument> => {
      if (useSample) {
        setHasRemoteDoc(true);
        return SAMPLE_SITE_DOCUMENT;
      }

      if (canPreview) {
        try {
          const page = await adminGetSitePage(slug);
          const draft = await adminGetDraft(page.id);
          if (draft?.document && draft.document.sections.length > 0) {
            const check = validateSiteDocument(draft.document);
            if (check.ok) {
              setHasRemoteDoc(true);
              return check.doc;
            }
            console.warn(
              "[useSiteDocument] Invalid draft document, using defaults:",
              check.errors
            );
          }
        } catch (err) {
          console.warn(
            "[useSiteDocument] Draft preview load failed, using defaults:",
            err
          );
        }
        const bundled = getBundledSiteDocFallback(slug);
        if (bundled) {
          setHasRemoteDoc(true);
          return bundled;
        }
        setHasRemoteDoc(false);
        return buildDefaultHomeDocument();
      }

      try {
        const remote = await getPublicSitePage(slug);
        if (!remote) {
          const bundled = getBundledSiteDocFallback(slug);
          if (bundled) {
            setHasRemoteDoc(true);
            return bundled;
          }
          setHasRemoteDoc(false);
          return buildDefaultHomeDocument();
        }
        const check = validateSiteDocument(remote);
        if (!check.ok) {
          console.warn(
            "[useSiteDocument] Invalid published document, falling back to defaults:",
            check.errors
          );
          setHasRemoteDoc(false);
          return buildDefaultHomeDocument();
        }
        setHasRemoteDoc(true);
        return check.doc;
      } catch {
        // Migration not applied yet or offline: silently fall back to defaults
        const cached = readCachedSiteDoc(slug);
        setHasRemoteDoc(Boolean(cached));
        return cached ?? buildDefaultHomeDocument();
      }
    },
  });

  useEffect(() => {
    if (!canPreview && !useSample && data && hasRemoteDoc) {
      writeCachedSiteDoc(slug, data);
    }
  }, [slug, canPreview, useSample, data, hasRemoteDoc]);

  return {
    document: useSample ? SAMPLE_SITE_DOCUMENT : data ?? fallbackDoc,
    isDraftPreview: canPreview,
    isFetching,
    hasCustomDoc:
      useSample || hasRemoteDoc || Boolean(readCachedSiteDoc(slug)),
  };
}
