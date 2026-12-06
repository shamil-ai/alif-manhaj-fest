import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  adminListAssets,
  adminPublish,
  adminRestoreVersion,
  adminUnpublish,
} from "@/lib/api/siteEditorApi";
import type { SiteAssetRow, SiteDocument } from "@/lib/siteEditor/types";
import { syncEditorStateToDevCode } from "@/lib/siteEditor/siteContentSync";
import { getSiteDocQueryKey } from "@/lib/siteEditor/useSiteDocument";
import { validateSiteDocument } from "@/lib/siteEditor/validate";
import { isLocalDevHost, useAuthStore } from "@/stores/useAuthStore";

function collectReferencedImages(doc: SiteDocument): Array<{
  path?: string;
  assetId?: string;
  alt?: string;
  decorative?: boolean;
}> {
  const out: Array<{
    path?: string;
    assetId?: string;
    alt?: string;
    decorative?: boolean;
  }> = [];

  if (doc.pageBackground?.path || doc.pageBackground?.assetId) {
    out.push({
      path: doc.pageBackground.path,
      assetId: doc.pageBackground.assetId,
      decorative: true,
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
    });
  }

  for (const sec of doc.sections) {
    if (sec.kind !== "artboard" || !sec.artboards) continue;
    for (const ab of [sec.artboards.mobile, sec.artboards.desktop]) {
      if (!ab) continue;
      if (ab.background?.path || ab.background?.assetId) {
        out.push({
          path: ab.background.path,
          assetId: ab.background.assetId,
          decorative: true,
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
        });
      }
      for (const el of ab.elements) {
        if (el.kind === "image" && (el.props.path || el.props.assetId)) {
          out.push({
            path: typeof el.props.path === "string" ? el.props.path : undefined,
            assetId:
              typeof el.props.assetId === "string"
                ? el.props.assetId
                : undefined,
            alt: typeof el.props.alt === "string" ? el.props.alt : "",
            decorative: Boolean(el.props.decorative),
          });
        }
        if (
          el.fx?.texture?.source?.path ||
          el.fx?.texture?.source?.assetId
        ) {
          out.push({
            path: el.fx.texture.source.path,
            assetId: el.fx.texture.source.assetId,
            decorative: true,
          });
        }
        if (el.fx?.original?.path || el.fx?.original?.assetId) {
          out.push({
            path: el.fx.original.path,
            assetId: el.fx.original.assetId,
            decorative: true,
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
  const doc = useEditorStore((s) => s.doc);
  const saveDraft = useEditorStore((s) => s.saveDraft);
  const loadDraft = useEditorStore((s) => s.loadDraft);
  const pageTitle =
    pagesList.find((p) => p.slug === currentSlug)?.title || currentSlug;

  const [note, setNote] = useState("");
  const [assets, setAssets] = useState<SiteAssetRow[] | null>(null);
  const [assetsError, setAssetsError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setError(null);
    setAssetsError(null);
    const st = useAuthStore.getState();
    if (isLocalDevHost() && st.isDevBypass && !st.session) {
      setAssets(null);
      setAssetsError("Local Dev Mode: remote Supabase asset verification skipped.");
      return;
    }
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
        const hasPath = r.path ? pathSet.has(r.path) : true;
        const hasId = r.assetId ? idSet.has(r.assetId) : true;
        if (!hasPath || !hasId) {
          blocking.push(
            `Missing image asset (${r.path || r.assetId}) — upload or replace before publishing.`
          );
        }
      });
    }

    let missingAltCount = 0;
    let outsideCount = 0;
    let totalElements = 0;

    for (const sec of doc.sections) {
      if (sec.kind === "builtin" && !sec.visible) {
        warnings.push(`Built-in section "${sec.name}" is hidden.`);
      }
      if (sec.kind === "artboard" && sec.artboards) {
        for (const ab of [sec.artboards.mobile, sec.artboards.desktop]) {
          if (!ab) continue;
          totalElements += ab.elements.length;
          for (const el of ab.elements) {
            if (
              el.kind === "image" &&
              !el.props.decorative &&
              !String(el.props.alt ?? "").trim()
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

    if (missingAltCount > 0) {
      warnings.push(`${missingAltCount} image(s) have no alt text or decorative flag.`);
    }
    if (outsideCount > 0) {
      warnings.push(`${outsideCount} element(s) lie completely outside their artboard.`);
    }

    const prevCount = publishedDoc?.sections.length ?? 0;
    const diffSummary = `${doc.sections.length} sections (was ${prevCount}), ${totalElements} elements, ${refs.length} images`;

    return { blocking, warnings, diffSummary };
  }, [doc, assets, assetsError, publishedDoc]);

  if (!visible) return null;

  const handlePublish = async () => {
    if (!pageId || analysis.blocking.length > 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const savedOk = await saveDraft();
      if (!savedOk) {
        throw new Error(
          useEditorStore.getState().saveError ||
            "Draft could not be saved before publishing."
        );
      }
      const pub = await adminPublish(pageId, note.trim() || undefined);
      await syncEditorStateToDevCode(currentSlug, doc);
      await queryClient.invalidateQueries({
        queryKey: getSiteDocQueryKey(currentSlug, false),
      });
      await queryClient.invalidateQueries({
        queryKey: getSiteDocQueryKey(currentSlug, true),
      });
      onPublished(pub.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish");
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
        backgroundColor: "rgba(15, 23, 42, 0.5)",
        zIndex: 220,
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <View className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-5 gap-4 shadow-2xl">
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-black text-[#0F172A]">
            Publish {pageTitle}
          </Text>
          <Pressable
            onPress={onClose}
            className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-slate-100"
          >
            <Text className="text-xs font-bold text-slate-700">Close</Text>
          </Pressable>
        </View>

        <View className="rounded-2xl bg-slate-50 border border-slate-200 p-3">
          <Text className="text-xs font-bold text-slate-700">
            Summary: {analysis.diffSummary}
          </Text>
        </View>

        <ScrollView style={{ maxHeight: 160 }}>
          <View className="gap-2">
            {analysis.blocking.map((msg, i) => (
              <View
                key={`blk-${i}`}
                className="rounded-xl border border-rose-200 bg-rose-50 p-2.5"
              >
                <Text className="text-xs font-bold text-rose-700">{msg}</Text>
              </View>
            ))}
            {analysis.warnings.map((msg, i) => (
              <View
                key={`wrn-${i}`}
                className="rounded-xl border border-amber-200 bg-amber-50 p-2.5"
              >
                <Text className="text-xs font-bold text-amber-800">{msg}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <TextInput
          value={note}
          maxLength={200}
          onChangeText={setNote}
          placeholder="Optional version note (max 200 chars)..."
          className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0F172A]"
        />

        {error && (
          <View className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
            <Text className="text-xs font-bold text-rose-700">{error}</Text>
          </View>
        )}

        <Pressable
          onPress={handlePublish}
          disabled={busy || analysis.blocking.length > 0}
          className={`min-h-[46px] items-center justify-center rounded-xl px-4 ${
            busy || analysis.blocking.length > 0
              ? "bg-slate-300"
              : "bg-[#0038FF]"
          }`}
        >
          <Text className="text-xs font-extrabold text-white">
            {busy ? "Publishing..." : "Publish Now"}
          </Text>
        </Pressable>

        <View className="flex-row gap-2 pt-2 border-t border-slate-200">
          <Pressable
            onPress={handleDiscardDraft}
            disabled={!publishedVersionId || busy}
            className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-2"
          >
            <Text
              className={`text-[11px] font-bold ${
                publishedVersionId ? "text-slate-700" : "text-slate-400"
              }`}
            >
              Discard Draft
            </Text>
          </Pressable>
          <Pressable
            onPress={handleUnpublish}
            disabled={!publishedVersionId || busy}
            className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-2"
          >
            <Text
              className={`text-[11px] font-extrabold ${
                publishedVersionId ? "text-rose-700" : "text-rose-300"
              }`}
            >
              Unpublish
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
