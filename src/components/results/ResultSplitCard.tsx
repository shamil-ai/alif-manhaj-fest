import React, { useEffect, useState } from "react";
import { Image, Platform, Pressable, Text, View, ViewStyle } from "react-native";
import { ImageIcon } from "@/components/ui/Icons";
import type { GroupedResultCard } from "@/components/home/ResultPosterModal";
import type { PosterTemplateId } from "@/lib/resultCardExporter";

const LIVE_POSTER_THUMB_CACHE = new Map<string, string>();

const FALLBACK_THUMBS: Record<PosterTemplateId, string> = {
  "template-1": "/poster-templates/thumb-1.webp",
  "template-2": "/poster-templates/thumb-2.webp",
  "template-3": "/poster-templates/thumb-3.webp",
  "template-4": "/poster-templates/thumb-4.webp",
  "template-5": "/poster-templates/thumb-5.webp",
  "template-6": "/poster-templates/thumb-6.webp",
};

function rankSquareColor(pos: number | null): { bg: string; text: string } {
  if (pos === 1) return { bg: "#FFD100", text: "#0038FF" };
  if (pos === 2) return { bg: "#0038FF", text: "#FFFFFF" };
  if (pos === 3) return { bg: "#E6007E", text: "#FFFFFF" };
  return { bg: "#00A878", text: "#FFFFFF" };
}

/**
 * Split-layout Result Card:
 * - Left column (min-width: 0): category/code pill, bold title, staggered winner rows with compact `A • +10` pills.
 * - Right column (115px mobile / 170px desktop): interactive 3D-tilting 3:4 live Poster preview with frosted overlay pill.
 */
