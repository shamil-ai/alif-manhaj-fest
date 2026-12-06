import React, { useMemo, useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  ViewStyle,
  useWindowDimensions,
} from "react-native";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Medal, Menu, X } from "@/components/ui/Icons";
import { getRouteUniqueIcon } from "@/components/ui/sectionIcons";
import { AlifCrestEmblem, FindMeRingBadge } from "@/components/ui/AlifEmblems";
import { hexToRgba } from "@/components/site/fx/buildFxStyle";
import { PublicSnapshotPayload } from "@/lib/api/publicApi";
import { navigateWithCurtain } from "@/lib/curtain";
import { resolveChromeConfig } from "@/lib/siteEditor/chromeDefaults";
import type { ChromeBarConfig, ChromeLayerItem } from "@/lib/siteEditor/types";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

export interface NavbarProps {
  chromeOverride?: ChromeBarConfig;
  editable?: boolean;
  selectedItemId?: string | null;
  onSelectChromeItem?: (itemId: string) => void;
}

export const Navbar = React.memo(function Navbar({
  chromeOverride,
  editable = false,
  selectedItemId,
  onSelectChromeItem,
}: NavbarProps = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const params = useLocalSearchParams<{ preview?: string }>();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPreviewQuery =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const { document: siteDoc } = useSiteDocument("home", {
    preview: isPreviewQuery,
  });

  const navConfig = useMemo(
    () => chromeOverride ?? resolveChromeConfig(siteDoc).navbar,
    [chromeOverride, siteDoc]
  );

  const isDesktopNav = editable ? width >= 1100 : width >= 992;
  const isMobileSize = width < 768;

  const snapshot = queryClient.getQueryData<PublicSnapshotPayload | null>([
    "public-snapshot",
  ]);
  const features = snapshot?.features;

  const visibleItems = useMemo(
    () =>
      [...navConfig.items]
        .sort((a, b) => a.order - b.order)
        .filter(
          (item) =>
            item.visible &&
            (!item.moduleKey || features?.[item.moduleKey] !== false)
        ),
    [navConfig.items, features]
  );

  if (!navConfig.visible && !editable) return null;

  const brandItems = visibleItems.filter(
    (i) => i.kind === "logo" || i.kind === "title" || i.kind === "subtitle"
  );
  const centerItems = visibleItems.filter(
    (i) => i.kind === "link" || i.kind === "custom-text"
  );
  const findMeItem = visibleItems.find((i) => i.kind === "find-me");
  const portalItem = visibleItems.find((i) => i.kind === "portal-cta");

  const handleNav = (item: ChromeLayerItem) => {
    if (editable) {
      onSelectChromeItem?.(item.id);
      return;
    }
    const isHomeItem =
      item.id === "nav_link_home" ||
      item.id === "nav_logo" ||
      item.id === "nav_title" ||
      item.href === "/" ||
      item.label?.trim().toLowerCase() === "home";
    const href = isHomeItem ? "/" : item.href || "/";
    setMobileOpen(false);

    if (isHomeItem) {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        if (
          (pathname === "/" || pathname === "" || pathname === "/index") &&
          window.location.pathname === "/" &&
          !window.location.search &&
          !window.location.hash
        ) {
          return;
        }
      } else if (pathname === "/" || pathname === "" || pathname === "/index") {
        return;
      }

      navigateWithCurtain(router, "/", item.label || "Home");
      return;
    }

    if (
      Platform.OS === "web" &&
      typeof document !== "undefined" &&
      (pathname === "/" || pathname === "") &&
      item.sectionId
    ) {
      const targetEl = document.getElementById(item.sectionId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }

    if (pathname === href) {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }

    navigateWithCurtain(router, href, item.label);
  };

  const barBgColor = navConfig.backgroundColor
    ? hexToRgba(navConfig.backgroundColor, navConfig.opacity ?? 0.88)
    : undefined;
  const frostedStyle: ViewStyle =
    Platform.OS === "web"
      ? ({
          backgroundColor: barBgColor,
          backdropFilter:
            navConfig.frosted !== false
              ? `blur(${navConfig.blurPx ?? 18}px) saturate(165%)`
              : "none",
          WebkitBackdropFilter:
            navConfig.frosted !== false
              ? `blur(${navConfig.blurPx ?? 18}px) saturate(165%)`
              : "none",
          opacity: navConfig.visible ? 1 : 0.4,
        } as unknown as ViewStyle)
      : { opacity: navConfig.visible ? 1 : 0.4 };

  const selectRing = (id: string): ViewStyle | undefined =>
    editable && selectedItemId === id
      ? { borderWidth: 2, borderColor: "#0038FF", borderRadius: 12 }
      : undefined;

  return (
    <View
      className="print:hidden"
      style={
        editable
          ? { position: "relative", width: "100%", zIndex: 50 }
          : Platform.OS === "web"
          ? ({
              position: "relative",
              zIndex: 1000,
              width: "min(92%, 1160px)",
              alignSelf: "center",
              marginTop: 14,
              marginBottom: 8,
            } as unknown as ViewStyle)
          : {
              position: "relative",
              zIndex: 50,
              paddingHorizontal: 12,
              paddingTop: 12,
              paddingBottom: 6,
            }
      }
    >
      {/* Floating Squircle Frosted-Glass Pill Bar */}
      <View
        className="fest-glass-nav w-full flex-row items-center justify-between"
        style={[
          {
            height: isMobileSize ? 56 : 64,
            paddingHorizontal: isMobileSize ? 14 : 20,
            borderRadius: 24,
          },
          frostedStyle,
        ]}
      >
        {/* Left: Independent Logo + Title + Subtitle layers */}
        <View className="flex-row items-center gap-2.5 shrink-0">
          {brandItems
            .filter((b) => b.kind === "logo")
            .map((logoItem) => (
              <Pressable
                key={logoItem.id}
                onPress={() =>
                  editable
                    ? onSelectChromeItem?.(logoItem.id)
                    : handleNav({ ...logoItem, href: "/", sectionId: "hero-section" })
                }
                style={selectRing(logoItem.id)}
              >
                {navConfig.logoUrl ? (
                  <Image
                    source={{ uri: navConfig.logoUrl }}
                    style={{
                      width: navConfig.logoSize ?? 36,
                      height: navConfig.logoSize ?? 36,
                      borderRadius: 10,
                    }}
                    resizeMode="contain"
                  />
                ) : (
                  <AlifCrestEmblem size={navConfig.logoSize ?? 36} />
                )}
              </Pressable>
            ))}

          <View>
            {brandItems
              .filter((b) => b.kind === "title")
              .map((titleItem) => (
                <Pressable
                  key={titleItem.id}
                  onPress={() =>
                    editable
                      ? onSelectChromeItem?.(titleItem.id)
                      : handleNav({ ...titleItem, href: titleItem.href ?? "/" })
                  }
                  style={selectRing(titleItem.id)}
                >
                  <Text
                    style={{
                      color: titleItem.color || "#0038FF",
                      fontSize: titleItem.fontSize ?? (isMobileSize ? 14 : 16),
                      fontWeight: (titleItem.fontWeight as "900") || "900",
                    }}
                    className="tracking-tight"
                  >
                    {titleItem.label}
                  </Text>
                </Pressable>
              ))}
            {brandItems
              .filter((b) => b.kind === "subtitle")
              .map((subItem) => (
                <Pressable
                  key={subItem.id}
                  onPress={() =>
                    editable ? onSelectChromeItem?.(subItem.id) : handleNav(subItem)
                  }
                  style={selectRing(subItem.id)}
                  className={editable ? "flex" : "hidden sm:flex"}
                >
                  <Text
                    style={{
                      color: subItem.color || "#E6007E",
                      fontSize: subItem.fontSize ?? 9,
                      fontWeight: (subItem.fontWeight as "800") || "800",
                    }}
                    className="uppercase tracking-[0.16em]"
                  >
                    {subItem.label}
                  </Text>
                </Pressable>
              ))}
          </View>
        </View>

        {/* Center: Independent Nav Links & Custom Text */}
        {(isDesktopNav || editable) && (
          <View
            className="flex-row flex-wrap items-center justify-center"
            style={
              Platform.OS === "web"
                ? ({ gap: editable ? 8 : "clamp(10px, 1.5vw, 22px)" } as unknown as ViewStyle)
                : { gap: 18 }
            }
          >
            {centerItems.map((item) => {
              const active = !editable && pathname === item.href;
              const NavIcon = getRouteUniqueIcon(item.href);
              return (
                <Pressable
                  key={item.id}
                  onPress={() => handleNav(item)}
                  style={selectRing(item.id)}
                  className={`fest-spring-press flex-row items-center gap-1.5 rounded-2xl px-2.5 py-1.5 transition-colors ${
                    active ? "bg-[#0038FF]/10" : "hover:bg-[#0038FF]/5"
                  }`}
                >
                  <NavIcon
                    size={13}
                    color={active ? "#0038FF" : item.color || "#475569"}
                  />
                  <Text
                    style={{
                      fontSize: item.fontSize ?? 14.5,
                      color: active ? "#0038FF" : item.color || "#1E293B",
                    }}
                    className={active ? "font-extrabold" : "font-semibold"}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Right: Independent Find Me Pill + Portal CTA + Mobile Menu */}
        <View className="flex-row items-center gap-2 shrink-0">
          {findMeItem && (
            <Pressable
              onPress={() => handleNav(findMeItem)}
              accessibilityLabel={findMeItem.label}
              style={[
                { backgroundColor: findMeItem.bgColor || "#FFFFFF" },
                selectRing(findMeItem.id),
              ]}
              className="hidden sm:flex flex-row items-center gap-1.5 rounded-[16px] border border-[#0038FF]/15 px-3 py-2 shadow-sm active:scale-[0.98]"
            >
              <FindMeRingBadge size={17} />
              <Text
                style={{
                  color: findMeItem.color || "#0F172A",
                  fontSize: findMeItem.fontSize ?? 12,
                }}
                className="font-extrabold"
              >
                {findMeItem.label}
              </Text>
            </Pressable>
          )}

          {(portalItem || !editable) && (
            <Pressable
              onPress={() => {
                if (editable && portalItem) {
                  onSelectChromeItem?.(portalItem.id);
                  return;
                }
                setMobileOpen(false);
                navigateWithCurtain(router, "/results", "Check Results");
              }}
              accessibilityLabel="Check Results"
              className="hidden sm:flex flex-row items-center justify-center gap-1.5 active:scale-[0.98]"
              style={[
                Platform.OS === "web"
                  ? ({
                      height: 38,
                      paddingHorizontal: 18,
                      borderRadius: 16,
                      backgroundColor: portalItem?.bgColor || undefined,
                      backgroundImage:
                        portalItem?.bgColor && portalItem.bgColor !== "#0038FF"
                          ? undefined
                          : "linear-gradient(135deg, #0038FF 0%, #E6007E 100%)",
                      boxShadow: "0 6px 16px rgba(0, 56, 255, 0.22)",
                    } as unknown as ViewStyle)
                  : {
                      height: 38,
                      paddingHorizontal: 16,
                      borderRadius: 16,
                      backgroundColor: portalItem?.bgColor || "#0038FF",
                    },
                portalItem ? selectRing(portalItem.id) : undefined,
              ]}
            >
              <Medal size={13} color={portalItem?.color || "#FFFFFF"} />
              <Text
                style={{
                  color: portalItem?.color || "#FFFFFF",
                  fontSize: portalItem?.fontSize ?? 12,
                }}
                className="font-extrabold"
              >
                Check Results
              </Text>
            </Pressable>
          )}

          {!isDesktopNav && !editable && (
            <Pressable
              onPress={() => setMobileOpen((prev) => !prev)}
              accessibilityLabel="Toggle navigation menu"
              className="items-center justify-center border border-[#0038FF]/15 bg-white shadow-sm active:scale-[0.96]"
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
              }}
            >
              {mobileOpen ? (
                <X size={18} color="#E6007E" />
              ) : (
                <Menu size={18} color="#0038FF" />
              )}
            </Pressable>
          )}
        </View>
      </View>

      {/* Smooth Frosted-Glass Slide-Down Mobile Menu */}
      {!isDesktopNav && !editable && mobileOpen && (
        <View
          className="fest-glass-section mt-2.5 w-full p-3.5 hero-enter"
          style={{ borderRadius: 24 }}
        >
          <ScrollView horizontal={false} style={{ maxHeight: 420 }}>
            <View className="gap-1.5">
              {centerItems.map((item) => {
                const active = pathname === item.href;
                const MobIcon = getRouteUniqueIcon(item.href);
                return (
                  <Pressable
                    key={`mob-${item.id}`}
                    onPress={() => handleNav(item)}
                    className={`flex-row items-center justify-between rounded-[16px] px-4 py-2.5 border ${
                      active
                        ? "bg-[#0038FF]/10 border-[#0038FF]/25"
                        : "bg-white/75 border-slate-200/70"
                    }`}
                  >
                    <View className="flex-row items-center gap-2">
                      <MobIcon
                        size={14}
                        color={active ? "#0038FF" : item.color || "#475569"}
                      />
                      <Text
                        style={{ color: active ? "#0038FF" : item.color || "#1E293B" }}
                        className={`text-sm ${active ? "font-extrabold" : "font-semibold"}`}
                      >
                        {item.label}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      {item.href && item.href !== "/" && (
                        <Pressable
                          onPress={(e) => {
                            e.stopPropagation();
                            setMobileOpen(false);
                            navigateWithCurtain(router, item.href!, item.label);
                          }}
                          className="rounded-lg bg-[#0038FF]/10 px-2 py-0.5"
                        >
                          <Text className="text-[10px] font-bold text-[#0038FF]">
                            Full Page
                          </Text>
                        </Pressable>
                      )}
                      {active && <View className="h-2 w-2 rounded-full bg-[#E6007E]" />}
                    </View>
                  </Pressable>
                );
              })}

              <View className="flex-row gap-2 pt-2.5 mt-1 border-t border-slate-200/80">
                {findMeItem && (
                  <Pressable
                    onPress={() => handleNav(findMeItem)}
                    className="flex-1 rounded-[16px] border border-[#0038FF]/20 bg-white px-4 py-2.5 flex-row items-center justify-center gap-2"
                  >
                    <FindMeRingBadge size={16} />
                    <Text className="text-xs font-extrabold text-[#0F172A]">
                      {findMeItem.label}
                    </Text>
                  </Pressable>
                )}
                {(portalItem || !editable) && (
                  <Pressable
                    onPress={() => {
                      setMobileOpen(false);
                      navigateWithCurtain(router, "/results", "Check Results");
                    }}
                    accessibilityLabel="Check Results"
                    className="flex-1 rounded-[16px] px-4 py-2.5 flex-row items-center justify-center gap-1.5"
                    style={
                      Platform.OS === "web"
                        ? ({
                            backgroundImage:
                              "linear-gradient(135deg, #0038FF 0%, #E6007E 100%)",
                          } as unknown as ViewStyle)
                        : { backgroundColor: "#0038FF" }
                    }
                  >
                    <Medal size={13} color="#FFFFFF" />
                    <Text className="text-xs font-extrabold text-white">
                      Check Results
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
});
