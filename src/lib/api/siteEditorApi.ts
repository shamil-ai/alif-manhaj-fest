import { FESTIVAL_CONFIG } from "@/config/festival";
import {
  buildUnifiedStoragePath,
  registerUploadedAsset,
  resolveOrganizedUploadPaths,
  UNIFIED_STORAGE_BUCKET,
} from "@/lib/siteEditor/assetRegistry";
import {
  autoEnableGitHubDirectSync,
  blobToCleanBase64,
  fetchGitHubPublicPages,
  pullGitHubPageForEditor,
  readGitHubSyncConfig,
  syncEditorStateToDevCode,
  uploadBinaryAssetToLocalAndGitHub,
  writeGitHubSyncConfig,
} from "@/lib/siteEditor/siteContentSync";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  SiteAssetRow,
  SiteDocument,
  SitePageRow,
  SitePageVersionRow,
} from "@/lib/siteEditor/types";

const TENANT_ID = FESTIVAL_CONFIG.defaultTenantId;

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

function assertSupabaseReady(): void {
  if (
    !isSupabaseConfigured ||
    !supabase ||
    typeof supabase.from !== "function" ||
    typeof supabase.rpc !== "function"
  ) {
    throw new Error(
      "Supabase client is not configured or unavailable."
    );
  }
}

function unwrapSingleRow<T extends object>(
  data: unknown,
  emptyMessage: string
): T {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object") {
    throw new Error(emptyMessage);
  }
  return row as T;
}

function formatSupabaseError(err: unknown, fallback: string): Error {
  if (err instanceof Error) return err;
  if (err && typeof err === "object" && "message" in err) {
    const e = err as {
      message?: unknown;
      details?: unknown;
      hint?: unknown;
      code?: unknown;
    };
    const msg = typeof e.message === "string" ? e.message.trim() : "";
    const hint = typeof e.hint === "string" ? e.hint.trim() : "";
    const detail = typeof e.details === "string" ? e.details.trim() : "";
    const combined = [msg, detail, hint].filter(Boolean).join(" — ");
    if (combined) return new Error(combined);
  }
  return new Error(fallback);
}

export async function adminListSitePages(): Promise<SitePageRow[]> {
  assertSupabaseReady();
  const { data, error } = await supabase
    .from("site_pages")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: true });
  if (error) throw formatSupabaseError(error, "Failed to list site pages.");
  return Array.isArray(data) ? (data as SitePageRow[]) : [];
}

export async function adminCreateSitePage(
  slug: string,
  title: string
): Promise<SitePageRow> {
  assertSupabaseReady();
  const cleanSlug = slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || `page-${Date.now().toString(36)}`;
  const { data, error } = await supabase
    .from("site_pages")
    .insert({
      tenant_id: TENANT_ID,
      slug: cleanSlug,
      title: title.trim() || cleanSlug,
    })
    .select("*")
    .single();
  if (error) throw formatSupabaseError(error, "Failed to create site page.");
  return unwrapSingleRow<SitePageRow>(
    data,
    "Supabase did not return the created site page."
  );
}

export async function adminRenameSitePage(
  pageId: string,
  title: string
): Promise<SitePageRow> {
  assertSupabaseReady();
  const { data, error } = await supabase
    .from("site_pages")
    .update({ title: title.trim() || "Untitled Page" })
    .eq("id", pageId)
    .eq("tenant_id", TENANT_ID)
    .select("*")
    .single();
  if (error) throw formatSupabaseError(error, "Failed to rename site page.");
  return unwrapSingleRow<SitePageRow>(
    data,
    "Supabase did not return the renamed site page."
  );
}

export async function adminDeleteSitePage(pageId: string): Promise<void> {
  assertSupabaseReady();
  const { error } = await supabase
    .from("site_pages")
    .delete()
    .eq("id", pageId)
    .eq("tenant_id", TENANT_ID);
  if (error) throw formatSupabaseError(error, "Failed to delete site page.");
}

