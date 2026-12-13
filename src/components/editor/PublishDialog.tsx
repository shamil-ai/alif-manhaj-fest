import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  adminGetDraft,
  adminGetSitePage,
  adminListAssets,
  adminPublish,
  adminRestoreVersion,
  adminUnpublish,
} from "@/lib/api/siteEditorApi";
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  SpinningLoader,
  Trash2,
  Upload,
  X,
} from "@/components/editor/icons";
import type { SiteAssetRow, SiteDocument } from "@/lib/siteEditor/types";
import {
  getEnvGitHubStatus,
  getReadyGitHubStatus,
  isLocalhostRuntime,
  isValidGitHubToken,
  readGitHubSyncConfig,
  resetGitHubSyncConfigToEnv,
  syncEditorStateToDevCode,
  writeGitHubSyncConfig,
  type GitHubSyncConfig,
  type SyncTargetStatus,
} from "@/lib/siteEditor/siteContentSync";
import { getSiteDocQueryKey } from "@/lib/siteEditor/useSiteDocument";
import { validateSiteDocument } from "@/lib/siteEditor/validate";

interface ReferencedImage {
  path?: string;
  assetId?: string;
  src?: string;
  builtinId?: string;
  alt?: string;
  decorative?: boolean;
  needsAssetLookup?: boolean;
}

function isRemoteAssetPath(path: string | undefined): boolean {
  if (!path) return false;
  const trimmed = path.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("../") ||
    /^https?:\/\//i.test(trimmed) ||
    /^data:/i.test(trimmed) ||
    /^blob:/i.test(trimmed)
  ) {
    return false;
  }
  return true;
}

function extractPublishError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === "object" && "message" in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === "string" && m.trim()) return m;
  }
  return fallback;
}

function collectReferencedImages(doc: SiteDocument): ReferencedImage[] {
  const out: ReferencedImage[] = [];
  if (!doc || typeof doc !== "object") return out;

  if (
    doc.pageBackground?.path ||
    doc.pageBackground?.assetId ||
    doc.pageBackground?.builtinId
  ) {
    out.push({
      path: doc.pageBackground.path,
      assetId: doc.pageBackground.assetId,
      builtinId: doc.pageBackground.builtinId,
      decorative: true,
      needsAssetLookup:
        Boolean(doc.pageBackground.assetId) ||
        isRemoteAssetPath(doc.pageBackground.path),
    });
  }
  if (
    doc.pageBackground?.fx?.texture?.source?.path ||
    doc.pageBackground?.fx?.texture?.source?.assetId
  ) {
    out.push({
      path: doc.pageBackground.fx.texture.source.path,
      assetId: doc.pageBackground.fx.texture.source.assetId,
      decorative: true,
      needsAssetLookup:
        Boolean(doc.pageBackground.fx.texture.source.assetId) ||
        isRemoteAssetPath(doc.pageBackground.fx.texture.source.path),
    });
  }

  if (doc.chrome?.navbar?.logoUrl?.trim()) {
    out.push({
      src: doc.chrome.navbar.logoUrl.trim(),
      decorative: true,
      needsAssetLookup: false,
    });
  }
  if (doc.chrome?.footer?.logoUrl?.trim()) {
    out.push({
      src: doc.chrome.footer.logoUrl.trim(),
      decorative: true,
      needsAssetLookup: false,
    });
  }

  for (const sec of doc.sections ?? []) {
    if (!sec || sec.kind !== "artboard" || !sec.artboards) continue;
    for (const ab of [sec.artboards.mobile, sec.artboards.desktop]) {
      if (!ab) continue;
      if (ab.background?.path || ab.background?.assetId || ab.background?.builtinId) {
        out.push({
          path: ab.background.path,
          assetId: ab.background.assetId,
          builtinId: ab.background.builtinId,
          decorative: true,
          needsAssetLookup:
            Boolean(ab.background.assetId) ||
            isRemoteAssetPath(ab.background.path),
        });
      }
      if (
        ab.background?.fx?.texture?.source?.path ||
        ab.background?.fx?.texture?.source?.assetId
      ) {
        out.push({
          path: ab.background.fx.texture.source.path,
          assetId: ab.background.fx.texture.source.assetId,
          decorative: true,
          needsAssetLookup:
            Boolean(ab.background.fx.texture.source.assetId) ||
            isRemoteAssetPath(ab.background.fx.texture.source.path),
        });
      }
      for (const el of ab.elements ?? []) {
        if (!el) continue;
        const pObj = el.props && typeof el.props === "object" ? el.props : {};
        if (el.kind === "image") {
          const p = typeof pObj.path === "string" ? pObj.path : undefined;
          const aid =
            typeof pObj.assetId === "string" ? pObj.assetId : undefined;
          const src = typeof pObj.src === "string" ? pObj.src : undefined;
          const bid =
            typeof pObj.builtinId === "string" ? pObj.builtinId : undefined;
          if (p || aid || src || bid) {
            out.push({
              path: p,
              assetId: aid,
              src,
              builtinId: bid,
              alt: typeof pObj.alt === "string" ? pObj.alt : "",
              decorative: Boolean(pObj.decorative),
              needsAssetLookup: Boolean(aid) || isRemoteAssetPath(p),
            });
          }
        }
        if (
          el.fx?.texture?.source?.path ||
          el.fx?.texture?.source?.assetId
        ) {
          out.push({
            path: el.fx.texture.source.path,
            assetId: el.fx.texture.source.assetId,
            decorative: true,
            needsAssetLookup:
              Boolean(el.fx.texture.source.assetId) ||
              isRemoteAssetPath(el.fx.texture.source.path),
          });
        }
        if (el.fx?.original?.path || el.fx?.original?.assetId) {
          out.push({
            path: el.fx.original.path,
            assetId: el.fx.original.assetId,
            decorative: true,
            needsAssetLookup:
              Boolean(el.fx.original.assetId) ||
              isRemoteAssetPath(el.fx.original.path),
          });
        }
      }
    }
  }
  return out;
}

