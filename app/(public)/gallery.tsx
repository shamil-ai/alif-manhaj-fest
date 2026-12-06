import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, RefreshCw, X } from "@/components/ui/Icons";
import { getGallery } from "@/lib/api/publicApi";
import { useSupabaseRealtime } from "@/lib/realtime";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";
import { GalleryItem } from "@/types/database";

const PAGE_SIZE = 12;

const GalleryCard = React.memo(function GalleryCard({
  item,
  index,
  onPress,
}: {
  item: GalleryItem;
  index: number;
  onPress: () => void;
}) {
  const thumbSrc = item.thumbnail_url || item.public_url;
  const title = item.title;

  return (
    <Pressable
      onPress={onPress}
      style={
        Platform.OS === "web"
          ? ({
              animation:
                "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
              animationDelay: `${Math.min(index, 12) * 45}ms`,
            } as unknown as ViewStyle)
          : undefined
      }
      className="fest-squircle-card overflow-hidden rounded-[22px] bg-white"
    >
      <View
        className="w-full bg-slate-100 overflow-hidden"
        style={{ aspectRatio: 16 / 10 }}
      >
        {Platform.OS === "web" ? (
          <img
            src={thumbSrc}
            alt={title}
            loading="lazy"
            decoding="async"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <Image
            source={{ uri: thumbSrc }}
            className="h-56 w-full bg-slate-100"
            resizeMode="cover"
          />
        )}
      </View>
      <View className="p-4">
        {item.day_label && (
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#E6007E]">
            • {item.day_label}
          </Text>
        )}
        <Text className="mt-1 text-sm font-bold text-[#0F172A]">{title}</Text>
      </View>
    </Pressable>
  );
});

export default function GalleryPage() {
  const queryClient = useQueryClient();

  useSupabaseRealtime("public-gallery-rt", ["gallery"], () =>
    queryClient.invalidateQueries({ queryKey: ["public-gallery"] })
  );

  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const {
    data: items = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["public-gallery"],
    queryFn: () => getGallery(),
  });

  const photoItems = useMemo(
    () =>
      items.filter(
        (i) => (i.day_label ?? "").trim().toLowerCase() !== "downloads"
      ),
    [items]
  );

  const days = useMemo(
    () =>
      Array.from(
        new Set(photoItems.map((i) => i.day_label).filter(Boolean) as string[])
      ),
    [photoItems]
  );

  const filtered = useMemo(() => {
    if (selectedDay === "all") return photoItems;
    return photoItems.filter((i) => i.day_label === selectedDay);
  }, [photoItems, selectedDay]);

  const visibleItems = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const activeItem: GalleryItem | null =
    activeIndex !== null ? filtered[activeIndex] ?? null : null;

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="gallery">
        <View className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
          <View
            className="fest-glass-section rounded-[30px] p-5 sm:p-8 gap-6"
          >
            <View className="flex-row flex-wrap items-end justify-between gap-4">
              <View>
                <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#00A878]">
                  • LIVE PHOTO ARCHIVE
                </Text>
                <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                  Media Gallery
                </Text>
              </View>

              <Pressable
                onPress={() => refetch()}
                className="flex-row items-center gap-1.5 rounded-2xl border border-[#0038FF]/20 bg-white px-4 py-2 shadow-sm"
              >
                <RefreshCw size={13} color="#0038FF" />
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {isFetching ? "Refreshing..." : "Refresh"}
                </Text>
              </Pressable>
            </View>

            {/* Day Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              <Pressable
                onPress={() => {
                  setSelectedDay("all");
                  setVisibleLimit(PAGE_SIZE);
                }}
                className={`rounded-[16px] px-4 py-2 border ${
                  selectedDay === "all"
                    ? "bg-[#0038FF] border-[#0038FF]"
                    : "bg-white border-slate-200"
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    selectedDay === "all" ? "text-white" : "text-[#334155]"
                  }`}
                >
                  All Moments
                </Text>
              </Pressable>
              {days.map((d) => (
                <Pressable
                  key={d}
                  onPress={() => {
                    setSelectedDay(d);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`rounded-[16px] px-4 py-2 border ${
                    selectedDay === d
                      ? "bg-[#0038FF] border-[#0038FF]"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      selectedDay === d ? "text-white" : "text-[#334155]"
                    }`}
                  >
                    {d}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {isLoading ? (
              <SkeletonList count={4} />
            ) : visibleItems.length === 0 ? (
              <View className="rounded-[24px] border border-slate-200 bg-white p-10 items-center">
                <Text className="text-sm font-semibold text-[#64748B]">
                  Gallery photos uploaded by admins will appear here live.
                </Text>
              </View>
            ) : (
              <>
                <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleItems.map((item, idx) => (
                    <GalleryCard
                      key={item.id}
                      item={item}
                      index={idx}
                      onPress={() => setActiveIndex(idx)}
                    />
                  ))}
                </View>

                {filtered.length > visibleLimit && (
                  <Pressable
                    onPress={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                    className="mt-2 self-center rounded-2xl border border-[#0038FF]/20 bg-white px-6 py-2.5 shadow-sm"
                  >
                    <Text className="text-xs font-extrabold text-[#0038FF]">
                      Load More ({filtered.length - visibleLimit} remaining)
                    </Text>
                  </Pressable>
                )}
              </>
            )}
          </View>
        </View>

        {/* Lightbox Modal */}
        <Modal
          visible={activeItem !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setActiveIndex(null)}
        >
          <View
            className="flex-1 items-center justify-center px-4"
            style={
              Platform.OS === "web"
                ? ({
                    backgroundColor: "rgba(241, 245, 249, 0.80)",
                    backdropFilter: "blur(14px)",
                  } as unknown as ViewStyle)
                : { backgroundColor: "rgba(241, 245, 249, 0.92)" }
            }
          >
            <View className="w-full max-w-3xl rounded-[30px] border border-white bg-white/95 p-5 shadow-2xl items-center hero-enter">
              <Pressable
                onPress={() => setActiveIndex(null)}
                accessibilityLabel="Close"
                className="self-end rounded-xl border border-slate-200 bg-[#F8FAFC] p-2 mb-3"
              >
                <X size={20} color="#0F172A" />
              </Pressable>

              {activeItem && (
                <>
                  <Image
                    source={{ uri: activeItem.public_url }}
                    className="h-80 md:h-[460px] w-full rounded-2xl bg-slate-100"
                    resizeMode="contain"
                  />
                  <Text className="mt-4 text-center text-base font-extrabold text-[#0F172A]">
                    {activeItem.title}
                  </Text>

                  <View className="mt-4 flex-row gap-4">
                    <Pressable
                      onPress={() =>
                        setActiveIndex((prev) =>
                          prev !== null
                            ? (prev - 1 + filtered.length) % filtered.length
                            : 0
                        )
                      }
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <ChevronLeft size={20} color="#0038FF" />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setActiveIndex((prev) =>
                          prev !== null ? (prev + 1) % filtered.length : 0
                        )
                      }
                      className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3"
                    >
                      <ChevronRight size={20} color="#0038FF" />
                    </Pressable>
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
