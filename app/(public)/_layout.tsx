import React from "react";
import { View, Platform, ViewStyle } from "react-native";
import { Slot, usePathname } from "expo-router";
import { Navbar } from "@/components/layout/Navbar";

export default function PublicLayout() {
  const pathname = usePathname();
  const isHome = pathname === "/" || pathname === "";

  return (
    <View
      className="flex-1 text-[#0F172A]"
      style={
        Platform.OS === "web"
          ? ({
              backgroundColor: "#FFFDF7",
              minHeight: "100%",
            } as unknown as ViewStyle)
          : { backgroundColor: "#FFFDF7" }
      }
    >
      <Navbar />
      <View
        className="flex-1"
        style={!isHome && Platform.OS === "web" ? { paddingTop: 84 } : undefined}
      >
        <Slot />
      </View>
    </View>
  );
}
