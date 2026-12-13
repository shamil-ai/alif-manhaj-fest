import { Platform } from "react-native";
import siteContentSeed from "@/data/siteContent.json";
import {
  readAssetRegistry,
  resolveOrganizedUploadPaths,
  type UnifiedAssetEntry,
} from "@/lib/siteEditor/assetRegistry";
import {
  BUILTIN_SITE_PAGES,
  getPublicHtmlFilename,
  slugToPublicHtmlPath,
} from "@/lib/siteEditor/pages";
import type { SiteDocument } from "@/lib/siteEditor/types";
import { validateSiteDocument } from "@/lib/siteEditor/validate";
import { supabase } from "@/lib/supabase";

export interface SiteContentSnapshot {
  schema: 1;
  updatedAt: string | null;
  pages: Record<string, SiteDocument>;
  assetRegistry: Record<string, UnifiedAssetEntry>;
}

export interface GitHubSyncConfig {
  enabled: boolean;
  repoFullName: string; // e.g. "owner/repo"
  branch: string;
  token: string;
  autoGitPushLocal: boolean;
  source?: "env" | "manual";
}

export interface EnvGitHubStatus {
  configured: boolean;
  repoFullName: string;
  branch: string;
}

export interface StagedUploadAsset {
  repoPath: string; // e.g. "public/uploads/images/hero.webp"
  publicUrl: string; // e.g. "/uploads/images/hero.webp"
  contentBase64: string;
  mime?: string;
}

export type SyncTargetState = "idle" | "syncing" | "ok" | "skipped" | "error";

export interface SyncTargetStatus {
  state: SyncTargetState;
  message: string;
  updatedAt?: string;
}

export interface TripleSyncStatus {
  supabase: SyncTargetStatus;
  localFile: SyncTargetStatus;
  github: SyncTargetStatus;
}

export const DEFAULT_TRIPLE_SYNC_STATUS: TripleSyncStatus = {
  supabase: { state: "idle", message: "Not synced yet" },
  localFile: { state: "idle", message: "Not synced yet" },
  github: { state: "idle", message: "Not configured" },
};

export interface GitHubPublicPageInfo {
  name: string;
  slug: string;
  path: string;
  sha: string | null;
  size: number;
  htmlUrl: string | null;
}

export interface GitHubPullResult {
  ok: boolean;
  source?: "github" | "github-direct" | "local-origin" | "local-draft";
  htmlPath: string;
  sha: string | null;
  html?: string;
  doc?: SiteDocument;
  tokenConfigured: boolean;
  errorCode?: string;
  error?: string;
}

const DEFAULT_GITHUB_REPO = "shamil-ai/alif-manhaj-fest";
const LOCAL_CONTENT_KEY = "fest_site_content_sync_v1";
const LOCAL_HTML_DRAFT_PREFIX = "fest_html_page_draft_v2:";
const GITHUB_SYNC_CONFIG_KEY = "fest_github_sync_cfg_v1";
const LOCAL_SYNC_URL = "http://127.0.0.1:4199/sync";
const GITHUB_TOKEN_PLACEHOLDER = "PASTE_YOUR_GITHUB_TOKEN_HERE";
const EDITOR_DOC_SCRIPT_ID = "alif-editor-doc";

