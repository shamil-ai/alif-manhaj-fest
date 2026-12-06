import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowRight,
  Medal,
  RefreshCw,
  Search,
  X,
} from "@/components/ui/Icons";
import { AnimatedCategoryPills } from "@/components/results/AnimatedCategoryPills";
import { LatestResultsTicker } from "@/components/results/LatestResultsTicker";
import { ResultSplitCard } from "@/components/results/ResultSplitCard";
import {
  GroupedResultCard,
  ResultPosterModal,
} from "@/components/home/ResultPosterModal";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";
import type { PosterTemplateId } from "@/lib/resultCardExporter";

/**
 * Live Results Portal with ticker, searchable winner cards & 6-style Poster Studio.
 */
export const ResultsSection = React.memo(function ResultsSection() {
  const router = useRouter();
  const {
    results,
    categories,
    items,
    showResults,
    onRefreshAll,
    isRefreshing,
  } = useHomeData();

  const [resCategory, setResCategory] = useState("all");
  const [resQuery, setResQuery] = useState("");
  const [selectedTemplate, setSelectedTemplate] =
    useState<PosterTemplateId>("template-1");
  const [previewCard, setPreviewCard] = useState<GroupedResultCard | null>(
    null
  );
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [exportingPoster, setExportingPoster] = useState(false);

  const itemCodeMap = useMemo(() => {
    const m = new Map<string, string>();
    items.forEach((i) => m.set(i.id, i.code));
    return m;
  }, [items]);

  const groupedResults = useMemo(() => {
    const q = resQuery.trim().toLowerCase();
    const map = new Map<string, GroupedResultCard>();

    results.forEach((row) => {
      if (resCategory !== "all" && row.category_id !== resCategory) return;
      const existing = map.get(row.result_id);
      if (existing) {
        existing.winners.push(row);
      } else {
        map.set(row.result_id, {
          result_id: row.result_id,
          item_id: row.item_id,
          item_name: row.item_name,
          item_code: itemCodeMap.get(row.item_id) || "",
          category_id: row.category_id,
          category_name: row.category_name,
          published_at: row.published_at,
          winners: [row],
        });
      }
    });

    const list = Array.from(map.values()).map((c) => ({
      ...c,
      winners: [...c.winners].sort(
        (a, b) => (a.position ?? 99) - (b.position ?? 99)
      ),
    }));

    if (!q) return list.slice(0, 6);
    return list
      .filter((card) => {
        const hay = `${card.item_name} ${card.item_code} ${card.category_name} ${card.winners
          .map(
            (w) =>
              `${w.candidate_name} ${w.chest_number ?? ""} ${w.team_name} ${w.team_code}`
          )
          .join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 6);
  }, [results, resCategory, resQuery, itemCodeMap]);

  const renderPosterPreview = async (
    card: GroupedResultCard,
    tplId: PosterTemplateId
  ) => {
    setSelectedTemplate(tplId);
    setPreviewCard(card);
    setPreviewLoading(true);
    try {
      const { renderResultPosterDataUrl } = await import(
        "@/lib/resultCardExporter"
      );
      const dataUrl = await renderResultPosterDataUrl({
        templateId: tplId,
        itemName: card.item_name,
        itemCode: card.item_code,
        categoryName: card.category_name || "Festival",
        winners: card.winners,
        scale: 0.85,
      });
      setPreviewUri(dataUrl);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownloadPoster = async (
    card: GroupedResultCard,
    tplId: PosterTemplateId
  ) => {
    if (exportingPoster) return;
    setExportingPoster(true);
    try {
      const { downloadResultCardAsPng } = await import(
        "@/lib/resultCardExporter"
      );
      await downloadResultCardAsPng({
        templateId: tplId,
        itemName: card.item_name,
        itemCode: card.item_code,
        categoryName: card.category_name || "Festival",
        winners: card.winners,
      });
    } finally {
      setExportingPoster(false);
    }
  };

  if (!showResults) return null;

  return (
    <>
      <View
        nativeID="results-section"
        className="fest-glass-section reveal-on-scroll mx-auto overflow-hidden"
        style={
          Platform.OS === "web"
            ? ({
                width: "min(92%, 1160px)",
                marginBottom: 32,
                borderRadius: 30,
              } as unknown as ViewStyle)
            : {
                width: "92%",
                maxWidth: 1160,
                marginBottom: 32,
                borderRadius: 30,
              }
        }
      >
        <LatestResultsTicker results={results} />

        <View
          style={
            Platform.OS === "web"
              ? ({ padding: "clamp(20px, 3.5vw, 34px)" } as unknown as ViewStyle)
              : { padding: 20 }
          }
        >
          <View className="flex-row flex-wrap items-center justify-between gap-4">
            <View>
              <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0038FF]">
                • VERIFIED RESULTS &amp; POSTER STUDIO
              </Text>
              <Text
                className="mt-0.5 font-extrabold tracking-tight text-[#0F172A]"
                style={
                  Platform.OS === "web"
                    ? ({
                        fontSize: "clamp(1.35rem, 2.8vw, 1.9rem)",
                        fontWeight: "800",
                      } as unknown as TextStyle)
                    : { fontSize: 24, fontWeight: "800" }
                }
              >
                Live Results Portal
              </Text>
            </View>

            <Pressable
              onPress={onRefreshAll}
              className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/18 bg-white px-4 py-2 shadow-sm"
            >
              <RefreshCw
                size={13}
                color={isRefreshing ? "#E6007E" : "#0038FF"}
              />
              <Text className="text-xs font-extrabold text-[#0038FF]">
                {isRefreshing ? "Syncing..." : "Refresh"}
              </Text>
            </Pressable>
          </View>

          <View className="mt-4 gap-3">
            <View className="flex-row flex-wrap items-center justify-between gap-3">
              <View
                className="flex-row items-center gap-2.5 bg-white px-4"
                style={
                  Platform.OS === "web"
                    ? ({
                        width: "min(100%, 340px)",
                        height: 46,
                        borderRadius: 18,
                        border: "1.5px solid rgba(0, 56, 255, 0.18)",
                      } as unknown as ViewStyle)
                    : {
                        width: "100%",
                        height: 46,
                        borderRadius: 18,
                        borderWidth: 1.5,
                        borderColor: "rgba(0, 56, 255, 0.18)",
                      }
                }
              >
                <Search size={16} color="#0038FF" />
                <TextInput
                  value={resQuery}
                  onChangeText={setResQuery}
                  placeholder="Search event, winner, chest #, or team..."
                  placeholderTextColor="#94A3B8"
                  className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
                />
                {resQuery.length > 0 && (
                  <Pressable onPress={() => setResQuery("")}>
                    <X size={15} color="#64748B" />
                  </Pressable>
                )}
              </View>
            </View>

            <AnimatedCategoryPills
              categories={categories}
              selectedCategory={resCategory}
              onSelectCategory={setResCategory}
            />
          </View>

          {/* Split Result Cards Grid */}
          {groupedResults.length === 0 ? (
            <View className="mt-5 rounded-[24px] bg-white p-8 items-center border border-slate-200">
              <Text className="text-xs font-semibold text-[#64748B]">
                No published results match your selection yet.
              </Text>
            </View>
          ) : (
            <View className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4">
              {groupedResults.map((card, cardIdx) => (
                <ResultSplitCard
                  key={`${resCategory}-${card.result_id}`}
                  card={card}
                  index={cardIdx}
                  templateId={selectedTemplate}
                  onOpenPoster={(targetCard) =>
                    renderPosterPreview(targetCard, selectedTemplate)
                  }
                />
              ))}
            </View>
          )}

          <View className="mt-5 flex-row justify-end">
            <Pressable
              onPress={() => navigateWithCurtain(router, "/results", "Results")}
              className="fest-spring-press flex-row items-center gap-1.5 rounded-2xl bg-[#0038FF]/10 px-4 py-2"
            >
              <Medal size={14} color="#0038FF" />
              <Text className="text-xs font-extrabold text-[#0038FF]">
                Open Full Results &amp; 6-Style Studio
              </Text>
              <ArrowRight size={14} color="#0038FF" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Result Poster 6-Style Modal */}
      <ResultPosterModal
        previewCard={previewCard}
        selectedTemplate={selectedTemplate}
        previewLoading={previewLoading}
        previewUri={previewUri}
        exportingPoster={exportingPoster}
        onSelectTemplate={renderPosterPreview}
        onDownload={handleDownloadPoster}
        onClose={() => setPreviewCard(null)}
      />
    </>
  );
});
