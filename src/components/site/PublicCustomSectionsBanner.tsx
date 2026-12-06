import React from "react";
import { Platform, View, type ViewStyle } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { HomeDataLoader } from "@/components/home/HomeDataLoader";
import { PageBackgroundLayer } from "@/components/site/PageBackgroundLayer";
import {
  SectionErrorBoundary,
  SectionRenderer,
} from "@/components/site/SectionRenderer";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

/**
 * Renders published (or ?preview=1 admin draft) SiteDocument pageBackground and
 * custom artboard sections cleanly on any public route while preserving the route's
 * interactive festival portal content.
 */
export function PublicPageCustomizer({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  const params = useLocalSearchParams<{ preview?: string }>();
  const isPreview =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const { document: siteDoc, hasCustomDoc } = useSiteDocument(slug, {
    preview: isPreview,
  });

  if (!hasCustomDoc) {
    return (
      <View nativeID="bg-canvas-layer" className="flex-1">
        {children}
      </View>
    );
  }

  const hasExplicitBg = Boolean(
    siteDoc.pageBackground &&
      (siteDoc.pageBackground.path ||
        siteDoc.pageBackground.builtinId ||
        (siteDoc.pageBackground.color &&
          siteDoc.pageBackground.color !== "transparent") ||
        siteDoc.pageBackground.fx ||
        siteDoc.pageBackground.overlay)
  );

  const topSections = siteDoc.sections.filter((sec) => sec.visible && sec.id !== "footer");
  const bottomSections = siteDoc.sections.filter((sec) => sec.visible && sec.id === "footer");

  return (
    <HomeDataLoader>
      <View
        nativeID="bg-canvas-layer"
        className="flex-1 relative"
        style={
          Platform.OS === "web" && hasExplicitBg
            ? ({
                minHeight: "100%",
                backgroundImage: "none",
                backgroundColor: "transparent",
              } as unknown as ViewStyle)
            : { minHeight: "100%" }
        }
      >
        {Platform.OS === "web" && hasExplicitBg && (
          <PageBackgroundLayer
            background={siteDoc.pageBackground}
            scopeId={`public-bg-${slug}`}
          />
        )}
        {topSections.length > 0 && (
          <View style={{ position: "relative", zIndex: 5 }}>
            {topSections.map((sec) => (
              <SectionErrorBoundary key={sec.id} sectionId={sec.id}>
                <SectionRenderer section={sec} />
              </SectionErrorBoundary>
            ))}
          </View>
        )}
        <View className="flex-1" style={{ position: "relative", zIndex: 10 }}>
          {children}
        </View>
        {bottomSections.length > 0 && (
          <View style={{ position: "relative", zIndex: 10 }}>
            {bottomSections.map((sec) => (
              <SectionErrorBoundary key={sec.id} sectionId={sec.id}>
                <SectionRenderer section={sec} />
              </SectionErrorBoundary>
            ))}
          </View>
        )}
      </View>
    </HomeDataLoader>
  );
}