function readLocalHtmlDraft(slug: string, baseHtml: string): string | null {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_HTML_DRAFT_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { baseHash?: string; html?: string };
    if (
      parsed &&
      typeof parsed.html === "string" &&
      parsed.html.trim() &&
      parsed.baseHash === hashShort(baseHtml)
    ) {
      return parsed.html;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeLocalHtmlDraft(
  slug: string,
  baseHtml: string,
  editedHtml: string
): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    if (editedHtml === baseHtml) {
      localStorage.removeItem(`${LOCAL_HTML_DRAFT_PREFIX}${slug}`);
      return;
    }
    localStorage.setItem(
      `${LOCAL_HTML_DRAFT_PREFIX}${slug}`,
      JSON.stringify({
        baseHash: hashShort(baseHtml),
        html: editedHtml,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearLocalHtmlDraft(slug: string): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    localStorage.removeItem(`${LOCAL_HTML_DRAFT_PREFIX}${slug}`);
  } catch {
    // ignore
  }
}

async function fetchSameOriginHtml(htmlFile: string): Promise<string | null> {
  if (Platform.OS !== "web" || typeof fetch === "undefined") return null;
  try {
    const resp = await fetch(`/${htmlFile}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!resp.ok) return null;
    const text = await resp.text();
    if (!text || text.includes('id="editor-fallback-error"') || text.includes('<div id="root"></div>')) {
      return null;
    }
    return text;
  } catch {
    return null;
  }
}

// Cached HTML files pulled from GitHub (`slug` -> { path, sha, html })
const githubHtmlCache = new Map<string, { path: string; sha: string | null; html: string }>();

interface StoredGitHubSyncConfig {
  enabled?: boolean;
  explicitToggle?: boolean;
  repoFullName?: string;
  branch?: string;
  token?: string;
  autoGitPushLocal?: boolean;
  source?: "env" | "manual";
}

// Pending binary assets (images, fonts, SVG icons, other media) waiting to be committed
const pendingUploadAssets = new Map<string, StagedUploadAsset>();

// Serialize GitHub Contents API writes to avoid 409 SHA conflicts on concurrent saves
let githubWriteQueue: Promise<void> = Promise.resolve();

function enqueueGitHubWrite<T>(task: () => Promise<T>): Promise<T> {
  const next = githubWriteQueue.then(task, task);
  githubWriteQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function isLocalhostRuntime(): boolean {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

export function normalizeGitHubRepoFullName(raw: string): string {
  return String(raw ?? "")
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/^git@github\.com:/i, "")
    .replace(/\.git$/i, "")
    .replace(/^\/+|\/+$/g, "");
}

export function isValidRepoFullName(repo: string | undefined | null): boolean {
  const normalized = normalizeGitHubRepoFullName(String(repo ?? ""));
  const parts = normalized.split("/").map((p) => p.trim());
  return parts.length === 2 && Boolean(parts[0]) && Boolean(parts[1]);
}

export function isValidGitHubToken(token: string | undefined | null): boolean {
  const trimmed = String(token ?? "").trim();
  return Boolean(trimmed) && trimmed !== GITHUB_TOKEN_PLACEHOLDER;
}

function readEnvGitHubRaw(): {
  repoFullName: string;
  branch: string;
  token: string;
} {
  // Avoid bare `import.meta` syntax because Metro/Expo web builds emit a
  // classic non-module <script defer> bundle where `import.meta` throws a
  // SyntaxError and stops React from booting.
  const globalEnv =
    typeof globalThis !== "undefined"
      ? ((globalThis as Record<string, unknown>).__VITE_ENV__ as
          | Record<string, unknown>
          | undefined)
      : undefined;
  const procEnv =
    typeof process !== "undefined" && process.env
      ? (process.env as Record<string, string | undefined>)
      : undefined;

  const viteRepo = String(
    globalEnv?.VITE_GITHUB_REPO ??
      procEnv?.VITE_GITHUB_REPO ??
      procEnv?.EXPO_PUBLIC_GITHUB_REPO ??
      ""
  );
  const viteBranch = String(
    globalEnv?.VITE_GITHUB_BRANCH ??
      procEnv?.VITE_GITHUB_BRANCH ??
      procEnv?.EXPO_PUBLIC_GITHUB_BRANCH ??
      ""
  );
  const viteToken = String(
    globalEnv?.VITE_GITHUB_TOKEN ??
      procEnv?.VITE_GITHUB_TOKEN ??
      procEnv?.EXPO_PUBLIC_GITHUB_TOKEN ??
      ""
  );

  const normalizedRepo = normalizeGitHubRepoFullName(viteRepo) || DEFAULT_GITHUB_REPO;
  const branch = viteBranch.trim() || "main";
  const token = isValidGitHubToken(viteToken) ? viteToken.trim() : "";

  return {
    repoFullName: normalizedRepo,
    branch,
    token,
  };
}

export function getEnvGitHubStatus(): EnvGitHubStatus {
  const env = readEnvGitHubRaw();
  const validRepo = isValidRepoFullName(env.repoFullName);
  return {
    configured: Boolean(env.token && validRepo),
    repoFullName: env.repoFullName,
    branch: env.branch,
  };
}

function readStoredGitHubConfig(): StoredGitHubSyncConfig | null {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") {
    return null;
  }
  try {
    const raw = localStorage.getItem(GITHUB_SYNC_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object"
      ? (parsed as StoredGitHubSyncConfig)
      : null;
  } catch {
    return null;
  }
}

function readExtraLocalStorageToken(): string {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return "";
  for (const key of ["VITE_GITHUB_TOKEN", "github_token", "gh_token"]) {
    try {
      const val = localStorage.getItem(key);
      if (isValidGitHubToken(val)) return String(val).trim();
    } catch {
      // ignore
    }
  }
  return "";
}

export function readGitHubSyncConfig(): GitHubSyncConfig {
  const env = readEnvGitHubRaw();
  const envConfigured = Boolean(env.token && isValidRepoFullName(env.repoFullName));
  const parsed = readStoredGitHubConfig();

  const manualRepo = normalizeGitHubRepoFullName(parsed?.repoFullName ?? "");
  const manualBranch = String(parsed?.branch ?? "").trim();
  const extraToken = readExtraLocalStorageToken();
  const manualToken = isValidGitHubToken(parsed?.token)
    ? String(parsed?.token).trim()
    : extraToken;

  const repoFullName = manualRepo || env.repoFullName;
  const branch = manualBranch || env.branch || "main";
  const token = manualToken || env.token;
  const autoGitPushLocal = Boolean(parsed?.autoGitPushLocal);

  const hasValidEffective = Boolean(
    isValidRepoFullName(repoFullName) && isValidGitHubToken(token)
  );
  const enabled = parsed?.explicitToggle
    ? Boolean(parsed.enabled)
    : envConfigured || (hasValidEffective && parsed?.enabled !== false);

  const matchesEnv =
    envConfigured &&
    repoFullName === env.repoFullName &&
    branch === env.branch &&
    token === env.token;

  return {
    enabled,
    repoFullName,
    branch,
    token,
    autoGitPushLocal,
    source: matchesEnv ? "env" : "manual",
  };
}

/**
 * If VITE_GITHUB_TOKEN is configured or a valid token is saved in localStorage,
 * automatically enable Direct GitHub Contents API sync and persist the state.
 */
export function autoEnableGitHubDirectSync(): GitHubSyncConfig {
  const cfg = readGitHubSyncConfig();
  const hasValid =
    isValidRepoFullName(cfg.repoFullName) && isValidGitHubToken(cfg.token);
  const parsed = readStoredGitHubConfig();
  if (hasValid && (!parsed?.explicitToggle || parsed?.enabled)) {
    const enabledCfg: GitHubSyncConfig = {
      ...cfg,
      enabled: true,
    };
    if (Platform.OS === "web" && typeof localStorage !== "undefined") {
      writeGitHubSyncConfig(enabledCfg, { explicitToggle: Boolean(parsed?.explicitToggle) });
    }
    return enabledCfg;
  }
  return cfg;
}

export function writeGitHubSyncConfig(
  cfg: GitHubSyncConfig,
  opts?: { explicitToggle?: boolean }
): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    const prev = readStoredGitHubConfig();
    const normalizedRepo = normalizeGitHubRepoFullName(cfg.repoFullName) || DEFAULT_GITHUB_REPO;
    const cleanBranch = String(cfg.branch || "").trim() || "main";
    const cleanToken = isValidGitHubToken(cfg.token) ? String(cfg.token).trim() : "";

    const explicitToggle =
      opts?.explicitToggle !== undefined
        ? opts.explicitToggle
        : Boolean(prev?.explicitToggle);

    const toSave: StoredGitHubSyncConfig = {
      enabled: Boolean(cfg.enabled),
      explicitToggle,
      repoFullName: normalizedRepo,
      branch: cleanBranch,
      token: cleanToken,
      autoGitPushLocal: Boolean(cfg.autoGitPushLocal),
      source: cfg.source ?? "manual",
    };
    localStorage.setItem(GITHUB_SYNC_CONFIG_KEY, JSON.stringify(toSave));
  } catch {
    // ignore storage errors
  }
}

export function resetGitHubSyncConfigToEnv(): GitHubSyncConfig {
  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    try {
      localStorage.removeItem(GITHUB_SYNC_CONFIG_KEY);
    } catch {
      // ignore storage errors
    }
  }
  return readGitHubSyncConfig();
}

export function getReadyGitHubStatus(cfg?: GitHubSyncConfig): SyncTargetStatus {
  const effective = cfg ?? readGitHubSyncConfig();
  const hasValid =
    isValidRepoFullName(effective.repoFullName) &&
    isValidGitHubToken(effective.token);
  if (effective.enabled && hasValid) {
    return {
      state: "ok",
      message:
        effective.source === "env"
          ? "Ready (.env.local)"
          : `Ready (${effective.repoFullName}:${effective.branch})`,
    };
  }
  if (!effective.enabled && hasValid) {
    return {
      state: "skipped",
      message: "Paused (toggle ON in settings)",
    };
  }
  return {
    state: "idle",
    message: "Server Auto-Sync (/api/github-sync)",
  };
}

async function getApiAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore session read errors
  }
  return headers;
}

export function extractDocFromHtml(html: string): SiteDocument | undefined {
  if (!html) return undefined;
  const regex = new RegExp(
    `<script[^>]*id=["']${EDITOR_DOC_SCRIPT_ID}["'][^>]*>([\\s\\S]*?)<\\/script>`,
    "i"
  );
  const match = regex.exec(html);
  if (!match || !match[1]) return undefined;
  try {
    const unescaped = match[1].replace(/<\\\/script/gi, "</script").trim();
    const parsed = JSON.parse(unescaped) as unknown;
    const check = validateSiteDocument(parsed);
    return check.ok ? check.doc : undefined;
  } catch {
    return undefined;
  }
}

export function injectDocIntoHtml(html: string, doc: SiteDocument): string {
  const serialized = JSON.stringify(doc, null, 2).replace(/<\/script/gi, "<\\/script");
  const scriptBlock = `<script id="${EDITOR_DOC_SCRIPT_ID}" type="application/json">\n${serialized}\n</script>`;
  const existingRegex = new RegExp(
    `<script[^>]*id=["']${EDITOR_DOC_SCRIPT_ID}["'][^>]*>[\\s\\S]*?<\\/script>`,
    "i"
  );
  if (existingRegex.test(html)) {
    return html.replace(existingRegex, scriptBlock);
  }
  if (/<\/body>/i.test(html)) {
    return html.replace(/<\/body>/i, `  ${scriptBlock}\n</body>`);
  }
  return `${html.trimEnd()}\n${scriptBlock}\n`;
}

function buildBuiltinFallbackPages(): GitHubPublicPageInfo[] {
  return BUILTIN_SITE_PAGES.map((p) => ({
    name: p.htmlFile,
    slug: p.slug,
    path: `public/${p.htmlFile}`,
    sha: null,
    size: 0,
    htmlUrl: null,
  }));
}

function base64ToUtf8(b64: string): string {
  const clean = String(b64 || "").replace(/\s+/g, "");
  if (!clean) return "";
  if (typeof atob === "function") {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }
  return Buffer.from(clean, "base64").toString("utf8");
}

async function listGitHubPublicPagesDirect(
  cfg: GitHubSyncConfig
): Promise<GitHubPublicPageInfo[] | null> {
  const parts = normalizeGitHubRepoFullName(cfg.repoFullName).split("/").filter(Boolean);
  if (parts.length !== 2 || !isValidGitHubToken(cfg.token)) return null;
  const [owner, repo] = parts;
  const branch = cfg.branch || "main";
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/public?ref=${encodeURIComponent(branch)}`;
  try {
    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.token.trim()}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    });
    if (!resp.ok) return null;
    const json = (await resp.json().catch(() => [])) as Array<{
      type?: string;
      name?: string;
      path?: string;
      sha?: string;
      size?: number;
      html_url?: string;
    }>;
    if (!Array.isArray(json)) return null;
    const pages = json
      .filter(
        (item) =>
          item &&
          item.type === "file" &&
          typeof item.name === "string" &&
          item.name.toLowerCase().endsWith(".html") &&
          item.name !== "index.old.html"
      )
      .map((item) => ({
        name: item.name!,
        slug: item.name === "index.html" ? "home" : item.name!.replace(/\.html$/i, ""),
        path: item.path || `public/${item.name}`,
        sha: item.sha || null,
        size: item.size || 0,
        htmlUrl: item.html_url || null,
      }));
    return pages.length > 0 ? pages : null;
  } catch {
    return null;
  }
}

async function pullGitHubFileDirect(
  cfg: GitHubSyncConfig,
  filePath: string
): Promise<{ ok: boolean; html?: string; sha?: string | null; error?: string }> {
  const parts = normalizeGitHubRepoFullName(cfg.repoFullName).split("/").filter(Boolean);
  if (parts.length !== 2 || !isValidGitHubToken(cfg.token)) {
    return { ok: false, error: "Direct GitHub token not configured" };
  }
  const [owner, repo] = parts;
  const branch = cfg.branch || "main";
  const encoded = encodeGitHubContentsPath(filePath);
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encoded}?ref=${encodeURIComponent(branch)}`;
  try {
    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${cfg.token.trim()}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
    });
    const json = (await resp.json().catch(() => ({}))) as {
      content?: string;
      sha?: string;
      message?: string;
    };
    if (!resp.ok || typeof json.content !== "string") {
      return {
        ok: false,
        error: `Direct GitHub HTTP ${resp.status}: ${json.message || "fetch failed"}`,
      };
    }
    return {
      ok: true,
      html: base64ToUtf8(json.content),
      sha: json.sha || null,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Direct GitHub network error: ${err.message}`
          : "Direct GitHub network error",
    };
  }
}

export async function fetchGitHubPublicPages(): Promise<{
  ok: boolean;
  pages: GitHubPublicPageInfo[];
  tokenConfigured: boolean;
  source?: "github" | "local-origin";
  errorCode?: string;
  error?: string;
}> {
  if (Platform.OS !== "web" || typeof fetch === "undefined") {
    return {
      ok: true,
      pages: buildBuiltinFallbackPages(),
      tokenConfigured: false,
      source: "local-origin",
    };
  }
  const ghCfg = autoEnableGitHubDirectSync();
  try {
    const headers = await getApiAuthHeaders();
    const resp = await fetch("/api/github-sync", {
      method: "GET",
      headers,
      cache: "no-store",
    });
    const contentType = resp.headers.get("content-type") || "";
    if (resp.ok && contentType.includes("application/json")) {
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        pages?: GitHubPublicPageInfo[];
        tokenConfigured?: boolean;
      };
      if (json.ok && Array.isArray(json.pages) && json.pages.length > 0) {
        return {
          ok: true,
          pages: json.pages,
          tokenConfigured: Boolean(json.tokenConfigured),
          source: "github",
        };
      }
    }
  } catch {
    // Fall through to Direct GitHub Contents API / built-in fallback
  }

  if (ghCfg.enabled && isValidGitHubToken(ghCfg.token)) {
    const directPages = await listGitHubPublicPagesDirect(ghCfg);
    if (directPages) {
      return {
        ok: true,
        pages: directPages,
        tokenConfigured: true,
        source: "github",
      };
    }
  }

  return {
    ok: true,
    pages: buildBuiltinFallbackPages(),
    tokenConfigured: Boolean(ghCfg.enabled && isValidGitHubToken(ghCfg.token)),
    source: "local-origin",
  };
}

export async function pullGitHubPageForEditor(slug: string): Promise<GitHubPullResult> {
  const htmlFile = getPublicHtmlFilename(slug);
  const htmlPath = slugToPublicHtmlPath(slug);
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "home";
  const jsonPath = `src/data/synced-pages/${safeSlug}.json`;

  if (Platform.OS !== "web" || typeof fetch === "undefined") {
    return {
      ok: false,
      htmlPath,
      sha: null,
      tokenConfigured: false,
      error: "Web runtime required",
    };
  }

  const ghCfg = autoEnableGitHubDirectSync();
  let ghTokenConfigured = Boolean(ghCfg.enabled && isValidGitHubToken(ghCfg.token));
  let ghErrorMsg = "";
  let ghErrorCode: string | undefined;

  // 1) Primary: Server-side /api/github-sync (uses Vercel GITHUB_TOKEN automatically)
  try {
    const headers = await getApiAuthHeaders();
    const resp = await fetch(`/api/github-sync?path=${encodeURIComponent(htmlPath)}`, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    const contentType = resp.headers.get("content-type") || "";
    const json = contentType.includes("application/json")
      ? ((await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          path?: string;
          sha?: string | null;
          content?: string;
          tokenConfigured?: boolean;
          error?: string;
          message?: string;
        })
      : {};

    if (json.tokenConfigured !== undefined) {
      ghTokenConfigured = Boolean(json.tokenConfigured) || ghTokenConfigured;
    }

    if (resp.ok && json.ok && typeof json.content === "string" && json.content.trim()) {
      const html = json.content;
      const sha = json.sha ?? null;
      githubHtmlCache.set(safeSlug, { path: htmlPath, sha, html });

      let doc = extractDocFromHtml(html);
      if (!doc) {
        try {
          const jResp = await fetch(`/api/github-sync?path=${encodeURIComponent(jsonPath)}`, {
            method: "GET",
            headers,
            cache: "no-store",
          });
          if (jResp.ok) {
            const jJson = (await jResp.json().catch(() => ({}))) as {
              ok?: boolean;
              content?: string;
            };
            if (jJson.ok && typeof jJson.content === "string") {
              const parsed = JSON.parse(jJson.content) as unknown;
              const check = validateSiteDocument(parsed);
              if (check.ok) doc = check.doc;
            }
          }
        } catch {
          // Non-fatal
        }
      }

      return {
        ok: true,
        source: "github",
        htmlPath,
        sha,
        html,
        doc,
        tokenConfigured: ghTokenConfigured,
      };
    }

    ghErrorCode = json.error || `HTTP_${resp.status}`;
    const detail = json.message || json.error || `Request failed`;
    ghErrorMsg = `HTTP ${resp.status}: ${detail}`;
  } catch (err) {
    ghErrorMsg =
      err instanceof Error
        ? `Network error reaching /api/github-sync (${err.message})`
        : "Network error reaching /api/github-sync";
  }

  // 2) Secondary: Direct GitHub Contents API when VITE_GITHUB_TOKEN or localStorage token is configured
  if (ghCfg.enabled && isValidGitHubToken(ghCfg.token)) {
    const directRes = await pullGitHubFileDirect(ghCfg, htmlPath);
    if (directRes.ok && typeof directRes.html === "string" && directRes.html.trim()) {
      const sha = directRes.sha ?? null;
      githubHtmlCache.set(safeSlug, { path: htmlPath, sha, html: directRes.html });
      return {
        ok: true,
        source: "github-direct",
        htmlPath,
        sha,
        html: directRes.html,
        doc: extractDocFromHtml(directRes.html),
        tokenConfigured: true,
      };
    }
    if (directRes.error) {
      ghErrorMsg = `${ghErrorMsg} | ${directRes.error}`;
    }
  }

  // 3) Smart Same-Origin Fallback (Zero 404 Error on Localhost / Static Preview):
  // Fetch /<active-page>.html directly from the same origin.
  const originHtml = await fetchSameOriginHtml(htmlFile);
  if (originHtml) {
    const localDraft = readLocalHtmlDraft(safeSlug, originHtml);
    const effectiveHtml = localDraft || originHtml;
    githubHtmlCache.set(safeSlug, { path: htmlPath, sha: null, html: effectiveHtml });
    return {
      ok: true,
      source: localDraft ? "local-draft" : "local-origin",
      htmlPath,
      sha: null,
      html: effectiveHtml,
      doc: extractDocFromHtml(effectiveHtml),
      tokenConfigured: ghTokenConfigured,
      ...(ghErrorMsg ? { errorCode: ghErrorCode, error: ghErrorMsg } : {}),
    };
  }

  return {
    ok: false,
    htmlPath,
    sha: null,
    tokenConfigured: ghTokenConfigured,
    errorCode: ghErrorCode,
    error: ghErrorMsg || `Unable to load /${htmlFile}`,
  };
}

async function commitGitHubFilesViaApi(
  files: Array<{ path: string; content?: string; contentBase64?: string; message?: string }>,
  message: string
): Promise<{
  ok: boolean;
  status?: number;
  errorCode?: string;
  message?: string;
  sha?: string | null;
}> {
  try {
    const headers = await getApiAuthHeaders();
    const resp = await fetch("/api/github-sync", {
      method: "POST",
      headers,
      cache: "no-store",
      body: JSON.stringify({ files, message }),
    });
    const contentType = resp.headers.get("content-type") || "";
    const json = contentType.includes("application/json")
      ? ((await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          message?: string;
          committed?: Array<{ path?: string; sha?: string | null }>;
        })
      : {};
    if (!resp.ok || !json.ok) {
      const detail = json.message || json.error || "GitHub sync failed";
      return {
        ok: false,
        status: resp.status,
        errorCode: json.error || `HTTP_${resp.status}`,
        message: detail.startsWith("HTTP ") ? detail : `HTTP ${resp.status}: ${detail}`,
      };
    }
    const firstSha = Array.isArray(json.committed) ? json.committed[0]?.sha ?? null : null;
    return { ok: true, status: resp.status, sha: firstSha };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Network error reaching /api/github-sync (${err.message})`
          : "Network error reaching /api/github-sync",
    };
  }
}

export function getInitialTripleSyncStatus(): TripleSyncStatus {
  return {
    supabase: { state: "idle", message: "Not synced yet" },
    localFile: { state: "idle", message: "Not synced yet" },
    github: getReadyGitHubStatus(),
  };
}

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

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function blobToCleanBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error("Failed to read file bytes"));
    reader.readAsDataURL(blob);
  });
}

