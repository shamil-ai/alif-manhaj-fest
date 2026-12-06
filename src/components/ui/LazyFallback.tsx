import React from "react";
import { View, ActivityIndicator, Text } from "react-native";

export function LazyFallback({ label = "Loading..." }: { label?: string }) {
  return (
    <View className="flex-1 items-center justify-center bg-[#FFFDF7] p-8">
      <ActivityIndicator size="large" color="#0038FF" />
      <Text className="mt-3 text-xs font-bold text-[#0038FF]">
        {label}
      </Text>
    </View>
  );
}
