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

export interface GitHubSyncConfig {
  enabled: boolean;
  repoFullName: string; // e.g. "owner/repo"
  branch: string;
  token: string;
  autoGitPushLocal: boolean;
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

const LOCAL_CONTENT_KEY = "fest_site_content_sync_v1";
const GITHUB_SYNC_CONFIG_KEY = "fest_github_sync_cfg_v1";
const LOCAL_SYNC_URL = "http://127.0.0.1:4199/sync";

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

export function readGitHubSyncConfig(): GitHubSyncConfig {
  const defaults: GitHubSyncConfig = {
    enabled: false,
    repoFullName:
      typeof process !== "undefined" && process.env?.EXPO_PUBLIC_GITHUB_REPO
        ? normalizeGitHubRepoFullName(String(process.env.EXPO_PUBLIC_GITHUB_REPO))
        : "",
    branch: "main",
    token: "",
    autoGitPushLocal: false,
  };

  if (Platform.OS !== "web" || typeof localStorage === "undefined") {
    return defaults;
  }

  try {
    const raw = localStorage.getItem(GITHUB_SYNC_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GitHubSyncConfig>;
    return {
      enabled: Boolean(parsed.enabled),
      repoFullName: normalizeGitHubRepoFullName(
        String(parsed.repoFullName ?? defaults.repoFullName)
      ),
      branch: String(parsed.branch || "main").trim() || "main",
      token: String(parsed.token ?? "").trim(),
      autoGitPushLocal: Boolean(parsed.autoGitPushLocal),
    };
  } catch {
    return defaults;
  }
}

export function writeGitHubSyncConfig(cfg: GitHubSyncConfig): void {
  if (Platform.OS !== "web" || typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(GITHUB_SYNC_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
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

async function putGitHubFile(opts: {
  owner: string;
  repo: string;
  branch: string;
  token: string;
  filePath: string;
  contentText: string;
  message: string;
}): Promise<void> {
  const { owner, repo, branch, token, filePath, contentText, message } = opts;
  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${filePath}`;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
  };

  let existingSha: string | undefined;
  const getResp = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });
  if (getResp.ok) {
    const existingJson = (await getResp.json().catch(() => ({}))) as {
      sha?: string;
    };
    if (typeof existingJson.sha === "string") {
      existingSha = existingJson.sha;
    }
  } else if (getResp.status !== 404) {
    const errBody = (await getResp.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message || `GitHub lookup failed (${getResp.status})`);
  }

  const putResp = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message,
      content: utf8ToBase64(contentText),
      branch,
      ...(existingSha ? { sha: existingSha } : {}),
    }),
  });

  if (!putResp.ok) {
    const errBody = (await putResp.json().catch(() => ({}))) as { message?: string };
    throw new Error(errBody.message || `GitHub push failed (${putResp.status})`);
  }
}

/**
 * Syncs edited SiteDocument and unified asset registry to:
 * 1) Local browser snapshot + Local File Sync Server / Metro middleware (on localhost)
 * 2) Direct GitHub Contents API (on localhost or live web, using user-configured PAT)
 */
export async function syncEditorStateToDevCode(
  slug: string,
  doc: SiteDocument,
  extraAssets?: Record<string, UnifiedAssetEntry>
): Promise<{ localFile: SyncTargetStatus; github: SyncTargetStatus }> {
  const safeSlug =
    slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "home";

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

  const ghCfg = readGitHubSyncConfig();
  const nowStr = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  let localFileStatus: SyncTargetStatus = {
    state: "skipped",
    message: "Available on localhost",
  };
  let localGitPushed = false;
  let localGitMessage = "";

  // 1. Local Project File Sync (localhost only)
  if (Platform.OS === "web" && isLocalhostRuntime() && typeof fetch !== "undefined") {
    let localSynced = false;
    let lastLocalErr = "";

    try {
      const resp = await fetch(LOCAL_SYNC_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: safeSlug,
          doc,
          snapshot: nextSnapshot,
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
      } else {
        lastLocalErr = `Local sync server HTTP ${resp.status}`;
      }
    } catch {
      // Local sync server not running; try Metro dev middleware fallback below
    }

    if (typeof __DEV__ !== "undefined" && __DEV__) {
      try {
        const metroResp = await fetch("/__editor/sync-content", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: safeSlug,
            doc,
            snapshot: nextSnapshot,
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
          message: `Synced src/data/synced-pages/${safeSlug}.json & public/data/site-snapshot.json`,
          updatedAt: nowStr,
        }
      : {
          state: "skipped",
          message:
            lastLocalErr ||
            "Local sync server offline (run `npm run dev:sync`)",
        };
  }

  // 2. GitHub Sync (Direct Contents API, works on both localhost & live web)
  let githubStatus: SyncTargetStatus = {
    state: "skipped",
    message: "Configure Repo & PAT in Sync Settings",
  };

  if (ghCfg.enabled) {
    const normalizedRepo = normalizeGitHubRepoFullName(ghCfg.repoFullName);
    const trimmedToken = ghCfg.token.trim();
    const parts = normalizedRepo.split("/").map((p) => p.trim());
    if (!normalizedRepo || !trimmedToken) {
      githubStatus = {
        state: "error",
        message: "Enter owner/repo and GitHub PAT",
      };
    } else if (parts.length !== 2 || !parts[0] || !parts[1]) {
      githubStatus = {
        state: "error",
        message: 'Repo must be in "owner/repo" format',
      };
    } else if (typeof fetch !== "undefined") {
      const [owner, repo] = parts;
      try {
        await putGitHubFile({
          owner,
          repo,
          branch: ghCfg.branch,
          token: trimmedToken,
          filePath: `src/data/synced-pages/${safeSlug}.json`,
          contentText: JSON.stringify(doc, null, 2) + "\n",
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
        githubStatus = {
          state: "ok",
          message: `Synced to GitHub (${owner}/${repo}:${ghCfg.branch})`,
          updatedAt: nowStr,
        };
      } catch (err) {
        githubStatus = {
          state: "error",
          message: err instanceof Error ? err.message : "GitHub sync failed",
        };
      }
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