export async function adminGetSitePage(slug = "home"): Promise<SitePageRow> {
  assertSupabaseReady();
  const { data, error } = await supabase
    .from("site_pages")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    throw formatSupabaseError(error, `Failed to load page "${slug}" from Supabase.`);
  }
  if (data && typeof data === "object" && "id" in data) {
    return data as SitePageRow;
  }

  const { data: created, error: createErr } = await supabase
    .from("site_pages")
    .insert({
      tenant_id: TENANT_ID,
      slug,
      title: slug === "home" ? "Home Page" : slug,
    })
    .select("*")
    .single();
  if (createErr) {
    throw formatSupabaseError(
      createErr,
      `Failed to initialize page "${slug}" in Supabase.`
    );
  }
  return unwrapSingleRow<SitePageRow>(
    created,
    `Supabase did not return a valid page record for "${slug}".`
  );
}

export async function adminGetDraft(
  pageId: string
): Promise<SitePageVersionRow> {
  assertSupabaseReady();
  if (!pageId || pageId.startsWith("virtual_")) {
    throw new Error("Missing valid Supabase page ID before loading draft.");
  }
  const { data, error } = await supabase.rpc("admin_get_site_draft", {
    p_page_id: pageId,
  });
  if (error) {
    throw formatSupabaseError(error, "Failed to fetch site draft from Supabase.");
  }
  return unwrapSingleRow<SitePageVersionRow>(
    data,
    "Supabase returned an empty draft version record."
  );
}

export async function adminSaveDraft(
  pageId: string,
  document: SiteDocument,
  expectedVersionId: string
): Promise<SitePageVersionRow> {
  assertSupabaseReady();
  if (!pageId || pageId.startsWith("virtual_")) {
    throw new Error("Missing valid Supabase page ID for saving draft.");
  }
  if (!expectedVersionId) {
    throw new Error("Missing expected draft version ID for saving draft.");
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
    throw formatSupabaseError(error, "Failed to save draft to Supabase.");
  }
  return unwrapSingleRow<SitePageVersionRow>(
    data,
    "Supabase did not return the saved draft version."
  );
}

export async function adminPublish(
  pageId: string,
  note?: string
): Promise<SitePageVersionRow> {
  assertSupabaseReady();
  if (!pageId || pageId.startsWith("virtual_")) {
    throw new Error("Missing valid Supabase page ID for publishing.");
  }
  const { data, error } = await supabase.rpc("admin_publish_site_draft", {
    p_page_id: pageId,
    p_note: note ?? null,
  });
  if (error) {
    throw formatSupabaseError(error, "Failed to publish site page in Supabase.");
  }
  return unwrapSingleRow<SitePageVersionRow>(
    data,
    "Supabase did not return a published version record."
  );
}

export async function adminListVersions(
  pageId: string
): Promise<SitePageVersionRow[]> {
  assertSupabaseReady();
  if (!pageId || pageId.startsWith("virtual_")) return [];
  const { data, error } = await supabase
    .from("site_page_versions")
    .select("*")
    .eq("page_id", pageId)
    .order("version_no", { ascending: false });
  if (error) throw formatSupabaseError(error, "Failed to list versions.");
  return Array.isArray(data) ? (data as SitePageVersionRow[]) : [];
}

export async function adminRestoreVersion(
  versionId: string
): Promise<SitePageVersionRow> {
  assertSupabaseReady();
  const { data, error } = await supabase.rpc("admin_restore_site_version", {
    p_version_id: versionId,
  });
  if (error) throw formatSupabaseError(error, "Failed to restore version.");
  return unwrapSingleRow<SitePageVersionRow>(
    data,
    "Supabase did not return the restored version."
  );
}

