import { FESTIVAL_CONFIG } from "@/config/festival";
import {
  buildUnifiedStoragePath,
  registerUploadedAsset,
  UNIFIED_LOCAL_ASSET_PREFIX,
  UNIFIED_STORAGE_BUCKET,
} from "@/lib/siteEditor/assetRegistry";
import {
  BUILTIN_SITE_PAGES,
  buildDefaultDocumentForSlug,
} from "@/lib/siteEditor/pages";
import {
  getBundledSiteDocFallback,
  readSyncedSiteContent,
  syncEditorStateToDevCode,
} from "@/lib/siteEditor/siteContentSync";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  SiteAssetRow,
  SiteDocument,
  SitePageRow,
  SitePageVersionRow,
} from "@/lib/siteEditor/types";
import { isLocalDevHost, useAuthStore } from "@/stores/useAuthStore";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;
const LOCAL_DEV_PAGES_KEY = "fest_dev_site_pages_v1";
const LOCAL_DEV_VERSIONS_KEY = "fest_dev_site_versions_v1";
const LOCAL_DEV_ASSETS_KEY = "fest_dev_site_assets_v1";

function isLocalDevBypassActive(): boolean {
  if (!isLocalDevHost()) return false;
  const st = useAuthStore.getState();
  return Boolean(st.isDevBypass && !st.session);
}

function readLocalJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function getLocalDevPagesMap(): Record<string, SitePageRow> {
  const stored = readLocalJson<Record<string, SitePageRow>>(LOCAL_DEV_PAGES_KEY, {});
  const now = new Date().toISOString();
  const next: Record<string, SitePageRow> = { ...stored };

  for (const meta of BUILTIN_SITE_PAGES) {
    if (!next[meta.slug]) {
      next[meta.slug] = {
        id: `local-dev-page-${meta.slug}`,
        tenant_id: TENANT_ID,
        slug: meta.slug,
        title: meta.title,
        published_version_id: null,
        created_at: now,
        updated_at: now,
      };
    }
  }

  const synced = readSyncedSiteContent();
  for (const slug of Object.keys(synced.pages)) {
    if (!next[slug]) {
      next[slug] = {
        id: `local-dev-page-${slug}`,
        tenant_id: TENANT_ID,
        slug,
        title: slug,
        published_version_id: null,
        created_at: now,
        updated_at: now,
      };
    }
  }

  return next;
}

function findLocalDevPageById(pageId: string): SitePageRow | undefined {
  const map = getLocalDevPagesMap();
  return Object.values(map).find((p) => p.id === pageId);
}

function getLocalDevVersions(pageId: string): SitePageVersionRow[] {
  const all = readLocalJson<Record<string, SitePageVersionRow[]>>(
    LOCAL_DEV_VERSIONS_KEY,
    {}
  );
  return all[pageId] ?? [];
}

function setLocalDevVersions(
  pageId: string,
  versions: SitePageVersionRow[]
): void {
  const all = readLocalJson<Record<string, SitePageVersionRow[]>>(
    LOCAL_DEV_VERSIONS_KEY,
    {}
  );
  all[pageId] = versions.slice(0, 30);
  writeLocalJson(LOCAL_DEV_VERSIONS_KEY, all);
}

function ensureLocalDevDraft(page: SitePageRow): SitePageVersionRow {
  const versions = getLocalDevVersions(page.id);
  const existing = versions.find((v) => v.status === "draft");
  if (existing) return existing;

  const doc =
    getBundledSiteDocFallback(page.slug) ??
    buildDefaultDocumentForSlug(page.slug, page.title);
  const now = new Date().toISOString();
  const draft: SitePageVersionRow = {
    id: `local-dev-draft-${page.slug}-${Date.now()}`,
    page_id: page.id,
    tenant_id: TENANT_ID,
    version_no: 0,
    status: "draft",
    document: doc,
    note: null,
    created_by: "dev-super-admin",
    created_at: now,
    updated_at: now,
  };
  setLocalDevVersions(page.id, [draft, ...versions]);
  return draft;
}

export class DraftConflictError extends Error {
  constructor(message = "Someone else saved a newer draft.") {
    super(message);
    this.name = "DraftConflictError";
  }
}

export class AssetInUseError extends Error {
  constructor(
    message = "This asset is referenced in a draft or published page and cannot be deleted."
  ) {
    super(message);
    this.name = "AssetInUseError";
  }
}

function generateUuid(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getPublicSitePage(
  slug = "home"
): Promise<SiteDocument | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase.rpc("get_public_site_page", {
    p_tenant_id: TENANT_ID,
    p_slug: slug,
  });
  if (error) throw error;
  return (data as SiteDocument | null) ?? null;
}