function encodeGitHubContentsPath(filePath: string): string {
  return filePath
    .split("/")
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

async function putGitHubBase64File(opts: {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  filePath: string;
  contentBase64: string;
  message: string;
}): Promise<void> {
  return enqueueGitHubWrite(async () => {
    const { owner, repo, branch, token, filePath, contentBase64, message } = opts;
    const encodedPath = encodeGitHubContentsPath(filePath);
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}`;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    };

    const cleanBase64 = contentBase64
      .replace(/^data:[^;]+;base64,/, "")
      .replace(/\s+/g, "");

    const fetchExistingSha = async (): Promise<string | undefined> => {
      const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
        method: "GET",
        headers,
        cache: "no-store",
      });
      if (getResp.ok) {
        const existingJson = (await getResp.json().catch(() => ({}))) as {
          sha?: string;
        };
        return typeof existingJson.sha === "string" ? existingJson.sha : undefined;
      }
      if (getResp.status !== 404) {
        const errBody = (await getResp.json().catch(() => ({}))) as {
          message?: string;
        };
        throw new Error(
          errBody.message || `GitHub lookup failed (${getResp.status})`
        );
      }
      return undefined;
    };

    for (let attempt = 0; attempt < 3; attempt++) {
      const existingSha = await fetchExistingSha();
      const putResp = await fetch(apiUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message,
          content: cleanBase64,
          branch,
          ...(existingSha ? { sha: existingSha } : {}),
        }),
      });

      if (putResp.ok) return;

      // Retry up to 2 times on 409 SHA conflict after re-fetching the latest blob SHA
      if (putResp.status === 409 && attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 120 * (attempt + 1)));
        continue;
      }

      const errBody = (await putResp.json().catch(() => ({}))) as {
        message?: string;
      };
      throw new Error(
        errBody.message || `GitHub push failed (${putResp.status})`
      );
    }
  });
}

async function putGitHubFile(opts: {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  filePath: string;
  contentText: string;
  message: string;
}): Promise<void> {
  return putGitHubBase64File({
    owner: opts.owner,
    repo: opts.repo,
    branch: opts.branch,
    token: opts.token,
    filePath: opts.filePath,
    contentBase64: utf8ToBase64(opts.contentText),
    message: opts.message,
  });
}

export function stageBinaryAssetForSync(asset: StagedUploadAsset): void {
  pendingUploadAssets.set(asset.repoPath, {
    ...asset,
    contentBase64: asset.contentBase64.replace(/^data:[^;]+;base64,/, "").trim(),
  });
}

function mimeToExt(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes("svg")) return "svg";
  if (lower.includes("png")) return "png";
  if (lower.includes("jpeg") || lower.includes("jpg")) return "jpg";
  if (lower.includes("webp")) return "webp";
  if (lower.includes("gif")) return "gif";
  if (lower.includes("avif")) return "avif";
  if (lower.includes("woff2")) return "woff2";
  if (lower.includes("woff")) return "woff";
  if (lower.includes("ttf")) return "ttf";
  if (lower.includes("otf")) return "otf";
  return "bin";
}

function hashShort(input: string): string {
  let h = 2166136261;
  const len = Math.min(input.length, 4096);
  for (let i = 0; i < len; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

/**
 * Strips any embedded base64 `data:...;base64,...` strings from a SiteDocument,
 * staging them as organized `public/uploads/<category>/<filename>` files and
 * replacing them with clean `/uploads/...` URLs inside the JSON.
 */
function extractEmbeddedDataUrlsFromDoc(doc: SiteDocument): {
  cleanDoc: SiteDocument;
  extracted: StagedUploadAsset[];
} {
  const extracted: StagedUploadAsset[] = [];

  const transformNode = (node: unknown, keyHint: string): unknown => {
    if (typeof node === "string") {
      const m = /^data:([^;]+);base64,([a-zA-Z0-9+/=\s]+)$/i.exec(node.trim());
      if (m) {
        const mime = m[1] ?? "application/octet-stream";
        const contentBase64 = m[2].replace(/\s+/g, "");
        const ext = mimeToExt(mime);
        const hintStem = keyHint.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 24) || "asset";
        const filename = `${hintStem}-${hashShort(contentBase64)}.${ext}`;
        const routed = resolveOrganizedUploadPaths(filename, ext);
        const asset: StagedUploadAsset = {
          repoPath: routed.repoPath,
          publicUrl: routed.publicUrl,
          contentBase64,
          mime,
        };
        extracted.push(asset);
        stageBinaryAssetForSync(asset);
        return routed.publicUrl;
      }
      return node;
    }
    if (Array.isArray(node)) {
      return node.map((item, idx) => transformNode(item, `${keyHint}-${idx}`));
    }
    if (node && typeof node === "object") {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        out[k] = transformNode(v, k);
      }
      return out;
    }
    return node;
  };

  const cleanDoc = transformNode(doc, "asset") as SiteDocument;
  return { cleanDoc, extracted };
}

async function postAssetsToLocalSync(
  assets: StagedUploadAsset[]
): Promise<boolean> {
  if (Platform.OS !== "web" || !isLocalhostRuntime() || typeof fetch === "undefined") {
    return false;
  }
  if (assets.length === 0) return false;

  let wroteLocal = false;
  try {
    const resp = await fetch(LOCAL_SYNC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assets }),
    });
    if (resp.ok) {
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean };
      if (json.ok) wroteLocal = true;
    }
  } catch {
    // Local sync server offline; try Metro fallback below
  }

  if (!wroteLocal && typeof __DEV__ !== "undefined" && __DEV__) {
    try {
      const metroResp = await fetch("/__editor/sync-content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assets }),
      });
      if (metroResp.ok) wroteLocal = true;
    } catch {
      // Non-fatal
    }
  }

  return wroteLocal;
}

/**
 * Immediately stages an uploaded binary file (image, font, SVG icon, or media)
 * and writes it to local disk (`public/uploads/<category>/<sanitized-filename>`)
 * and/or GitHub Direct API if configured.
 */
export async function uploadBinaryAssetToLocalAndGitHub(params: {
  filename: string;
  fallbackExt?: string;
  contentBase64: string;
  mime?: string;
}): Promise<{
  repoPath: string;
  publicUrl: string;
  localWritten: boolean;
  githubUploaded: boolean;
  rawUrl?: string;
}> {
  const routed = resolveOrganizedUploadPaths(params.filename, params.fallbackExt);
  const cleanB64 = params.contentBase64.replace(/^data:[^;]+;base64,/, "").trim();

  const staged: StagedUploadAsset = {
    repoPath: routed.repoPath,
    publicUrl: routed.publicUrl,
    contentBase64: cleanB64,
    mime: params.mime,
  };
  stageBinaryAssetForSync(staged);

  const localWritten = await postAssetsToLocalSync([staged]);

  let githubUploaded = false;
  let rawUrl: string | undefined;

  // 1) Primary: Upload via server-side /api/github-upload (uses Vercel GITHUB_TOKEN)
  if (Platform.OS === "web" && typeof fetch !== "undefined") {
    try {
      const headers = await getApiAuthHeaders();
      const apiResp = await fetch("/api/github-upload", {
        method: "POST",
        headers,
        cache: "no-store",
        body: JSON.stringify({
          filename: routed.sanitizedFilename,
          repoPath: routed.repoPath,
          contentBase64: cleanB64,
          message: `chore(uploads): add ${routed.sanitizedFilename} via editor`,
        }),
      });
      if (apiResp.ok) {
        const apiJson = (await apiResp.json().catch(() => ({}))) as {
          ok?: boolean;
          rawUrl?: string;
        };
        if (apiJson.ok) {
          githubUploaded = true;
          rawUrl = apiJson.rawUrl;
          pendingUploadAssets.delete(routed.repoPath);
        }
      }
    } catch {
      // Fall back to direct GitHub API if configured locally
    }
  }

  // 2) Fallback: Direct GitHub Contents API when manual/local VITE_GITHUB_TOKEN is set
  const ghCfg = autoEnableGitHubDirectSync();
  if (!githubUploaded && ghCfg.enabled && isValidGitHubToken(ghCfg.token)) {
    const normalizedRepo = normalizeGitHubRepoFullName(ghCfg.repoFullName);
    const parts = normalizedRepo.split("/").map((p) => p.trim());
    if (parts.length === 2 && parts[0] && parts[1] && typeof fetch !== "undefined") {
      const [owner, repo] = parts;
      try {
        await putGitHubBase64File({
          owner,
          repo,
          branch: ghCfg.branch,
          token: ghCfg.token.trim(),
          filePath: routed.repoPath,
          contentBase64: cleanB64,
          message: `chore(uploads): add ${routed.sanitizedFilename} to ${routed.category}`,
        });
        githubUploaded = true;
        rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${ghCfg.branch}/${routed.repoPath}`;
        pendingUploadAssets.delete(routed.repoPath);
      } catch {
        // Keep in pendingUploadAssets so next Sync Now / Publish retries it
      }
    }
  }

  return {
    repoPath: routed.repoPath,
    publicUrl: routed.publicUrl,
    localWritten,
    githubUploaded,
    rawUrl,
  };
}

