import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RefreshCw, Search, X } from "@/components/ui/Icons";
import { getCategories, getItems, getResults } from "@/lib/api/publicApi";
import type { PosterTemplateId } from "@/lib/resultCardExporter";
import { useSupabaseRealtime } from "@/lib/realtime";
import { AnimatedCategoryPills } from "@/components/results/AnimatedCategoryPills";
import { LatestResultsTicker } from "@/components/results/LatestResultsTicker";
import { ResultSplitCard } from "@/components/results/ResultSplitCard";
import {
  GroupedResultCard,
  ResultPosterModal,
} from "@/components/home/ResultPosterModal";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";

export default function ResultsPage() {
  const queryClient = useQueryClient();

  useSupabaseRealtime(
    "public-results-rt",
    ["results", "result_entries", "items", "categories"],
    () => {
      queryClient.invalidateQueries({ queryKey: ["public-results"] });
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      queryClient.invalidateQueries({ queryKey: ["public-items"] });
    }
  );

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(20);
  const [selectedTemplate, setSelectedTemplate] =
    useState<PosterTemplateId>("template-1");
  const [exportingPoster, setExportingPoster] = useState(false);
  const [previewCard, setPreviewCard] = useState<GroupedResultCard | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });

  const { data: allItems = [] } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });

  const {
    data: allResults = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["public-results"],
    queryFn: () => getResults(),
    staleTime: 15_000,
    refetchOnMount: "always",
  });

  const itemCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    allItems.forEach((i) => map.set(i.id, i.code));
    return map;
  }, [allItems]);

  const groupedCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, GroupedResultCard>();

    allResults.forEach((row) => {
      if (selectedCategory !== "all" && row.category_id !== selectedCategory) {
        return;
      }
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

    const list = Array.from(map.values()).map((card) => ({
      ...card,
      winners: [...card.winners].sort(
        (a, b) => (a.position ?? 99) - (b.position ?? 99)
      ),
    }));

    if (!q) return list;

    return list.filter((card) => {
      const cardHay = `${card.item_name} ${card.item_code} ${card.category_name} ${card.winners
        .map(
          (w) =>
            `${w.candidate_name} ${w.chest_number ?? ""} ${w.team_name} ${w.team_code}`
        )
        .join(" ")}`.toLowerCase();
      return cardHay.includes(q);
    });
  }, [allResults, selectedCategory, searchQuery, itemCodeMap]);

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

  const handleDownloadCard = async (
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

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="results">
        <LatestResultsTicker results={allResults} />

        <View className="mx-auto w-full max-w-6xl px-3 sm:px-6 py-6 sm:py-8">
          <View
            className="fest-glass-section rounded-[26px] sm:rounded-[30px] p-3.5 sm:p-8 gap-5 sm:gap-6"
          >
            {/* Header */}
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <View>
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0038FF]">
                  • VERIFIED SCOREBOARD
                </Text>
                <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                  Results
                </Text>
              </View>

              <Pressable
                onPress={() => refetch()}
                className="fest-spring-press flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2 shadow-sm"
              >
                <RefreshCw size={13} color="#0038FF" />
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {isFetching ? "Refreshing..." : "Refresh"}
                </Text>
              </Pressable>
            </View>

            {/* Light Frosted Search Bar */}
            <View
              className="flex-row items-center gap-2.5 rounded-[18px] bg-white px-4"
              style={{
                height: 48,
                borderWidth: 1.5,
                borderColor: searchQuery.trim()
                  ? "#0038FF"
                  : "rgba(0, 56, 255, 0.18)",
              }}
            >
              <Search size={17} color="#0038FF" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by item, candidate name, chest #, or team..."
                placeholderTextColor="#94A3B8"
                className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery("")}>
                  <X size={16} color="#64748B" />
                </Pressable>
              )}
            </View>

            {/* Animated Sliding Category Filter Pills */}
            <AnimatedCategoryPills
              categories={categories}
              selectedCategory={selectedCategory}
              onSelectCategory={(catId) => {
                setSelectedCategory(catId);
                setVisibleLimit(20);
              }}
            />

            {/* Split Result Cards Grid */}
            {isLoading ? (
              <SkeletonList count={4} />
            ) : isError ? (
              <View className="rounded-[24px] border border-rose-200 bg-rose-50/90 p-8 items-center gap-3">
                <AlertTriangle size={22} color="#E11D48" />
                <Text className="text-sm font-extrabold text-rose-900">
                  Unable to load live results
                </Text>
                <Text className="text-xs text-rose-700 text-center max-w-md">
                  {error instanceof Error
                    ? error.message
                    : "A network or database sync error occurred."}
                </Text>
                <Pressable
                  onPress={() => refetch()}
                  className="fest-spring-press rounded-xl bg-[#0038FF] px-4 py-2"
                >
                  <Text className="text-xs font-extrabold text-white">
                    Try Again
                  </Text>
                </Pressable>
              </View>
            ) : groupedCards.length === 0 ? (
              <View className="rounded-[24px] border border-slate-200 bg-white p-10 items-center">
                <Text className="text-sm font-semibold text-[#64748B]">
                  No published results match your filter yet.
                </Text>
              </View>
            ) : (
              <>
                <View className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {groupedCards.slice(0, visibleLimit).map((card, cardIdx) => (
                    <ResultSplitCard
                      key={`${selectedCategory}-${card.result_id}`}
                      card={card}
                      index={cardIdx}
                      templateId={selectedTemplate}
                      onOpenPoster={(targetCard) =>
                        renderPosterPreview(targetCard, selectedTemplate)
                      }
                    />
                  ))}
                </View>

                {groupedCards.length > visibleLimit && (
                  <Pressable
                    onPress={() => setVisibleLimit((prev) => prev + 20)}
                    className="fest-spring-press self-center rounded-2xl border border-[#0038FF]/20 bg-white px-6 py-2.5 shadow-sm"
                  >
                    <Text className="text-xs font-extrabold text-[#0038FF]">
                      Show More ({groupedCards.length - visibleLimit} remaining)
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        </View>

        <ResultPosterModal
          previewCard={previewCard}
          selectedTemplate={selectedTemplate}
          previewLoading={previewLoading}
          previewUri={previewUri}
          exportingPoster={exportingPoster}
          onSelectTemplate={renderPosterPreview}
          onDownload={handleDownloadCard}
          onClose={() => setPreviewCard(null)}
        />

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