export async function adminListSitePages(): Promise<SitePageRow[]> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    return Object.values(map);
  }
  const { data, error } = await supabase
    .from("site_pages")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data as SitePageRow[]) ?? [];
}

export async function adminCreateSitePage(
  slug: string,
  title: string
): Promise<SitePageRow> {
  const cleanSlug =
    slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || `page-${Date.now().toString(36)}`;

  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    const now = new Date().toISOString();
    const row: SitePageRow = {
      id: `local-dev-page-${cleanSlug}`,
      tenant_id: TENANT_ID,
      slug: cleanSlug,
      title: title.trim() || cleanSlug,
      published_version_id: null,
      created_at: now,
      updated_at: now,
    };
    map[cleanSlug] = row;
    writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    return row;
  }

  const { data, error } = await supabase
    .from("site_pages")
    .insert({
      tenant_id: TENANT_ID,
      slug: cleanSlug,
      title: title.trim() || cleanSlug,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as SitePageRow;
}

export async function adminRenameSitePage(
  pageId: string,
  title: string
): Promise<SitePageRow> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    const found = Object.values(map).find((p) => p.id === pageId);
    if (!found) throw new Error("Page not found");
    const updated: SitePageRow = {
      ...found,
      title: title.trim() || "Untitled Page",
      updated_at: new Date().toISOString(),
    };
    map[found.slug] = updated;
    writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    return updated;
  }

  const { data, error } = await supabase
    .from("site_pages")
    .update({ title: title.trim() || "Untitled Page" })
    .eq("id", pageId)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw error;
  return data as SitePageRow;
}

export async function adminDeleteSitePage(pageId: string): Promise<void> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    const found = Object.values(map).find((p) => p.id === pageId);
    if (found) {
      delete map[found.slug];
      writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    }
    return;
  }

  const { error } = await supabase
    .from("site_pages")
    .delete()
    .eq("id", pageId)
    .eq("tenant_id", TENANT_ID);
  if (error) throw error;
}

export async function adminGetSitePage(slug = "home"): Promise<SitePageRow> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    if (map[slug]) {
      writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
      return map[slug];
    }
    const now = new Date().toISOString();
    const created: SitePageRow = {
      id: `local-dev-page-${slug}`,
      tenant_id: TENANT_ID,
      slug,
      title: slug === "home" ? "Home Page" : slug,
      published_version_id: null,
      created_at: now,
      updated_at: now,
    };
    map[slug] = created;
    writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    return created;
  }

  const { data, error } = await supabase
    .from("site_pages")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (data) return data as SitePageRow;

  const { data: created, error: createErr } = await supabase
    .from("site_pages")
    .insert({
      tenant_id: TENANT_ID,
      slug,
      title: slug === "home" ? "Home Page" : slug,
    })
    .select("*")
    .single();
  if (createErr) throw createErr;
  return created as SitePageRow;
}

export async function adminGetDraft(
  pageId: string
): Promise<SitePageVersionRow> {
  if (isLocalDevBypassActive()) {
    const page = findLocalDevPageById(pageId);
    if (!page) throw new Error("Page not found");
    return ensureLocalDevDraft(page);
  }

  const { data, error } = await supabase.rpc("admin_get_site_draft", {
    p_page_id: pageId,
  });
  if (error) throw error;
  return data as SitePageVersionRow;
}

export async function adminSaveDraft(
  pageId: string,
  document: SiteDocument,
  expectedVersionId: string
): Promise<SitePageVersionRow> {
  if (isLocalDevBypassActive()) {
    const page = findLocalDevPageById(pageId);
    if (!page) throw new Error("Page not found");
    const versions = getLocalDevVersions(page.id);
    const currentDraft = ensureLocalDevDraft(page);
    const now = new Date().toISOString();
    const updated: SitePageVersionRow = {
      ...currentDraft,
      id: expectedVersionId || currentDraft.id,
      document,
      updated_at: now,
    };
    setLocalDevVersions(page.id, [
      updated,
      ...versions.filter((v) => v.status !== "draft"),
    ]);
    await syncEditorStateToDevCode(page.slug, document);
    return updated;
  }

  const { data, error } = await supabase.rpc("admin_save_site_draft", {
    p_page_id: pageId,
    p_document: document,
    p_expected_version_id: expectedVersionId,
  });
  if (error) {
    if (error.message && error.message.includes("DRAFT_CONFLICT")) {
      throw new DraftConflictError();
    }
    throw error;
  }
  return data as SitePageVersionRow;
}