export async function adminUploadAsset(params: {
  file: Blob;
  ext:
    | "webp"
    | "png"
    | "jpg"
    | "jpeg"
    | "avif"
    | "gif"
    | "svg"
    | "woff2"
    | "woff"
    | "ttf"
    | "otf"
    | string;
  mime: string;
  width?: number;
  height?: number;
  alt?: string;
  customName?: string;
}): Promise<SiteAssetRow> {
  const cleanStem = (params.customName || "")
    .replace(/\.[^.]+$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const cleanExt =
    String(params.ext || "webp")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "") || "webp";
  const rawFilename = cleanStem
    ? `${cleanStem}-${generateUuid().slice(0, 6)}.${cleanExt}`
    : `${generateUuid()}.${cleanExt}`;

  const routed = resolveOrganizedUploadPaths(rawFilename, cleanExt);

  // 1) Write to organized local path (public/uploads/<images|fonts|icons|media>/...)
  //    and/or Direct GitHub Contents API if configured via .env.local or manual settings.
  let organizedRes: {
    repoPath: string;
    publicUrl: string;
    localWritten: boolean;
    githubUploaded: boolean;
    rawUrl?: string;
  } | null = null;
  try {
    const contentBase64 = await blobToCleanBase64(params.file);
    organizedRes = await uploadBinaryAssetToLocalAndGitHub({
      filename: routed.sanitizedFilename,
      fallbackExt: cleanExt,
      contentBase64,
      mime: params.mime,
    });
  } catch {
    organizedRes = null;
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  const hasSession = Boolean(!sessionError && sessionData.session);

  const registerAndReturnOrganizedAsset = (
    resolved: NonNullable<typeof organizedRes>
  ): SiteAssetRow => {
    const publicUrl = resolved.publicUrl;
    registerUploadedAsset({
      filename: routed.sanitizedFilename,
      storagePath: publicUrl,
      localPath: publicUrl,
      publicUrl: resolved.rawUrl || publicUrl,
      bytes: params.file.size,
      width: params.width,
      height: params.height,
      compressed: cleanExt === "webp",
      uploadedAt: new Date().toISOString(),
    });
    return {
      id: `local_${generateUuid().slice(0, 12)}`,
      tenant_id: TENANT_ID,
      storage_path: publicUrl,
      mime: params.mime,
      bytes: params.file.size,
      width: params.width ?? null,
      height: params.height ?? null,
      alt: params.alt ?? "",
      created_by: null,
      created_at: new Date().toISOString(),
    };
  };

  if (!hasSession) {
    if (organizedRes && (organizedRes.localWritten || organizedRes.githubUploaded)) {
      return registerAndReturnOrganizedAsset(organizedRes);
    }
    if (sessionError) {
      throw new Error(`Could not verify your sign-in before uploading: ${sessionError.message}`);
    }
    throw new Error("Your sign-in has expired. Sign in again, then retry the image upload.");
  }

  let storagePath: string;
  let publicUrl: string;
  const localPath = organizedRes?.publicUrl ?? routed.publicUrl;
  let storedInSupabase = false;

  if (organizedRes && (organizedRes.localWritten || organizedRes.githubUploaded)) {
    // Store clean organized `/uploads/...` path in page JSON & Supabase metadata
    storagePath = organizedRes.publicUrl;
    publicUrl = organizedRes.rawUrl || organizedRes.publicUrl;
  } else {
    // Fallback to Supabase Storage when neither local sync nor GitHub Direct API succeeded
    storagePath = buildUnifiedStoragePath(routed.sanitizedFilename, TENANT_ID);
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
      throw error;
    }
    if (organizedRes && (organizedRes.localWritten || organizedRes.githubUploaded)) {
      return registerAndReturnOrganizedAsset(organizedRes);
    }
    throw error;
  }

  registerUploadedAsset({
    filename: routed.sanitizedFilename,
    storagePath,
    localPath,
    publicUrl,
    bytes: params.file.size,
    width: params.width,
    height: params.height,
    compressed: cleanExt === "webp",
    uploadedAt: new Date().toISOString(),
  });

  return data as SiteAssetRow;
}

export async function adminListAssets(): Promise<SiteAssetRow[]> {
  assertSupabaseReady();
  const { data, error } = await supabase
    .from("site_assets")
    .select("*")
    .eq("tenant_id", TENANT_ID)
    .order("created_at", { ascending: false });
  if (error) throw formatSupabaseError(error, "Failed to list assets.");
  return Array.isArray(data) ? (data as SiteAssetRow[]) : [];
}

export async function adminDeleteAsset(assetId: string): Promise<void> {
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

export {
  autoEnableGitHubDirectSync,
  readGitHubSyncConfig,
  writeGitHubSyncConfig,
};

export async function listPublicHtmlPages() {
  return fetchGitHubPublicPages();
}

export async function pullPublicHtmlPage(slug = "home") {
  return pullGitHubPageForEditor(slug);
}

export async function commitPublicHtmlPage(params: {
  slug: string;
  htmlContent: string;
  baseHtml?: string;
}) {
  return syncEditorStateToDevCode(
    params.slug,
    { schema: 1, sections: [] },
    undefined,
    {
      htmlContent: params.htmlContent,
      baseHtml: params.baseHtml,
    }
  );
}
