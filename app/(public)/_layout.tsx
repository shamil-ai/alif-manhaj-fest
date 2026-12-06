import React from "react";
import { View, Platform, ViewStyle } from "react-native";
import { Slot, useLocalSearchParams, usePathname } from "expo-router";
import { Navbar } from "@/components/layout/Navbar";
import { hasCanvasChromeGroup } from "@/lib/siteEditor/chromeGroups";
import { isBuiltinPageSlug } from "@/lib/siteEditor/pages";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

function resolveSlugFromPathname(pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return "home";
  if (clean.startsWith("/p/")) return clean.slice(3);
  const seg = clean.slice(1);
  return isBuiltinPageSlug(seg) ? seg : null;
}

export default function PublicLayout() {
  const pathname = usePathname();
  const params = useLocalSearchParams<{ preview?: string }>();
  const isPreview =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const activeSlug = resolveSlugFromPathname(pathname);
  const { document: siteDoc, hasCustomDoc } = useSiteDocument(activeSlug ?? "home", {
    preview: isPreview,
  });

  const hideLayoutNavbar = Boolean(
    activeSlug &&
      (activeSlug === "home" || hasCustomDoc) &&
      hasCanvasChromeGroup(siteDoc, "navbar")
  );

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
      {!hideLayoutNavbar && <Navbar />}
      <View className="flex-1">
        <Slot />
      </View>
    </View>
  );
}