/**
 * Syncs edited SiteDocument, uploaded binary assets, and unified asset registry to:
 * 1) Local browser snapshot + Local File Sync Server / Metro middleware (on localhost)
 * 2) Direct GitHub Contents API (using `.env.local` VITE_GITHUB_* or manual fallback config)
 */
export async function syncEditorStateToDevCode(
  slug: string,
  doc: SiteDocument,
  extraAssets?: Record<string, UnifiedAssetEntry>,
  options?: { htmlContent?: string; baseHtml?: string }
): Promise<{ localFile: SyncTargetStatus; github: SyncTargetStatus }> {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "home";
  const htmlFile = getPublicHtmlFilename(slug);
  const htmlPath = slugToPublicHtmlPath(slug);
  const explicitHtml =
    typeof options?.htmlContent === "string" && options.htmlContent.trim()
      ? options.htmlContent
      : undefined;

  const { cleanDoc } = extractEmbeddedDataUrlsFromDoc(doc);
  const assetsToSync = Array.from(pendingUploadAssets.values());

  const snapshot = readSyncedSiteContent();
  const nextSnapshot: SiteContentSnapshot = {
    schema: 1,
    updatedAt: new Date().toISOString(),
    pages: {
      ...snapshot.pages,
      [slug]: cleanDoc,
    },
    assetRegistry: {
      ...snapshot.assetRegistry,
      ...readAssetRegistry(),
      ...(extraAssets ?? {}),
    },
  };

  if (Platform.OS === "web" && typeof localStorage !== "undefined") {
    try {
      if (explicitHtml) {
        writeLocalHtmlDraft(safeSlug, options?.baseHtml ?? explicitHtml, explicitHtml);
      } else {
        localStorage.setItem(LOCAL_CONTENT_KEY, JSON.stringify(nextSnapshot));
      }
    } catch {
      // ignore storage quota errors
    }
  }

  const ghCfg = autoEnableGitHubDirectSync();
  const nowStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  let localFileStatus: SyncTargetStatus = explicitHtml
    ? {
        state: "ok",
        message: `Saved draft locally for ${htmlFile}`,
        updatedAt: nowStr,
      }
    : {
        state: "skipped",
        message: "Available on localhost",
      };
  let localGitPushed = false;
  let localGitMessage = "";

  // 1. Local Project File Sync (localhost only)
  if (Platform.OS === "web" && isLocalhostRuntime() && typeof fetch !== "undefined") {
    let localSynced = false;

    try {
      const resp = await fetch(LOCAL_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: safeSlug,
          htmlFile: explicitHtml ? htmlFile : undefined,
          htmlContent: explicitHtml,
          doc: explicitHtml ? undefined : cleanDoc,
          snapshot: explicitHtml ? undefined : nextSnapshot,
          assets: assetsToSync,
          autoGitPush: ghCfg.autoGitPushLocal,
        }),
      });
      if (resp.ok) {
        const resJson = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          gitPushed?: boolean;
          gitMessage?: string;
        };
        if (resJson.ok) {
          localSynced = true;
          localGitPushed = Boolean(resJson.gitPushed);
          localGitMessage = resJson.gitMessage ?? "";
        }
      }
    } catch {
      // Local sync server not running; localStorage draft is already saved
    }

    if (!explicitHtml && typeof __DEV__ !== "undefined" && __DEV__) {
      try {
        const metroResp = await fetch("/__editor/sync-content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: safeSlug,
            doc: cleanDoc,
            snapshot: nextSnapshot,
            assets: assetsToSync,
          }),
        });
        if (metroResp.ok) {
          localSynced = true;
        }
      } catch {
        // Non-fatal
      }
    }

    localFileStatus = localSynced
      ? {
          state: "ok",
          message: explicitHtml
            ? `Saved ${htmlPath} locally`
            : assetsToSync.length > 0
            ? `Synced src/data/synced-pages/${safeSlug}.json + ${assetsToSync.length} upload(s)`
            : `Synced src/data/synced-pages/${safeSlug}.json & public/data/site-snapshot.json`,
          updatedAt: nowStr,
        }
      : explicitHtml
      ? {
          state: "ok",
          message: `Saved ${htmlFile} in browser storage`,
          updatedAt: nowStr,
        }
      : {
          state: "skipped",
          message: "Local sync server offline (run `npm run dev:sync`)",
        };
  }

  // 2. GitHub Two-Way Sync (Server /api/github-sync first, direct Contents API fallback)
  let githubStatus: SyncTargetStatus = {
    state: "idle",
    message: "Pending sync",
  };

  if (Platform.OS === "web" && typeof fetch !== "undefined") {
    const filesToCommit: Array<{
      path: string;
      content?: string;
      contentBase64?: string;
      message?: string;
    }> = [];

    for (const asset of assetsToSync) {
      filesToCommit.push({
        path: asset.repoPath,
        contentBase64: asset.contentBase64,
        message: `chore(uploads): sync ${asset.repoPath}`,
      });
    }

    if (explicitHtml) {
      githubHtmlCache.set(safeSlug, {
        path: htmlPath,
        sha: githubHtmlCache.get(safeSlug)?.sha ?? null,
        html: explicitHtml,
      });
      filesToCommit.push({
        path: htmlPath,
        content: explicitHtml,
        message: `chore(editor): update ${htmlPath} via visual editor`,
      });
    } else {
      let cachedEntry = githubHtmlCache.get(safeSlug);
      if (!cachedEntry) {
        const pulled = await pullGitHubPageForEditor(slug);
        if (pulled.ok && typeof pulled.html === "string") {
          cachedEntry = { path: htmlPath, sha: pulled.sha, html: pulled.html };
        }
      }
      if (cachedEntry && cachedEntry.html) {
        const updatedHtml = injectDocIntoHtml(cachedEntry.html, cleanDoc);
        githubHtmlCache.set(safeSlug, { ...cachedEntry, html: updatedHtml });
        filesToCommit.push({
          path: htmlPath,
          content: updatedHtml,
          message: `chore(editor): sync ${htmlPath}`,
        });
      }
      filesToCommit.push({
        path: `src/data/synced-pages/${safeSlug}.json`,
        content: JSON.stringify(cleanDoc, null, 2) + "\n",
        message: `chore(editor): sync page ${safeSlug}`,
      });
      filesToCommit.push({
        path: "public/data/site-snapshot.json",
        content: JSON.stringify(nextSnapshot, null, 2) + "\n",
        message: `chore(editor): update site snapshot (${safeSlug})`,
      });
    }

    const apiRes = await commitGitHubFilesViaApi(
      filesToCommit,
      `chore(editor): auto-sync ${htmlPath}`
    );

    if (apiRes.ok) {
      for (const asset of assetsToSync) {
        pendingUploadAssets.delete(asset.repoPath);
      }
      if (explicitHtml) {
        githubHtmlCache.set(safeSlug, {
          path: htmlPath,
          sha: apiRes.sha ?? githubHtmlCache.get(safeSlug)?.sha ?? null,
          html: explicitHtml,
        });
      }
      githubStatus = {
        state: "ok",
        message:
          assetsToSync.length > 0
            ? `Synced ${htmlPath} + ${assetsToSync.length} asset(s) ✓`
            : `Synced ${htmlPath} with GitHub ✓`,
        updatedAt: nowStr,
      };
    } else if (ghCfg.enabled && isValidGitHubToken(ghCfg.token)) {
      const normalizedRepo = normalizeGitHubRepoFullName(ghCfg.repoFullName);
      const trimmedToken = ghCfg.token.trim();
      const parts = normalizedRepo.split("/").map((p) => p.trim());
      if (parts.length === 2 && parts[0] && parts[1]) {
        const [owner, repo] = parts;
        try {
          let uploadedAssetsCount = 0;
          for (const asset of assetsToSync) {
            await putGitHubBase64File({
              owner,
              repo,
              branch: ghCfg.branch,
              token: trimmedToken,
              filePath: asset.repoPath,
              contentBase64: asset.contentBase64,
              message: `chore(uploads): sync ${asset.repoPath}`,
            });
            pendingUploadAssets.delete(asset.repoPath);
            uploadedAssetsCount += 1;
          }

          if (explicitHtml) {
            await putGitHubFile({
              owner,
              repo,
              branch: ghCfg.branch,
              token: trimmedToken,
              filePath: htmlPath,
              contentText: explicitHtml,
              message: `chore(editor): update ${htmlPath} via visual editor`,
            });
          } else {
            const cachedEntry = githubHtmlCache.get(safeSlug);
            if (cachedEntry && cachedEntry.html) {
              const updatedHtml = injectDocIntoHtml(cachedEntry.html, cleanDoc);
              await putGitHubFile({
                owner,
                repo,
                branch: ghCfg.branch,
                token: trimmedToken,
                filePath: htmlPath,
                contentText: updatedHtml,
                message: `chore(editor): sync ${htmlPath}`,
              });
            }

            await putGitHubFile({
              owner,
              repo,
              branch: ghCfg.branch,
              token: trimmedToken,
              filePath: `src/data/synced-pages/${safeSlug}.json`,
              contentText: JSON.stringify(cleanDoc, null, 2) + "\n",
              message: `chore(editor): sync page ${safeSlug}`,
            });
            await putGitHubFile({
              owner,
              repo,
              branch: ghCfg.branch,
              token: trimmedToken,
              filePath: "public/data/site-snapshot.json",
              contentText: JSON.stringify(nextSnapshot, null, 2) + "\n",
              message: `chore(editor): update site snapshot (${safeSlug})`,
            });
          }
          githubStatus = {
            state: "ok",
            message:
              uploadedAssetsCount > 0
                ? `Synced ${htmlPath} + ${uploadedAssetsCount} upload(s) (${owner}/${repo}:${ghCfg.branch})`
                : `Synced to GitHub (${owner}/${repo}:${ghCfg.branch})`,
            updatedAt: nowStr,
          };
        } catch (err) {
          githubStatus = {
            state: "error",
            message: err instanceof Error ? err.message : "GitHub sync failed",
          };
        }
      }
    } else if (isLocalhostRuntime() && (apiRes.status === 404 || apiRes.status === 401 || !apiRes.status)) {
      githubStatus = {
        state: "skipped",
        message: "Local HTML Mode ✓ (GitHub sync runs on Vercel)",
        updatedAt: nowStr,
      };
    } else {
      githubStatus = {
        state: "error",
        message: apiRes.message || "GitHub sync failed",
      };
    }
  } else if (ghCfg.autoGitPushLocal && isLocalhostRuntime()) {
    githubStatus = localGitPushed
      ? {
          state: "ok",
          message: localGitMessage || "Auto-pushed via local git",
          updatedAt: nowStr,
        }
      : {
          state: localFileStatus.state === "ok" ? "error" : "skipped",
          message:
            localGitMessage ||
            "Run `npm run dev:sync` to enable local Auto Git Push",
        };
  }

  return { localFile: localFileStatus, github: githubStatus };
}