export const ResultSplitCard = React.memo(function ResultSplitCard({
  card,
  index,
  templateId = "template-1",
  onOpenPoster,
}: {
  card: GroupedResultCard;
  index: number;
  templateId?: PosterTemplateId;
  onOpenPoster: (card: GroupedResultCard) => void;
}) {
  const cacheKey = `${card.result_id}::${templateId}::${card.winners
    .map((w) => `${w.candidate_id ?? w.candidate_name}-${w.points_awarded}`)
    .join("|")}`;

  const [livePosterUri, setLivePosterUri] = useState<string | null>(
    () => LIVE_POSTER_THUMB_CACHE.get(cacheKey) ?? null
  );

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const cached = LIVE_POSTER_THUMB_CACHE.get(cacheKey);
    if (cached) {
      setLivePosterUri(cached);
      return;
    }

    let cancelled = false;
    const delayMs = Math.min(index, 12) * 45 + 60;
    const timer = setTimeout(async () => {
      try {
        const { renderResultPosterDataUrl } = await import(
          "@/lib/resultCardExporter"
        );
        const dataUrl = await renderResultPosterDataUrl({
          templateId,
          itemName: card.item_name,
          itemCode: card.item_code,
          categoryName: card.category_name || "Festival",
          winners: card.winners,
          scale: 0.3,
        });
        if (!cancelled && dataUrl) {
          LIVE_POSTER_THUMB_CACHE.set(cacheKey, dataUrl);
          setLivePosterUri(dataUrl);
        }
      } catch {
        // Fallback thumbnail remains visible on any canvas render error
      }
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cacheKey, card, index, templateId]);

  const fallbackThumb = FALLBACK_THUMBS[templateId] ?? FALLBACK_THUMBS["template-1"];

  return (
    <View
      style={
        Platform.OS === "web"
          ? ({
              animation: "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
              animationDelay: `${Math.min(index, 12) * 50}ms`,
            } as unknown as ViewStyle)
          : undefined
      }
      className="fest-squircle-card fest-spring-press rounded-[24px] sm:rounded-[26px] bg-white p-3.5 sm:p-5"
    >
      <View
        className={Platform.OS === "web" ? "fest-result-split-card" : "flex-row gap-3"}
      >
        {/* Left Column: Scores & Winners */}
        <View
          className={
            Platform.OS === "web"
              ? "fest-result-left-col gap-2.5"
              : "flex-1 min-w-0 justify-between gap-2.5"
          }
        >
          <View className="gap-2">
            <View className="flex-row items-center justify-between gap-1.5 min-w-0">
              <View className="max-w-full rounded-full bg-[#FFD100]/28 px-2.5 py-0.5">
                <Text
                  numberOfLines={1}
                  className="text-[10px] font-extrabold uppercase tracking-wider text-[#0038FF]"
                >
                  {card.category_name}
                  {card.item_code ? ` • ${card.item_code}` : ""}
                </Text>
              </View>
            </View>

            <Text
              numberOfLines={2}
              className="text-[15px] sm:text-lg font-extrabold leading-snug text-[#0F172A]"
            >
              {card.item_name}
            </Text>
          </View>

          {/* Compact Staggered Winner Rows */}
          <View className="gap-1.5">
            {card.winners.slice(0, 3).map((row, idx) => {
              const badge = rankSquareColor(row.position);
              const compactBadgeText = row.grade
                ? `${row.grade} • +${row.points_awarded}`
                : `+${row.points_awarded}`;
              const rowDelayMs = Math.min(index * 40 + idx * 45 + 70, 540);

              return (
                <View
                  key={`${row.result_id}-${row.candidate_id ?? idx}-${row.position}`}
                  style={
                    Platform.OS === "web"
                      ? ({
                          animationDelay: `${rowDelayMs}ms`,
                        } as unknown as ViewStyle)
                      : undefined
                  }
                  className="fest-winner-row-enter flex-row items-center justify-between rounded-[12px] border border-slate-100 bg-[#F8FAFC] px-2 sm:px-3 py-1.5 sm:py-2 gap-1.5"
                >
                  <View className="flex-row items-center gap-2 flex-1 min-w-0">
                    <View
                      className="h-6 w-6 items-center justify-center rounded-lg shrink-0"
                      style={{ backgroundColor: badge.bg }}
                    >
                      <Text
                        className="text-[11px] font-black tabular-nums"
                        style={{ color: badge.text }}
                      >
                        {row.position ?? idx + 1}
                      </Text>
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text
                        className="text-xs font-extrabold text-[#0F172A]"
                        numberOfLines={1}
                      >
                        {row.candidate_name}
                      </Text>
                      <Text
                        className="text-[10px] font-semibold text-[#64748B]"
                        numberOfLines={1}
                      >
                        {row.chest_number ? `#${row.chest_number} • ` : ""}
                        {row.team_name}
                      </Text>
                    </View>
                  </View>

                  <View className="shrink-0 rounded-full bg-[#00A878]/14 border border-[#00A878]/20 px-2 py-0.5">
                    <Text className="text-[10px] font-extrabold text-[#00A878] tabular-nums">
                      {compactBadgeText}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Right Column: Interactive 3:4 Live Poster Preview Box */}
        <Pressable
          onPress={() => onOpenPoster(card)}
          accessibilityLabel={`Open 6 poster styles for ${card.item_name}`}
          className={
            Platform.OS === "web"
              ? "fest-3d-poster self-center"
              : "w-[115px] aspect-[3/4] rounded-[18px] overflow-hidden bg-slate-900 self-center"
          }
        >
          {Platform.OS === "web" ? (
            <img
              src={livePosterUri ?? fallbackThumb}
              alt={`${card.item_name} result poster preview`}
              loading="lazy"
              decoding="async"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
                transition: "opacity 260ms ease",
              }}
            />
          ) : (
            <Image
              source={{ uri: livePosterUri ?? fallbackThumb }}
              className="w-full h-full"
              resizeMode="cover"
            />
          )}

          {/* Frosted Glass Bottom Overlay Pill */}
          <View
            pointerEvents="none"
            className="fest-poster-pill flex-row items-center justify-center gap-1 rounded-full px-2 py-1"
            style={{
              position: "absolute",
              left: 6,
              right: 6,
              bottom: 6,
            }}
          >
            <ImageIcon size={10} color="#FFFFFF" />
            <Text
              numberOfLines={1}
              className="text-[9.5px] sm:text-[10px] font-extrabold tracking-tight text-white"
            >
              Poster • 6 Styles
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
});
