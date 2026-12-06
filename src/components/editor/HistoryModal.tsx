import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { SectionRenderer } from "@/components/site/SectionRenderer";
import {
  adminListVersions,
  adminRestoreVersion,
} from "@/lib/api/siteEditorApi";
import type { SitePageVersionRow } from "@/lib/siteEditor/types";
import { getSiteDocQueryKey } from "@/lib/siteEditor/useSiteDocument";

export function HistoryModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const pageId = useEditorStore((s) => s.pageId);
  const publishedVersionId = useEditorStore((s) => s.publishedVersionId);
  const loadDraft = useEditorStore((s) => s.loadDraft);

  const [tab, setTab] = useState<"versions" | "snapshots">("versions");
  const autoSnapshots = useEditorStore((s) => s.autoSnapshots);
  const captureSnapshot = useEditorStore((s) => s.captureSnapshot);
  const restoreSnapshot = useEditorStore((s) => s.restoreSnapshot);
  const [versions, setVersions] = useState<SitePageVersionRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [previewVer, setPreviewVer] = useState<SitePageVersionRow | null>(null);
  const [previewBp, setPreviewBp] = useState<"mobile" | "desktop">("mobile");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || !pageId) return;
    setLoading(true);
    setError(null);
    adminListVersions(pageId)
      .then(setVersions)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load history")
      )
      .finally(() => setLoading(false));
  }, [visible, pageId]);

  if (!visible) return null;

  const handleRestore = async (ver: SitePageVersionRow) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Restore version v${ver.version_no} into the current draft?`)
    ) {
      return;
    }
    try {
      await adminRestoreVersion(ver.id);
      await loadDraft(currentSlug);
      await queryClient.invalidateQueries({
        queryKey: getSiteDocQueryKey(currentSlug, true),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore version");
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
      <View className="w-full max-w-2xl max-h-[85vh] rounded-3xl bg-white border border-slate-200 p-5 gap-3 shadow-2xl">
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-black text-[#0F172A]">
            {previewVer
              ? `Previewing Version v${previewVer.version_no}`
              : "Version History"}
          </Text>
          <View className="flex-row gap-2">
            {previewVer && (
              <Pressable
                onPress={() =>
                  setPreviewBp((b) => (b === "mobile" ? "desktop" : "mobile"))
                }
                className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-[#0038FF]/10"
              >
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {previewBp === "mobile" ? "Mobile 390" : "Desktop 1280"}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                if (previewVer) setPreviewVer(null);
                else onClose();
              }}
              className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-slate-100"
            >
              <Text className="text-xs font-bold text-slate-700">
                {previewVer ? "Back" : "Close"}
              </Text>
            </Pressable>
          </View>
        </View>

        {!previewVer && (
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row gap-1.5 rounded-xl bg-slate-100 p-1">
              <Pressable
                onPress={() => setTab("versions")}
                className={`px-3 py-1.5 rounded-lg ${
                  tab === "versions" ? "bg-[#0038FF]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    tab === "versions" ? "text-white" : "text-slate-600"
                  }`}
                >
                  Published Versions ({versions.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab("snapshots")}
                className={`px-3 py-1.5 rounded-lg ${
                  tab === "snapshots" ? "bg-[#0038FF]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    tab === "snapshots" ? "text-white" : "text-slate-600"
                  }`}
                >
                  Auto-Snapshots ({autoSnapshots.length})
                </Text>
              </Pressable>
            </View>
            <Pressable
              onPress={() => {
                captureSnapshot("Manual Checkpoint");
                setTab("snapshots");
              }}
              className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200"
            >
              <Text className="text-[11px] font-extrabold text-[#059669]">
                + Save Snapshot
              </Text>
            </Pressable>
          </View>
        )}

        {error && (
          <View className="rounded-xl border border-rose-200 bg-rose-50 p-2.5">
            <Text className="text-xs font-bold text-rose-700">{error}</Text>
          </View>
        )}

        {previewVer ? (
          <ScrollView className="flex-1 border border-slate-200 rounded-2xl bg-slate-50 p-2">
            <View
              style={{
                width: "100%",
                maxWidth: previewBp === "mobile" ? 390 : undefined,
                alignSelf: "center",
              }}
            >
              {previewVer.document.sections.map((sec) => (
                <SectionRenderer key={sec.id} section={sec} />
              ))}
            </View>
          </ScrollView>
        ) : tab === "snapshots" ? (
          <ScrollView className="flex-1">
            <View className="gap-2">
              {autoSnapshots.length === 0 ? (
                <Text className="p-4 text-xs text-slate-500">
                  Auto-snapshots are saved automatically when drafts save. Tap "+ Save Snapshot" anytime.
                </Text>
              ) : (
                autoSnapshots.map((snap) => (
                  <View
                    key={snap.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex-row items-center justify-between gap-2"
                  >
                    <View className="flex-1 min-w-0">
                      <Text className="text-xs font-black text-[#0F172A]">
                        {snap.label}
                      </Text>
                      <Text className="text-[11px] text-slate-500">
                        {new Date(snap.timestamp).toLocaleString()}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (restoreSnapshot(snap.id)) onClose();
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[#0038FF] items-center justify-center"
                    >
                      <Text className="text-xs font-extrabold text-white">
                        Restore Version
                      </Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        ) : (
          <ScrollView className="flex-1">
            {loading ? (
              <Text className="p-4 text-xs text-slate-500">
                Loading version history...
              </Text>
            ) : (
              <View className="gap-2">
                {versions.map((v) => {
                  const isLive =
                    v.id === publishedVersionId || v.status === "published";
                  return (
                    <View
                      key={v.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xs font-black text-[#0F172A]">
                            {v.status === "draft"
                              ? "Current Draft"
                              : `v${v.version_no}`}
                          </Text>
                          {isLive && (
                            <View className="rounded-full bg-[#00A878]/15 px-2 py-0.5">
                              <Text className="text-[10px] font-extrabold text-[#00A878]">
                                LIVE
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text className="text-[11px] text-slate-500">
                          {new Date(v.created_at).toLocaleString()}
                        </Text>
                        {v.note ? (
                          <Text className="text-xs text-slate-700 mt-0.5">
                            {v.note}
                          </Text>
                        ) : null}
                      </View>

                      {v.status !== "draft" && (
                        <View className="flex-row gap-1.5">
                          <Pressable
                            onPress={() => setPreviewVer(v)}
                            className="min-h-[44px] px-3 items-center justify-center rounded-xl border border-slate-200 bg-white"
                          >
                            <Text className="text-xs font-bold text-slate-700">
                              Preview
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleRestore(v)}
                            className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-[#0038FF]"
                          >
                            <Text className="text-xs font-extrabold text-white">
                              Restore
                            </Text>
                          </Pressable>
                        </View>
                      )}
                    </View>
                  );
                })}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </View>
  );
}