export async function adminPublish(
  pageId: string,
  note?: string
): Promise<SitePageVersionRow> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    const page = Object.values(map).find((p) => p.id === pageId);
    if (!page) throw new Error("Page not found");
    const draft = ensureLocalDevDraft(page);
    const versions = getLocalDevVersions(page.id);
    const maxVer = versions.reduce((m, v) => Math.max(m, v.version_no), 0);
    const now = new Date().toISOString();
    const published: SitePageVersionRow = {
      id: `local-dev-pub-${page.slug}-${maxVer + 1}`,
      page_id: page.id,
      tenant_id: TENANT_ID,
      version_no: maxVer + 1,
      status: "published",
      document: draft.document,
      note: note ?? null,
      created_by: "dev-super-admin",
      created_at: now,
      updated_at: now,
    };
    const nextVersions = [
      draft,
      published,
      ...versions
        .filter((v) => v.status !== "draft")
        .map((v) =>
          v.status === "published" ? { ...v, status: "archived" as const } : v
        ),
    ];
    setLocalDevVersions(page.id, nextVersions);
    map[page.slug] = {
      ...page,
      published_version_id: published.id,
      updated_at: now,
    };
    writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
    writeLocalJson(`fest_site_doc_v1_${page.slug}`, draft.document);
    await syncEditorStateToDevCode(page.slug, draft.document);
    return published;
  }

  const { data, error } = await supabase.rpc("admin_publish_site_draft", {
    p_page_id: pageId,
    p_note: note ?? null,
  });
  if (error) throw error;
  return data as SitePageVersionRow;
}

export async function adminListVersions(
  pageId: string
): Promise<SitePageVersionRow[]> {
  if (isLocalDevBypassActive()) {
    return getLocalDevVersions(pageId);
  }

  const { data, error } = await supabase
    .from("site_page_versions")
    .select("*")
    .eq("page_id", pageId)
    .order("version_no", { ascending: false });
  if (error) throw error;
  return (data as SitePageVersionRow[]) ?? [];
}

export async function adminRestoreVersion(
  versionId: string
): Promise<SitePageVersionRow> {
  if (isLocalDevBypassActive()) {
    const all = readLocalJson<Record<string, SitePageVersionRow[]>>(
      LOCAL_DEV_VERSIONS_KEY,
      {}
    );
    for (const [pId, list] of Object.entries(all)) {
      const target = list.find((v) => v.id === versionId);
      if (target) {
        const now = new Date().toISOString();
        const existingDraft = list.find((v) => v.status === "draft");
        const restoredDraft: SitePageVersionRow = {
          ...(existingDraft ?? target),
          id: existingDraft?.id ?? `local-dev-draft-${pId}-${Date.now()}`,
          status: "draft",
          version_no: 0,
          document: target.document,
          updated_at: now,
        };
        all[pId] = [
          restoredDraft,
          ...list.filter((v) => v.status !== "draft"),
        ];
        writeLocalJson(LOCAL_DEV_VERSIONS_KEY, all);
        return restoredDraft;
      }
    }
    throw new Error("Version not found");
  }

  const { data, error } = await supabase.rpc("admin_restore_site_version", {
    p_version_id: versionId,
  });
  if (error) throw error;
  return data as SitePageVersionRow;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.readAsDataURL(blob);
  });
}

