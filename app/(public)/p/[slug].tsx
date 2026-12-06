import React from "react";
import { Platform, ScrollView, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { HomeDataLoader } from "@/components/home/HomeDataLoader";
import { Footer } from "@/components/layout/Footer";
import { PageBackgroundLayer } from "@/components/site/PageBackgroundLayer";
import {
  SectionErrorBoundary,
  SectionRenderer,
} from "@/components/site/SectionRenderer";
import { hasCanvasChromeGroup } from "@/lib/siteEditor/chromeGroups";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

export default function CustomPublicSitePage() {
  const params = useLocalSearchParams<{ slug?: string; preview?: string }>();
  const slug = typeof params.slug === "string" ? params.slug : "home";
  const isPreview =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const { document: siteDoc, hasCustomDoc, isFetching } = useSiteDocument(slug, {
    preview: isPreview,
  });
  const hasCanvasFooter = hasCanvasChromeGroup(siteDoc, "footer");

  return (
    <HomeDataLoader>
      <ScrollView
        nativeID="public-home-scroll"
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View className="flex-1 relative" style={{ minHeight: "100%" }}>
          {Platform.OS === "web" && (
            <PageBackgroundLayer
              background={siteDoc.pageBackground}
              scopeId={`custom-page-${slug}`}
              fallbackColor="#FFFDF7"
            />
          )}
          <View style={{ position: "relative", zIndex: 10, flex: 1 }}>
            {!hasCustomDoc && !isFetching ? (
              <View className="p-12 items-center justify-center">
                <Text className="text-base font-black text-[#0F172A]">
                  Page not published yet
                </Text>
                <Text className="mt-1 text-xs text-slate-500">
                  Publish this page in /editor to make it live at /p/{slug}.
                </Text>
              </View>
            ) : (
              siteDoc.sections.map((sec) =>
                sec.visible ? (
                  <SectionErrorBoundary key={sec.id} sectionId={sec.id}>
                    <SectionRenderer section={sec} />
                  </SectionErrorBoundary>
                ) : null
              )
            )}
          </View>
          {!hasCanvasFooter && (
            <View style={{ position: "relative", zIndex: 10 }}>
              <Footer />
            </View>
          )}
        </View>
      </ScrollView>
    </HomeDataLoader>
  );
}
