import React, { useMemo } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import { Sparkles } from "@/components/ui/Icons";
import { useRouter } from "expo-router";
import { PublicResultRow } from "@/types/database";
import { getTranslations } from "@/config/i18n";
import { navigateWithCurtain } from "@/lib/curtain";

export const LatestResultsTicker = React.memo(function LatestResultsTicker({
  results,
}: {
  results: PublicResultRow[];
}) {
  const t = getTranslations();
  const router = useRouter();

  const firstPlaceWinners = useMemo(
    () => results.filter((r) => r.position === 1).slice(0, 8),
    [results]
  );

  if (firstPlaceWinners.length === 0) return null;

  return (
    <View className="border-y border-[#0038FF]/10 bg-white/85 backdrop-blur-md py-2.5 px-4 print:hidden">
      <View className="mx-auto w-full max-w-6xl flex-row items-center gap-3">
        <View className="flex-row items-center gap-1.5 rounded-full bg-[#FFD100] px-3 py-1 shadow-sm">
          <Sparkles size={12} color="#0038FF" />
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#0038FF]">
            {t.results.latestTickerLabel}
          </Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, alignItems: "center" }}
        >
          {firstPlaceWinners.map((w) => (
            <Pressable
              key={`${w.result_id}-${w.candidate_id ?? w.team_id}`}
              onPress={() =>
                navigateWithCurtain(router, "/results", t.nav.results)
              }
              className="flex-row items-center gap-2 rounded-full border border-[#0038FF]/15 bg-white px-3.5 py-1 shadow-sm"
            >
              <Text className="text-xs font-extrabold text-[#0038FF]">
                {w.item_name}
              </Text>
              <Text className="text-xs text-[#E6007E]">•</Text>
              <Text className="text-xs font-bold text-[#0F172A]">
                {w.candidate_name}
              </Text>
              <Text className="text-[11px] font-extrabold uppercase text-[#00A878]">
                ({w.team_code})
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
});