export function PublishDialog({
  visible,
  publishedDoc,
  onClose,
  onPublished,
  onUnpublished,
}: {
  visible: boolean;
  publishedDoc: SiteDocument | null;
  onClose: () => void;
  onPublished: (versionId: string) => void;
  onUnpublished: () => void;
}) {
  const queryClient = useQueryClient();
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const pagesList = useEditorStore((s) => s.pagesList);
  const pageId = useEditorStore((s) => s.pageId);
  const publishedVersionId = useEditorStore((s) => s.publishedVersionId);
  const htmlMode = useEditorStore((s) => s.htmlMode);
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const baseHtmlContent = useEditorStore((s) => s.baseHtmlContent);
  const doc = useEditorStore((s) => s.doc);
  const saveDraft = useEditorStore((s) => s.saveDraft);
  const loadDraft = useEditorStore((s) => s.loadDraft);
  const tripleSync = useEditorStore((s) => s.tripleSync);
  const setTripleSync = useEditorStore((s) => s.setTripleSync);
  const pageTitle =
    (pagesList ?? []).find((p) => p?.slug === currentSlug)?.title || currentSlug;

  const [note, setNote] = useState("");
  const [assets, setAssets] = useState<SiteAssetRow[] | null>(null);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manualSyncBusy, setManualSyncBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [envGh, setEnvGh] = useState(() => getEnvGitHubStatus());
  const [syncCfg, setSyncCfg] = useState<GitHubSyncConfig>(() =>
    readGitHubSyncConfig()
  );
  const [syncPanelOpen, setSyncPanelOpen] = useState(() => {
    const cfg = readGitHubSyncConfig();
    return !(cfg.enabled && isValidGitHubToken(cfg.token));
  });

  const updateSyncCfg = (
    patch: Partial<GitHubSyncConfig>,
    opts?: { explicitToggle?: boolean }
  ) => {
    setSyncCfg((prev) => {
      const next: GitHubSyncConfig = {
        ...prev,
        ...patch,
        source: "manual",
      };
      writeGitHubSyncConfig(next, opts);
      const curTriple = useEditorStore.getState().tripleSync;
      if (
        curTriple.github.state === "idle" ||
        curTriple.github.state === "skipped" ||
        curTriple.github.message.startsWith("Ready")
      ) {
        setTripleSync({
          ...curTriple,
          github: getReadyGitHubStatus(next),
        });
      }
      return next;
    });
  };

  const handleResetToEnv = () => {
    const resetCfg = resetGitHubSyncConfigToEnv();
    setSyncCfg(resetCfg);
    const curTriple = useEditorStore.getState().tripleSync;
    setTripleSync({
      ...curTriple,
      github: getReadyGitHubStatus(resetCfg),
    });
  };

  const handleManualSyncNow = async () => {
    if (manualSyncBusy || busy) return;
    setManualSyncBusy(true);
    setError(null);
    const latestDoc = useEditorStore.getState().doc;
    const activeGhCfg = readGitHubSyncConfig();
    try {
      setTripleSync({
        supabase: { state: "syncing", message: "Saving draft..." },
        localFile: { state: "syncing", message: "Syncing local files..." },
        github: {
          state: activeGhCfg.enabled ? "syncing" : "skipped",
          message: activeGhCfg.enabled ? "Pushing to GitHub..." : "Paused",
        },
      });
      let supabaseStatus: SyncTargetStatus;
      try {
        const savedOk = await saveDraft({ skipDevSync: true });
        supabaseStatus = savedOk
          ? { state: "ok", message: "Draft synced" }
          : {
              state: "error",
              message:
                useEditorStore.getState()?.saveError ||
                useEditorStore.getState()?.tripleSync?.supabase?.message ||
                "Supabase draft sync failed (non-blocking)",
            };
      } catch (supErr) {
        supabaseStatus = {
          state: "error",
          message: extractPublishError(supErr, "Supabase sync failed"),
        };
      }

      const latestState = useEditorStore.getState();
      const res = await syncEditorStateToDevCode(
        currentSlug,
        latestDoc,
        undefined,
        latestState.htmlMode
          ? {
              htmlContent: latestState.htmlContent,
              baseHtml: latestState.baseHtmlContent,
            }
          : undefined
      );
      setTripleSync({
        supabase: supabaseStatus,
        localFile: res.localFile,
        github: res.github,
      });
      if (activeGhCfg.enabled && res.github.state === "error") {
        setError(`GitHub Sync: ${res.github.message}`);
      }
    } catch (err) {
      setError(extractPublishError(err, "Sync failed"));
    } finally {
      setManualSyncBusy(false);
    }
  };

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setAssetsError(null);
    const nextEnv = getEnvGitHubStatus();
    const nextCfg = readGitHubSyncConfig();
    setEnvGh(nextEnv);
    setSyncCfg(nextCfg);
    setSyncPanelOpen(!(nextCfg.enabled && isValidGitHubToken(nextCfg.token)));
    adminListAssets()
      .then((list) => {
        setAssets(list);
        setAssetsError(null);
      })
      .catch((err) => {
        setAssets(null);
        setAssetsError(
          err instanceof Error
            ? `Could not verify uploaded assets: ${err.message}`
            : "Could not verify uploaded assets."
        );
      });
  }, [visible]);

  const analysis = useMemo(() => {
    if (htmlMode) {
      const blocking: string[] =
        !htmlContent || !htmlContent.trim()
          ? ["HTML page content is empty."]
          : [];
      const warnings: string[] = [];
      if (assetsError) {
        warnings.push(assetsError);
      }
      const byteKb = Math.max(1, Math.round(htmlContent.length / 1024));
      return {
        blocking,
        warnings,
        diffSummary: `Standalone HTML page (${byteKb} KB)`,
      };
    }

    const valid = validateSiteDocument(doc);
    const blocking: string[] = valid.ok ? [] : [...valid.errors];
    const warnings: string[] = [];

    if (assetsError) {
      warnings.push(assetsError);
    }

    const refs = collectReferencedImages(doc);
    if (assets !== null) {
      const pathSet = new Set(assets.map((a) => a.storage_path));
      const idSet = new Set(assets.map((a) => a.id));
      refs.forEach((r) => {
        if (!r.needsAssetLookup) return;
        if (r.path?.startsWith("/uploads/") || r.assetId?.startsWith("local_")) {
          return;
        }
        const hasPath = r.path ? pathSet.has(r.path) : true;
        const hasId = r.assetId ? idSet.has(r.assetId) : true;
        if (!hasPath || !hasId) {
          warnings.push(
            `Remote asset (${r.path || r.assetId}) not found in Supabase storage — verify before going live.`
          );
        }
      });
    }

    let missingAltCount = 0;
    let outsideCount = 0;
    let totalElements = 0;
    let artboardSectionCount = 0;
    let builtinSectionCount = 0;

    for (const sec of doc?.sections ?? []) {
      if (!sec) continue;
      if (sec.kind === "builtin") {
        builtinSectionCount += 1;
        if (!sec.visible) {
          warnings.push(`Built-in section "${sec.name}" is hidden.`);
        }
      }
      if (sec.kind === "artboard" && sec.artboards) {
        const abs = [sec.artboards.mobile, sec.artboards.desktop].filter(Boolean);
        // Count unique elements per artboard section (prefer desktop/mobile max if mirrored, or sum all layers)
        artboardSectionCount += 1;
        for (const ab of abs) {
          if (!ab) continue;
          const els = Array.isArray(ab.elements) ? ab.elements : [];
          totalElements += els.length;
          for (const el of els) {
            if (!el) continue;
            const pObj = el.props && typeof el.props === "object" ? el.props : {};
            if (
              el.kind === "image" &&
              !pObj.decorative &&
              !String(pObj.alt ?? "").trim()
            ) {
              missingAltCount += 1;
            }
            if (
              el.x + el.w < 0 ||
              el.y + el.h < 0 ||
              el.x > ab.width ||
              el.y > ab.height
            ) {
              outsideCount += 1;
            }
          }
        }
      }
    }

    const chromeItemsCount =
      (doc?.chrome?.navbar?.items?.length ?? 0) +
      (doc?.chrome?.footer?.items?.length ?? 0);

    if (missingAltCount > 0) {
      warnings.push(`${missingAltCount} image(s) have no alt text or decorative flag.`);
    }
    if (outsideCount > 0) {
      warnings.push(`${outsideCount} element(s) lie completely outside their artboard.`);
    }

    const totalSections = doc?.sections?.length ?? 0;
    const prevCount = publishedDoc?.sections?.length ?? 0;
    const sectionDetail =
      builtinSectionCount > 0 && artboardSectionCount > 0
        ? `${totalSections} sections (${artboardSectionCount} canvas, ${builtinSectionCount} built-in; was ${prevCount})`
        : `${totalSections} sections (was ${prevCount})`;
    const elementDetail =
      totalElements > 0
        ? `${totalElements} elements`
        : chromeItemsCount > 0
        ? `${chromeItemsCount} chrome items`
        : `${builtinSectionCount} built-in sections`;
    const diffSummary = `${sectionDetail}, ${elementDetail}, ${refs.length} images`;

    return { blocking, warnings, diffSummary };
  }, [htmlMode, htmlContent, doc, assets, assetsError, publishedDoc]);

  if (!visible) return null;

  const handlePublish = async () => {
    if (analysis.blocking.length > 0 || busy) return;
    setBusy(true);
    setError(null);
    const latestState = useEditorStore.getState();
    const latestDoc = latestState.doc;
    const isHtmlMode = latestState.htmlMode;
    const activeGhCfg = readGitHubSyncConfig();

    try {
      setTripleSync({
        supabase: isHtmlMode
          ? { state: "skipped", message: "Standalone HTML page" }
          : { state: "syncing", message: "Publishing..." },
        localFile: { state: "syncing", message: "Writing local files..." },
        github: {
          state: activeGhCfg.enabled ? "syncing" : "skipped",
          message: activeGhCfg.enabled ? "Pushing to GitHub..." : "Paused",
        },
      });

      if (isHtmlMode) {
        const devRes = await syncEditorStateToDevCode(
          currentSlug,
          latestDoc,
          undefined,
          {
            htmlContent: latestState.htmlContent,
            baseHtml: latestState.baseHtmlContent,
          }
        );
        const supabaseStatus: SyncTargetStatus = {
          state: "skipped",
          message: "Standalone HTML page",
        };
        setTripleSync({
          supabase: supabaseStatus,
          localFile: devRes.localFile,
          github: devRes.github,
        });
        if (devRes.github.state === "ok" || devRes.localFile.state === "ok") {
          useEditorStore.setState({
            savedHtmlContent: latestState.htmlContent,
            dirty: false,
            saveStatus: "saved",
            githubSyncState: {
              ...latestState.githubSyncState,
              phase: devRes.github.state === "error" ? "error" : "synced",
              message:
                devRes.github.state === "ok"
                  ? "Synced with GitHub ✓"
                  : devRes.github.message,
              updatedAt: devRes.github.updatedAt,
            },
          });
        }
        if (activeGhCfg.enabled && devRes.github.state === "error") {
          setError(`GitHub: ${devRes.github.message}`);
        } else {
          onPublished(`html_${Date.now()}`);
          onClose();
        }
        return;
      }

      // 1. Supabase save + publish (isolated so credentials/RLS failure never blocks GitHub or Local sync)
      let supabaseStatus: SyncTargetStatus;
      let publishedId: string | null = null;
      let supabaseErrMsg: string | null = null;

      try {
        let activePageId =
          pageId && !pageId.startsWith("virtual_") ? pageId : null;
        if (!activePageId) {
          const resolvedPage = await adminGetSitePage(currentSlug);
          if (!resolvedPage?.id) {
            throw new Error(
              "Supabase did not return a valid page ID for this slug."
            );
          }
          activePageId = resolvedPage.id;
          useEditorStore.setState({
            pageId: resolvedPage.id,
            publishedVersionId: resolvedPage.published_version_id ?? null,
          });
        }
        if (!useEditorStore.getState().draftVersionId) {
          const resolvedDraft = await adminGetDraft(activePageId);
          if (!resolvedDraft?.id) {
            throw new Error(
              "Supabase did not return a valid draft version for this page."
            );
          }
          useEditorStore.setState({ draftVersionId: resolvedDraft.id });
        }

        const savedOk = await saveDraft({ skipDevSync: true });
        if (!savedOk) {
          const st = useEditorStore.getState();
          supabaseErrMsg =
            st?.saveError ||
            st?.tripleSync?.supabase?.message ||
            "Draft could not be saved to Supabase (check credentials/RLS).";
          supabaseStatus = { state: "error", message: supabaseErrMsg };
        } else {
          const pub = await adminPublish(
            activePageId,
            note.trim() || undefined
          );
          if (!pub?.id) {
            throw new Error(
              "Supabase publish did not return a valid published version record."
            );
          }
          publishedId = pub.id;
          supabaseStatus = { state: "ok", message: "Published live" };
        }
      } catch (supErr) {
        supabaseErrMsg = extractPublishError(
          supErr,
          "Supabase publish failed (check credentials/RLS)"
        );
        supabaseStatus = { state: "error", message: supabaseErrMsg };
      }

      // 2. Local File + GitHub Direct API Sync ALWAYS execute regardless of Supabase result
      const devRes = await syncEditorStateToDevCode(currentSlug, latestDoc);
      setTripleSync({
        supabase: supabaseStatus,
        localFile: devRes.localFile,
        github: devRes.github,
      });

      if (publishedId) {
        await queryClient.invalidateQueries({
          queryKey: getSiteDocQueryKey(currentSlug, false),
        });
        await queryClient.invalidateQueries({
          queryKey: getSiteDocQueryKey(currentSlug, true),
        });
        onPublished(publishedId);
      }

      const errors: string[] = [];
      if (supabaseErrMsg) {
        errors.push(`Supabase: ${supabaseErrMsg}`);
      }
      if (activeGhCfg.enabled && devRes.github.state === "error") {
        errors.push(`GitHub: ${devRes.github.message}`);
      }

      if (errors.length > 0) {
        setError(errors.join(" | "));
      } else {
        onClose();
      }
    } catch (err) {
      setError(extractPublishError(err, "Failed to publish"));
    } finally {
      setBusy(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (!publishedVersionId || busy) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm("Discard all unpublished draft changes?")
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminRestoreVersion(publishedVersionId);
      await loadDraft(currentSlug);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to discard draft");
    } finally {
      setBusy(false);
    }
  };

  const handleUnpublish = async () => {
    if (!pageId || busy) return;
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "The public page returns to the original built-in version. Your draft and history are kept."
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await adminUnpublish(pageId);
      if (typeof localStorage !== "undefined") {
        try {
          localStorage.removeItem(`fest_site_doc_v1_${currentSlug}`);
        } catch {
          // Ignore storage errors
        }
      }
      await queryClient.invalidateQueries({
        queryKey: getSiteDocQueryKey(currentSlug, false),
      });
      await queryClient.invalidateQueries({
        queryKey: getSiteDocQueryKey(currentSlug, true),
      });
      onUnpublished();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to unpublish");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      style={{
        position: "fixed" as never,
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        zIndex: 220,
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <View className="w-full max-w-lg max-h-[92vh] rounded-3xl bg-[#0A0A0A] border border-[#262626] p-5 gap-3.5 shadow-2xl">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Upload size={18} color="#FFFFFF" />
            <Text className="text-base font-black text-white">
              Publish {pageTitle}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            className="min-h-[38px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl bg-[#121212] border border-[#262626]"
          >
            <X size={14} color="#FFFFFF" />
            <Text className="text-xs font-bold text-white">Close</Text>
          </Pressable>
        </View>

        <ScrollView style={{ maxHeight: "76vh" as never }}>
          <View className="gap-3.5">
            <View className="rounded-2xl bg-[#121212] border border-[#262626] p-3">
              <Text className="text-xs font-bold text-[#A1A1AA]">
                Summary:{" "}
                <Text className="text-white font-extrabold">
                  {analysis.diffSummary}
                </Text>
              </Text>
            </View>

            {/* Triple Auto-Sync Status Badge */}
            <View className="rounded-2xl border border-[#262626] bg-[#121212] p-3 gap-2.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-[11px] font-black uppercase tracking-wider text-[#A1A1AA]">
                  Triple Auto-Sync
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <Pressable
                    onPress={handleManualSyncNow}
                    disabled={manualSyncBusy || busy}
                    className="px-2.5 py-1.5 rounded-lg bg-white flex-row items-center gap-1.5"
                  >
                    {manualSyncBusy ? (
                      <SpinningLoader size={12} color="#000000" />
                    ) : (
                      <RefreshCw size={12} color="#000000" />
                    )}
                    <Text className="text-[11px] font-extrabold text-black">
                      {manualSyncBusy ? "Syncing..." : "Sync Now"}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setSyncPanelOpen((o) => !o)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#333333] bg-[#0A0A0A] flex-row items-center gap-1"
                  >
                    <SlidersHorizontal size={12} color="#FFFFFF" />
                    <Text className="text-[11px] font-bold text-white">
                      GitHub / Local
                    </Text>
                    {syncPanelOpen ? (
                      <ChevronUp size={12} color="#FFFFFF" />
                    ) : (
                      <ChevronDown size={12} color="#FFFFFF" />
                    )}
                  </Pressable>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-1.5">
                {(
                  [
                    {
                      label: "Supabase",
                      st: tripleSync?.supabase ?? {
                        state: "idle",
                        message: "Not synced yet",
                      },
                    },
                    {
                      label: "Local File",
                      st: tripleSync?.localFile ?? {
                        state: "idle",
                        message: "Not synced yet",
                      },
                    },
                    {
                      label: "GitHub",
                      st:
                        tripleSync?.github &&
                        tripleSync.github.state !== "idle" &&
                        !tripleSync.github.message.startsWith("Ready")
                          ? tripleSync.github
                          : getReadyGitHubStatus(syncCfg),
                    },
                  ] as Array<{ label: string; st: SyncTargetStatus }>
                ).map(({ label, st }) => {
                  const boxCls =
                    st.state === "ok"
                      ? "bg-[#0A0A0A] border-white"
                      : st.state === "error"
                      ? "bg-[#1A1A1A] border-white"
                      : st.state === "syncing"
                      ? "bg-[#141414] border-[#A1A1AA]"
                      : "bg-[#0A0A0A] border-[#262626]";
                  const txtCls =
                    st.state === "ok" || st.state === "error" || st.state === "syncing"
                      ? "text-white"
                      : "text-[#A1A1AA]";
                  return (
                    <View
                      key={label}
                      className={`flex-1 min-w-[100px] rounded-xl border px-2.5 py-1.5 ${boxCls}`}
                    >
                      <View className="flex-row items-center gap-1.5">
                        {st.state === "ok" ? (
                          <CheckCircle size={12} color="#FFFFFF" />
                        ) : st.state === "error" ? (
                          <AlertTriangle size={12} color="#FFFFFF" />
                        ) : st.state === "syncing" ? (
                          <SpinningLoader size={12} color="#FFFFFF" />
                        ) : (
                          <Clock size={12} color="#A1A1AA" />
                        )}
                        <Text className={`text-[11px] font-extrabold ${txtCls}`}>
                          {label}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={2}
                        className="text-[10px] text-[#A1A1AA] mt-0.5"
                      >
                        {st.message}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {(envGh.configured || (syncCfg.enabled && isValidGitHubToken(syncCfg.token))) && (
                <View className="flex-row items-center justify-between rounded-xl border border-white/25 bg-[#0A0A0A] px-3 py-2">
                  <View className="flex-row items-center gap-2 flex-1 min-w-0">
                    <CheckCircle size={13} color="#FFFFFF" />
                    <Text className="text-xs font-extrabold text-white" numberOfLines={1}>
                      {syncCfg.source === "env"
                        ? "GitHub: Connected (.env.local)"
                        : syncCfg.enabled
                        ? "GitHub: Connected (Browser Config)"
                        : "GitHub: Paused (.env.local)"}
                    </Text>
                  </View>
                  <Text className="text-[10px] font-bold text-[#A1A1AA] ml-2">
                    {syncCfg.repoFullName || envGh.repoFullName}:{syncCfg.branch || envGh.branch}
                  </Text>
                </View>
              )}

              {syncPanelOpen && (
                <View className="mt-1 pt-2.5 border-t border-[#262626] gap-2">
                  <Text className="text-[11px] text-[#A1A1AA]">
                    {isLocalhostRuntime()
                      ? "Localhost detected: saves write src/data/synced-pages/<slug>.json and public/uploads/... via npm run dev:sync (port 4199) or Metro."
                      : "Remote web detected: Local File sync runs on localhost; Direct GitHub Contents API works anywhere."}
                  </Text>

                  <View className="gap-2">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-xs font-bold text-white">
                        Enable GitHub Direct API Sync
                      </Text>
                      <View className="flex-row items-center gap-1.5">
                        {envGh.configured && syncCfg.source === "manual" && (
                          <Pressable
                            onPress={handleResetToEnv}
                            className="px-2.5 py-1 rounded-full border border-[#333333] bg-[#0A0A0A]"
                          >
                            <Text className="text-[10px] font-bold text-[#A1A1AA]">
                              Reset to .env.local
                            </Text>
                          </Pressable>
                        )}
                        <Pressable
                          onPress={() =>
                            updateSyncCfg(
                              { enabled: !syncCfg.enabled },
                              { explicitToggle: true }
                            )
                          }
                          className={`px-3 py-1 rounded-full border ${
                            syncCfg.enabled
                              ? "bg-white border-white"
                              : "bg-[#0A0A0A] border-[#333333]"
                          }`}
                        >
                          <Text
                            className={`text-[11px] font-extrabold ${
                              syncCfg.enabled ? "text-black" : "text-[#A1A1AA]"
                            }`}
                          >
                            {syncCfg.enabled ? "ON" : "OFF"}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                    <View className="flex-row gap-2">
                      <TextInput
                        value={syncCfg.repoFullName}
                        onChangeText={(v) => updateSyncCfg({ repoFullName: v })}
                        placeholder="owner/repo"
                        placeholderTextColor="#71717A"
                        autoCapitalize="none"
                        className="flex-1 min-h-[38px] rounded-xl border border-[#333333] bg-[#0A0A0A] px-2.5 text-xs text-white"
                      />
                      <TextInput
                        value={syncCfg.branch}
                        onChangeText={(v) => updateSyncCfg({ branch: v })}
                        placeholder="Branch (main)"
                        placeholderTextColor="#71717A"
                        autoCapitalize="none"
                        className="w-28 min-h-[38px] rounded-xl border border-[#333333] bg-[#0A0A0A] px-2.5 text-xs text-white"
                      />
                    </View>
                    <TextInput
                      value={syncCfg.token}
                      onChangeText={(v) => updateSyncCfg({ token: v })}
                      placeholder={
                        envGh.configured
                          ? "GitHub Token loaded from .env.local (clear to reset)"
                          : "GitHub Personal Access Token (or set VITE_GITHUB_TOKEN in .env.local)"
                      }
                      placeholderTextColor="#71717A"
                      secureTextEntry
                      autoCapitalize="none"
                      className="min-h-[38px] rounded-xl border border-[#333333] bg-[#0A0A0A] px-2.5 text-xs text-white"
                    />
                  </View>
                  {isLocalhostRuntime() && (
                    <View className="flex-row items-center justify-between">
                      <Text className="text-xs font-semibold text-[#A1A1AA]">
                        Auto Git Push via Local Sync Server
                      </Text>
                      <Pressable
                        onPress={() =>
                          updateSyncCfg({
                            autoGitPushLocal: !syncCfg.autoGitPushLocal,
                          })
                        }
                        className={`px-3 py-1 rounded-full border ${
                          syncCfg.autoGitPushLocal
                            ? "bg-white border-white"
                            : "bg-[#0A0A0A] border-[#333333]"
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-extrabold ${
                            syncCfg.autoGitPushLocal ? "text-black" : "text-[#A1A1AA]"
                          }`}
                        >
                          {syncCfg.autoGitPushLocal ? "ON" : "OFF"}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </View>

            {(analysis.blocking.length > 0 || analysis.warnings.length > 0) && (
              <ScrollView style={{ maxHeight: 110 }}>
                <View className="gap-2">
                  {analysis.blocking.map((msg, i) => (
                    <View
                      key={`blk-${i}`}
                      className="rounded-xl border border-white bg-[#1A1A1A] p-2.5 flex-row items-center gap-2"
                    >
                      <AlertTriangle size={14} color="#FFFFFF" />
                      <Text className="flex-1 text-xs font-bold text-white">
                        {msg}
                      </Text>
                    </View>
                  ))}
                  {analysis.warnings.map((msg, i) => (
                    <View
                      key={`wrn-${i}`}
                      className="rounded-xl border border-[#333333] bg-[#121212] p-2.5"
                    >
                      <Text className="text-xs font-semibold text-[#A1A1AA]">
                        {msg}
                      </Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}

            <TextInput
              value={note}
              maxLength={200}
              onChangeText={setNote}
              placeholder="Optional version note (max 200 chars)..."
              placeholderTextColor="#71717A"
              className="min-h-[44px] rounded-xl border border-[#333333] bg-[#121212] px-3 text-xs text-white"
            />

            {error && (
              <View className="rounded-xl border border-white bg-[#1A1A1A] p-2.5 flex-row items-start gap-2">
                <AlertTriangle size={14} color="#FFFFFF" />
                <Text className="flex-1 text-xs font-bold text-white">
                  {error}
                </Text>
              </View>
            )}

            <Pressable
              onPress={handlePublish}
              disabled={busy || analysis.blocking.length > 0}
              className={`min-h-[46px] flex-row items-center justify-center gap-2 rounded-xl px-4 ${
                busy || analysis.blocking.length > 0
                  ? "bg-[#262626] border border-[#333333]"
                  : "bg-white"
              }`}
            >
              {busy ? (
                <SpinningLoader
                  size={15}
                  color={analysis.blocking.length > 0 ? "#A1A1AA" : "#000000"}
                />
              ) : (
                <Upload
                  size={15}
                  color={analysis.blocking.length > 0 ? "#A1A1AA" : "#000000"}
                />
              )}
              <Text
                className={`text-xs font-extrabold ${
                  busy || analysis.blocking.length > 0
                    ? "text-[#A1A1AA]"
                    : "text-black"
                }`}
              >
                {busy ? "Publishing..." : "Publish Now"}
              </Text>
            </Pressable>

            <View className="flex-row gap-2 pt-2 border-t border-[#262626]">
              <Pressable
                onPress={handleDiscardDraft}
                disabled={!publishedVersionId || busy}
                className="flex-1 min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#262626] bg-[#121212] px-2"
              >
                <RotateCcw
                  size={13}
                  color={publishedVersionId ? "#FFFFFF" : "#52525B"}
                />
                <Text
                  className={`text-[11px] font-bold ${
                    publishedVersionId ? "text-white" : "text-[#52525B]"
                  }`}
                >
                  Discard Draft
                </Text>
              </Pressable>
              <Pressable
                onPress={handleUnpublish}
                disabled={!publishedVersionId || busy}
                className="flex-1 min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#333333] bg-[#121212] px-2"
              >
                <Trash2
                  size={13}
                  color={publishedVersionId ? "#FFFFFF" : "#52525B"}
                />
                <Text
                  className={`text-[11px] font-extrabold ${
                    publishedVersionId ? "text-white" : "text-[#52525B]"
                  }`}
                >
                  Unpublish
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
