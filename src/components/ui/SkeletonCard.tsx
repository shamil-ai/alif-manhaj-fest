import React from "react";
import { View } from "react-native";

export function SkeletonCard({ height = 96 }: { height?: number }) {
  return (
    <View
      style={{ height }}
      className="w-full rounded-[22px] bg-white/80 animate-pulse border border-white/80 shadow-sm"
    />
  );
}

export function SkeletonList({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonCard key={idx} height={84} />
      ))}
    </View>
  );
}
