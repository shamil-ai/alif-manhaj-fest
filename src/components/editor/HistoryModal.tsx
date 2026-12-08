import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Clock,
  Eye,
  Monitor,
  Plus,
  RotateCcw,
  Smartphone,
  SpinningLoader,
  X,
} from "@/components/editor/icons";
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
        backgroundColor: "rgba(0, 0, 0, 0.78)",
        zIndex: 220,
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <View className="w-full max-w-2xl max-h-[85vh] rounded-3xl bg-[#0A0A0A] border border-[#262626] p-5 gap-3 shadow-2xl">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Clock size={18} color="#FFFFFF" />
            <Text className="text-base font-black text-[#FFFFFF]">
              {previewVer
                ? `Previewing Version v${previewVer.version_no}`
                : "Version History"}
            </Text>
          </View>
          <View className="flex-row gap-2">
            {previewVer && (
              <Pressable
                onPress={() =>
                  setPreviewBp((b) => (b === "mobile" ? "desktop" : "mobile"))
                }
                className="min-h-[44px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl border border-[#333333] bg-[#121212]"
              >
                {previewBp === "mobile" ? (
                  <Smartphone size={14} color="#FFFFFF" />
                ) : (
                  <Monitor size={14} color="#FFFFFF" />
                )}
                <Text className="text-xs font-extrabold text-[#FFFFFF]">
                  {previewBp === "mobile" ? "Mobile 390" : "Desktop 1280"}
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                if (previewVer) setPreviewVer(null);
                else onClose();
              }}
              className="min-h-[44px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl border border-[#262626] bg-[#121212]"
            >
              {previewVer ? (
                <ChevronLeft size={14} color="#FFFFFF" />
              ) : (
                <X size={14} color="#FFFFFF" />
              )}
              <Text className="text-xs font-bold text-[#FFFFFF]">
                {previewVer ? "Back" : "Close"}
              </Text>
            </Pressable>
          </View>
        </View>

        {!previewVer && (
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row gap-1.5 rounded-xl bg-[#121212] border border-[#262626] p-1">
              <Pressable
                onPress={() => setTab("versions")}
                className={`px-3 py-1.5 rounded-lg ${
                  tab === "versions" ? "bg-[#FFFFFF]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    tab === "versions" ? "text-[#000000]" : "text-[#A1A1AA]"
                  }`}
                >
                  Published Versions ({versions.length})
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setTab("snapshots")}
                className={`px-3 py-1.5 rounded-lg ${
                  tab === "snapshots" ? "bg-[#FFFFFF]" : ""
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    tab === "snapshots" ? "text-[#000000]" : "text-[#A1A1AA]"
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
              className="px-3 py-2 rounded-xl bg-[#121212] border border-[#333333] flex-row items-center gap-1.5"
            >
              <Plus size={13} color="#FFFFFF" />
              <Text className="text-[11px] font-extrabold text-[#FFFFFF]">
                Save Snapshot
              </Text>
            </Pressable>
          </View>
        )}

        {error && (
          <View className="rounded-xl border border-[#333333] bg-[#121212] p-2.5">
            <Text className="text-xs font-bold text-[#FFFFFF]">{error}</Text>
          </View>
        )}

        {previewVer ? (
          <ScrollView className="flex-1 border border-[#262626] rounded-2xl bg-[#121212] p-2">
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
                <Text className="p-4 text-xs text-[#A1A1AA]">
                  Auto-snapshots are saved automatically when drafts save. Tap "+ Save Snapshot" anytime.
                </Text>
              ) : (
                autoSnapshots.map((snap) => (
                  <View
                    key={snap.id}
                    className="rounded-2xl border border-[#262626] bg-[#121212] p-3 flex-row items-center justify-between gap-2"
                  >
                    <View className="flex-1 min-w-0">
                      <Text className="text-xs font-black text-[#FFFFFF]">
                        {snap?.label ?? "Snapshot"}
                      </Text>
                      <Text className="text-[11px] text-[#A1A1AA]">
                        {new Date(snap.timestamp).toLocaleString()}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (restoreSnapshot(snap.id)) onClose();
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-[#FFFFFF] flex-row items-center gap-1.5 justify-center"
                    >
                      <RotateCcw size={13} color="#000000" />
                      <Text className="text-xs font-extrabold text-[#000000]">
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
              <View className="p-6 flex-row items-center justify-center gap-2">
                <SpinningLoader size={16} color="#FFFFFF" />
                <Text className="text-xs font-semibold text-[#A1A1AA]">
                  Loading version history...
                </Text>
              </View>
            ) : (
              <View className="gap-2">
                {versions.map((v) => {
                  const isLive =
                    v.id === publishedVersionId || v.status === "published";
                  return (
                    <View
                      key={v.id}
                      className="rounded-2xl border border-[#262626] bg-[#121212] p-3 flex-row items-center justify-between gap-2"
                    >
                      <View className="flex-1 min-w-0">
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xs font-black text-[#FFFFFF]">
                            {v.status === "draft"
                              ? "Current Draft"
                              : `v${v.version_no}`}
                          </Text>
                          {isLive && (
                            <View className="rounded-full bg-[#FFFFFF] px-2 py-0.5">
                              <Text className="text-[10px] font-extrabold text-[#000000]">
                                LIVE
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text className="text-[11px] text-[#A1A1AA]">
                          {new Date(v.created_at).toLocaleString()}
                        </Text>
                        {v.note ? (
                          <Text className="text-xs text-[#E4E4E7] mt-0.5">
                            {v.note}
                          </Text>
                        ) : null}
                      </View>

                      {v.status !== "draft" && (
                        <View className="flex-row gap-1.5">
                          <Pressable
                            onPress={() => setPreviewVer(v)}
                            className="min-h-[44px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl border border-[#333333] bg-[#0A0A0A]"
                          >
                            <Eye size={13} color="#FFFFFF" />
                            <Text className="text-xs font-bold text-[#FFFFFF]">
                              Preview
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => handleRestore(v)}
                            className="min-h-[44px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl bg-[#FFFFFF]"
                          >
                            <RotateCcw size={13} color="#000000" />
                            <Text className="text-xs font-extrabold text-[#000000]">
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
