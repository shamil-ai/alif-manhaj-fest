import React, { useEffect, useMemo, useState } from "react";
import { Platform, View, Text, ScrollView, Pressable, TextInput, ViewStyle } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Mic2, Palette, Search, User, Users, X } from "@/components/ui/Icons";
import { getCategories, getItems } from "@/lib/api";
import { SkeletonList } from "@/components/ui/SkeletonCard";
import { Footer } from "@/components/layout/Footer";
import { PublicPageCustomizer } from "@/components/site/PublicCustomSectionsBanner";
import { CompetitionItem } from "@/types/database";

const CAT_COLORS = [
  "#0038FF",
  "#E6007E",
  "#00A878",
  "#FF5500",
  "#FFD100",
  "#0D9488",
];

export default function ProgramsPage() {
  const params = useLocalSearchParams<{ type?: string }>();

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<"all" | "stage" | "off_stage">(
    params.type === "stage" || params.type === "off_stage" ? params.type : "all"
  );
  const [visibleLimit, setVisibleLimit] = useState(24);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (params.type === "stage" || params.type === "off_stage") {
      setSelectedType(params.type);
    }
  }, [params.type]);

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: getCategories,
  });

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["public-items"],
    queryFn: () => getItems(),
  });

  const categoryMetaMap = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    categories.forEach((c, idx) => {
      map[c.id] = {
        name: c.name,
        color: CAT_COLORS[idx % CAT_COLORS.length],
      };
    });
    return map;
  }, [categories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== "all" && item.category_id !== selectedCategory) {
        return false;
      }
      if (selectedType !== "all" && item.item_type !== selectedType) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.name_ar ?? ""} ${item.code}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedType, query]);

  const visibleFiltered = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const stageItems = visibleFiltered.filter((i) => i.item_type === "stage");
  const offStageItems = visibleFiltered.filter(
    (i) => i.item_type === "off_stage"
  );

  const renderItemCard = (item: CompetitionItem, idx: number) => {
    const meta = categoryMetaMap[item.category_id] ?? {
      name: "General",
      color: "#0038FF",
    };
    return (
      <View
        key={item.id}
        className="fest-squircle-card fest-spring-press rounded-[24px] bg-white p-4 gap-2"
        style={
          Platform.OS === "web"
            ? ({
                borderLeftWidth: 5,
                borderLeftColor: meta.color,
                animation:
                  "festFadeRise 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
                animationDelay: `${Math.min(idx, 12) * 45}ms`,
              } as unknown as ViewStyle)
            : {
                borderLeftWidth: 5,
                borderLeftColor: meta.color,
              }
        }
      >
        <View className="flex-row items-center justify-between">
          <View
            className="rounded-full px-2.5 py-0.5"
            style={{ backgroundColor: `${meta.color}18` }}
          >
            <Text
              className="text-[11px] font-extrabold"
              style={{
                color: meta.color === "#FFD100" ? "#B45309" : meta.color,
              }}
            >
              {item.code}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            {item.is_group ? (
              <Users size={12} color="#00A878" />
            ) : (
              <User size={12} color="#00A878" />
            )}
            <Text className="text-[11px] font-semibold text-[#475569]">
              {item.is_group ? `Group (${item.max_participants})` : "Individual"}
            </Text>
          </View>
        </View>

        <Text className="text-base font-extrabold text-[#0F172A]">
          {item.name}
        </Text>
        {item.name_ar ? (
          <Text className="font-ar text-sm text-[#FF5500]">{item.name_ar}</Text>
        ) : null}

        <Text className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          {meta.name}
        </Text>
      </View>
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-[#FFFDF7]"
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <PublicPageCustomizer slug="programs">
        <View className="mx-auto w-full max-w-6xl px-4 sm:px-6 py-8">
          <View
            className="fest-glass-section rounded-[30px] p-5 sm:p-8 gap-6"
          >
            <View>
              <Text className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#E6007E]">
                • COMPETITION DIRECTORY
              </Text>
              <Text className="mt-1 text-3xl sm:text-4xl font-black tracking-tight text-[#0F172A]">
                Programs
              </Text>
            </View>

            {/* Search & Filters */}
            <View className="gap-3">
              <View
                className="flex-row items-center gap-2.5 rounded-[18px] bg-white px-4"
                style={{
                  height: 48,
                  borderWidth: 1.5,
                  borderColor: "rgba(0, 56, 255, 0.18)",
                }}
              >
                <Search size={17} color="#0038FF" />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search programs by title or code..."
                  placeholderTextColor="#94A3B8"
                  className="flex-1 text-sm font-medium text-[#0F172A] outline-none"
                />
                {query.length > 0 && (
                  <Pressable onPress={() => setQuery("")}>
                    <X size={16} color="#64748B" />
                  </Pressable>
                )}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {[
                  { id: "all", label: "All Events" },
                  { id: "stage", label: "Stage Events" },
                  { id: "off_stage", label: "Off-Stage & Literary" },
                ].map((tab) => (
                  <Pressable
                    key={tab.id}
                    onPress={() =>
                      setSelectedType(tab.id as "all" | "stage" | "off_stage")
                    }
                    className={`fest-spring-press rounded-[16px] px-4 py-2 border ${
                      selectedType === tab.id
                        ? "bg-[#E6007E] border-[#E6007E]"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        selectedType === tab.id
                          ? "text-white"
                          : "text-[#334155]"
                      }`}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <Pressable
                  onPress={() => setSelectedCategory("all")}
                  className={`rounded-[16px] px-3.5 py-1.5 border ${
                    selectedCategory === "all"
                      ? "bg-[#0038FF] border-[#0038FF]"
                      : "bg-white border-slate-200"
                  }`}
                >
                  <Text
                    className={`text-[11px] font-extrabold ${
                      selectedCategory === "all"
                        ? "text-white"
                        : "text-[#334155]"
                    }`}
                  >
                    All Categories
                  </Text>
                </Pressable>
                {categories.map((cat) => (
                  <Pressable
                    key={cat.id}
                    onPress={() => setSelectedCategory(cat.id)}
                    className={`rounded-[16px] px-3.5 py-1.5 border ${
                      selectedCategory === cat.id
                        ? "bg-[#0038FF] border-[#0038FF]"
                        : "bg-white border-slate-200"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        selectedCategory === cat.id
                          ? "text-white"
                          : "text-[#334155]"
                      }`}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {isLoading ? (
              <SkeletonList count={6} />
            ) : visibleFiltered.length === 0 ? (
              <View className="rounded-[24px] border border-slate-200 bg-white p-10 items-center">
                <Text className="text-sm font-semibold text-[#64748B]">
                  No programs match your filter.
                </Text>
              </View>
            ) : (
              <View className="gap-8">
                {stageItems.length > 0 && (
                  <View className="gap-3.5">
                    <View className="flex-row items-center gap-2">
                      <Mic2 size={18} color="#0038FF" />
                      <Text className="text-lg font-extrabold text-[#0F172A]">
                        Stage Events ({stageItems.length})
                      </Text>
                    </View>
                    <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {stageItems.map((it, idx) => renderItemCard(it, idx))}
                    </View>
                  </View>
                )}

                {offStageItems.length > 0 && (
                  <View className="gap-3.5">
                    <View className="flex-row items-center gap-2">
                      <Palette size={18} color="#00A878" />
                      <Text className="text-lg font-extrabold text-[#0F172A]">
                        Off-Stage &amp; Literary ({offStageItems.length})
                      </Text>
                    </View>
                    <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {offStageItems.map((it, idx) => renderItemCard(it, idx))}
                    </View>
                  </View>
                )}

                {filtered.length > visibleLimit && (
                  <Pressable
                    onPress={() => setVisibleLimit((prev) => prev + 24)}
                    className="self-center rounded-2xl border border-[#0038FF]/20 bg-white px-6 py-2.5 shadow-sm"
                  >
                    <Text className="text-xs font-extrabold text-[#0038FF]">
                      Show More ({filtered.length - visibleLimit} remaining)
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </View>
        </View>

        <Footer />
      </PublicPageCustomizer>
    </ScrollView>
  );
}
