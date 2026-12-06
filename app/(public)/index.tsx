import React, { useEffect, useRef } from "react";
import {
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { CornerLeafCluster } from "@/components/ui/BotanicalLeaves";
import { Footer } from "@/components/layout/Footer";
import { useHomeData } from "@/components/home/HomeDataContext";
import { HomeDataLoader } from "@/components/home/HomeDataLoader";
import {
  SectionErrorBoundary,
  SectionRenderer,
} from "@/components/site/SectionRenderer";
import { PageBackgroundLayer } from "@/components/site/PageBackgroundLayer";
import { hasCanvasChromeGroup } from "@/lib/siteEditor/chromeGroups";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

const MAIN_BG_URI = "/images/alif-botanical-bg.webp";

function PublicHomeContent() {
  const scrollRef = useRef<ScrollView | null>(null);
  const rafRef = useRef<number | null>(null);
  const params = useLocalSearchParams<{ preview?: string }>();
  const { snapshot, items, gallery } = useHomeData();

  const isPreviewQuery =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const { document: siteDoc, isDraftPreview } = useSiteDocument("home", {
    preview: isPreviewQuery,
  });

  // 60fps IntersectionObserver for staggered scroll reveals
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;

    const nodes = Array.from(document.querySelectorAll(".reveal-on-scroll"));
    if (
      typeof IntersectionObserver === "undefined" ||
      (window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      nodes.forEach((n) => n.classList.add("reveal-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );

    nodes.forEach((n) => observer.observe(n));

    const safetyTimer = setTimeout(() => {
      nodes.forEach((n) => {
        const rect = n.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.15) {
          n.classList.add("reveal-visible");
        }
      });
    }, 250);

    return () => {
      clearTimeout(safetyTimer);
      observer.disconnect();
    };
  }, [snapshot, items.length, gallery.length, siteDoc.sections]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const scrollY = e.nativeEvent.contentOffset.y;
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const canvas =
        document.getElementById("app-canvas") ||
        document.getElementById("bg-canvas-layer");
      if (canvas) {
        canvas.style.setProperty("--scroll", String(Math.round(scrollY)));
      }
    });
  };

  useEffect(() => {
    return () => {
      if (
        rafRef.current !== null &&
        typeof cancelAnimationFrame === "function"
      ) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const pageBg = siteDoc.pageBackground;
  const hasCanvasFooter = hasCanvasChromeGroup(siteDoc, "footer");

  return (
    <>
      {isDraftPreview && (
        <View
          pointerEvents="none"
          style={
            Platform.OS === "web"
              ? ({
                  position: "fixed",
                  bottom: 16,
                  right: 16,
                  zIndex: 1200,
                  backgroundColor: "#FF5500",
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                  boxShadow: "0 8px 20px rgba(255, 85, 0, 0.35)",
                } as unknown as ViewStyle)
              : {
                  position: "absolute",
                  bottom: 16,
                  right: 16,
                  zIndex: 1200,
                  backgroundColor: "#FF5500",
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 999,
                }
          }
        >
          <Text className="text-xs font-black uppercase tracking-wider text-white">
            Draft preview
          </Text>
        </View>
      )}

      <ScrollView
        nativeID="public-home-scroll"
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        className="flex-1 bg-[#062C2B]"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View
          nativeID="app-canvas"
          className="w-full relative overflow-hidden"
          style={
            Platform.OS === "web"
              ? ({
                  minHeight: "100%",
                  backgroundColor:
                    pageBg?.color && !pageBg.color.includes("gradient")
                      ? pageBg.color
                      : "#062C2B",
                  backgroundImage: "none",
                } as unknown as ViewStyle)
              : {
                  minHeight: "100%",
                  backgroundColor:
                    pageBg?.color && !pageBg.color.includes("gradient")
                      ? pageBg.color
                      : "#062C2B",
                }
          }
        >
          {Platform.OS === "web" && (
            <PageBackgroundLayer
              background={pageBg}
              scopeId="public-page-bg"
              fallbackColor="#062C2B"
              fallbackImageUrl={MAIN_BG_URI}
            />
          )}

          {Platform.OS !== "web" && (
            <Image
              source={{ uri: MAIN_BG_URI }}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100%",
                height: "100%",
              }}
              resizeMode="cover"
            />
          )}

          <CornerLeafCluster side="left" />
          <CornerLeafCluster side="right" />

          {siteDoc.sections.map((section) => {
            if (!section.visible) return null;

            return (
              <SectionErrorBoundary key={section.id} sectionId={section.id}>
                <View
                  testID={`home-section-${section.id}`}
                  style={{ position: "relative", zIndex: 10 }}
                >
                  <SectionRenderer section={section} />
                </View>
              </SectionErrorBoundary>
            );
          })}

          {!hasCanvasFooter && (
            <Footer
              onBackToTop={() => {
                if (Platform.OS === "web" && typeof window !== "undefined") {
                  scrollRef.current?.scrollTo({ y: 0, animated: true });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  return;
                }
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }}
            />
          )}
        </View>
      </ScrollView>
    </>
  );
}

export default function PublicLandingPage() {
  return (
    <HomeDataLoader enableRealtime>
      <PublicHomeContent />
    </HomeDataLoader>
  );
}