async function uploadAssetToGitHub(params: {
  file: Blob;
  filename: string;
  mime: string;
}): Promise<{ rawUrl: string; localPath: string; githubPath: string } | null> {
  if (typeof window === "undefined") return null;
  if (params.file.size > 3 * 1024 * 1024) return null;
  try {
    const contentBase64 = await blobToBase64(params.file);
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;

    const resp = await fetch("/api/github-upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        filename: params.filename,
        mime: params.mime,
        contentBase64,
      }),
    });

    if (!resp.ok) {
      // Fallback gracefully to Supabase Storage if /api/github-upload is unavailable locally or token unset
      return null;
    }

    const json = (await resp.json()) as {
      ok?: boolean;
      rawUrl?: string;
      localPath?: string;
      githubPath?: string;
    };
    if (json.ok && json.rawUrl && json.localPath && json.githubPath) {
      return {
        rawUrl: json.rawUrl,
        localPath: json.localPath,
        githubPath: json.githubPath,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function adminUploadAsset(params: {
  file: Blob;
  ext: "webp" | "png" | "jpg" | "jpeg" | "avif" | "gif" | "svg";
  mime: string;
  width?: number;
  height?: number;
  alt?: string;
  customName?: string;
}): Promise<SiteAssetRow> {
  if (isLocalDevBypassActive()) {
    throw new Error(
      "Dev Super Admin bypass has no Supabase Storage session. Use Built-in Assets locally, or sign in with a live Super Admin account to upload files."
    );
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) {
    throw new Error(`Could not verify your sign-in before uploading: ${sessionError.message}`);
  }
  if (!sessionData.session) {
    throw new Error("Your sign-in has expired. Sign in again, then retry the image upload.");
  }

  const cleanStem = (params.customName || "")
    .replace(/\.[^.]+$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const filename = cleanStem
    ? `${cleanStem}-${generateUuid().slice(0, 6)}.${params.ext}`
    : `${generateUuid()}.${params.ext}`;

  // 1) Try saving directly into fixed GitHub repo folder (public/assets/editor/)
  const ghResult = await uploadAssetToGitHub({
    file: params.file,
    filename,
    mime: params.mime,
  });

  let storagePath: string;
  let publicUrl: string;
  let localPath: string;
  let storedInSupabase = false;

  if (ghResult) {
    storagePath = ghResult.rawUrl;
    publicUrl = ghResult.rawUrl;
    localPath = ghResult.localPath;
  } else {
    // 2) Fallback to Supabase Storage (e.g., localhost dev server)
    storagePath = buildUnifiedStoragePath(filename, TENANT_ID);
    const { error: uploadErr } = await supabase.storage
      .from(UNIFIED_STORAGE_BUCKET)
      .upload(storagePath, params.file, {
        contentType: params.mime,
        upsert: false,
      });
    if (uploadErr) throw uploadErr;
    storedInSupabase = true;
    publicUrl = supabase.storage
      .from(UNIFIED_STORAGE_BUCKET)
      .getPublicUrl(storagePath).data.publicUrl;
    localPath = `${UNIFIED_LOCAL_ASSET_PREFIX}${filename}`;
  }

  const { data: userData } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("site_assets")
    .insert({
      tenant_id: TENANT_ID,
      storage_path: storagePath,
      mime: params.mime,
      bytes: params.file.size,
      width: params.width ?? null,
      height: params.height ?? null,
      alt: params.alt ?? "",
      created_by: userData.user?.id ?? null,
    })
    .select("*")
    .single();

  if (error) {
    if (storedInSupabase) {
      await supabase.storage.from(UNIFIED_STORAGE_BUCKET).remove([storagePath]);
    }
    throw error;
  }

  registerUploadedAsset({
    filename,
    storagePath,
    localPath,
    publicUrl,
    bytes: params.file.size,
    width: params.width,
    height: params.height,
    compressed: params.ext === "webp",
    uploadedAt: new Date().toISOString(),
  });

  return data as SiteAssetRow;
}

export async function adminListAssets(): Promise<SiteAssetRow[]> {
  if (isLocalDevBypassActive()) {
    return readLocalJson<SiteAssetRow[]>(LOCAL_DEV_ASSETS_KEY, []);
  }
  const { data, error } = await supabase
    .from("site_assets")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as SiteAssetRow[]) ?? [];
}

export async function adminDeleteAsset(assetId: string): Promise<void> {
  if (isLocalDevBypassActive()) {
    const list = readLocalJson<SiteAssetRow[]>(LOCAL_DEV_ASSETS_KEY, []);
    writeLocalJson(
      LOCAL_DEV_ASSETS_KEY,
      list.filter((a) => a.id !== assetId)
    );
    return;
  }

  const { data: assetRow } = await supabase
    .from("site_assets")
    .select("storage_path")
    .eq("id", assetId)
    .maybeSingle();

  const { error } = await supabase.rpc("admin_delete_site_asset", {
    p_asset_id: assetId,
  });
  if (error) {
    if (error.message && error.message.includes("ASSET_IN_USE")) {
      throw new AssetInUseError();
    }
    throw error;
  }

  const storagePath = (assetRow as { storage_path?: string } | null)?.storage_path;
  if (storagePath && !storagePath.startsWith("http://") && !storagePath.startsWith("https://") && !storagePath.startsWith("/")) {
    await supabase.storage.from("site-assets").remove([storagePath]).catch(() => {});
  }
}

export async function adminUnpublish(pageId: string): Promise<void> {
  if (isLocalDevBypassActive()) {
    const map = getLocalDevPagesMap();
    const page = Object.values(map).find((p) => p.id === pageId);
    if (page) {
      map[page.slug] = {
        ...page,
        published_version_id: null,
        updated_at: new Date().toISOString(),
      };
      writeLocalJson(LOCAL_DEV_PAGES_KEY, map);
      const nextVersions = getLocalDevVersions(page.id).map((v) =>
        v.status === "published" ? { ...v, status: "archived" as const } : v
      );
      setLocalDevVersions(page.id, nextVersions);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem(`fest_site_doc_v1_${page.slug}`);
        } catch {
          // ignore
        }
      }
    }
    return;
  }

  const { error } = await supabase.rpc("admin_unpublish_site_page", {
    p_page_id: pageId,
  });
  if (error) {
    if (
      error.message &&
      (error.message.includes("Could not find the function") ||
        error.message.includes("does not exist"))
    ) {
      throw new Error(
        "Unpublish RPC is not installed yet. Apply migration 012_site_editor_unpublish.sql first."
      );
    }
    throw error;
  }
}
