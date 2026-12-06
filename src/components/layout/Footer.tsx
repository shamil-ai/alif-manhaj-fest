import React, { useMemo } from "react";
import {
  Image,
  Linking,
  Platform,
  Pressable,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
import {
  ArrowUp,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "@/components/ui/Icons";
import InstagramIcon from "lucide-react-native/dist/esm/icons/instagram.js";
import YoutubeIcon from "lucide-react-native/dist/esm/icons/youtube.js";
import { getRouteUniqueIcon } from "@/components/ui/sectionIcons";
import { AlifCrestEmblem } from "@/components/ui/AlifEmblems";
import { navigateWithCurtain } from "@/lib/curtain";
import { resolveChromeConfig } from "@/lib/siteEditor/chromeDefaults";
import { hasCanvasChromeGroup } from "@/lib/siteEditor/chromeGroups";
import { isBuiltinPageSlug } from "@/lib/siteEditor/pages";
import type { ChromeBarConfig, ChromeLayerItem } from "@/lib/siteEditor/types";
import { useSiteDocument } from "@/lib/siteEditor/useSiteDocument";

const TEAM_INDICATOR_DOTS = [
  "#0038FF",
  "#FFD100",
  "#E6007E",
  "#FF5500",
  "#00A878",
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return `rgba(255, 255, 255, ${alpha})`;
}

export const Footer = React.memo(function Footer({
  onBackToTop,
  chromeOverride,
  editable = false,
  embedded = false,
  selectedItemId,
  onSelectChromeItem,
}: {
  onBackToTop?: () => void;
  chromeOverride?: ChromeBarConfig;
  editable?: boolean;
  embedded?: boolean;
  selectedItemId?: string | null;
  onSelectChromeItem?: (itemId: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ preview?: string }>();
  const isPreviewQuery =
    Platform.OS === "web" &&
    (params.preview === "1" ||
      (typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("preview") === "1"));

  const cleanPath = pathname.replace(/\/+$/, "") || "/";
  const routeSlug =
    cleanPath === "/"
      ? "home"
      : cleanPath.startsWith("/p/")
      ? cleanPath.slice(3)
      : isBuiltinPageSlug(cleanPath.slice(1))
      ? cleanPath.slice(1)
      : "home";

  const { document: siteDoc, hasCustomDoc } = useSiteDocument(routeSlug, {
    preview: isPreviewQuery,
  });

  const footerConfig = useMemo(
    () => chromeOverride ?? resolveChromeConfig(siteDoc).footer,
    [chromeOverride, siteDoc]
  );

  const visibleItems = useMemo(
    () =>
      [...footerConfig.items]
        .sort((a, b) => a.order - b.order)
        .filter((i) => i.visible),
    [footerConfig.items]
  );

  if (
    !chromeOverride &&
    !embedded &&
    (routeSlug === "home" || hasCustomDoc) &&
    hasCanvasChromeGroup(siteDoc, "footer")
  ) {
    return null;
  }

  if (!footerConfig.visible && !editable) return null;

  const openExternal = (url?: string) => {
    if (!url || embedded || editable) return;
    Linking.openURL(url).catch(() => {});
  };

  const handleBackToTop = () => {
    if (onBackToTop) {
      onBackToTop();
      return;
    }
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigateWithCurtain(router, "/", "Home");
  };

  const renderSocialIcon = (item: ChromeLayerItem) => {
    const iconColor = item.color || "#FFFFFF";
    if (item.socialKey === "whatsapp") return <MessageCircle size={17} color={iconColor} />;
    if (item.socialKey === "mail") return <Mail size={17} color={iconColor} />;
    if (item.socialKey === "phone") return <Phone size={17} color={iconColor} />;
    if (item.socialKey === "instagram") {
      return <InstagramIcon size={17} color={iconColor} />;
    }
    if (item.socialKey === "youtube") {
      return <YoutubeIcon size={17} color={iconColor} />;
    }
    return <MapPin size={17} color={iconColor} />;
  };

  const col1Items = visibleItems.filter((i) =>
    ["logo", "title", "badge", "description", "organizer"].includes(i.kind)
  );
  const linkItems = visibleItems.filter(
    (i) => i.kind === "link" || i.kind === "custom-text"
  );
  const contactItems = visibleItems.filter((i) =>
    ["address", "contact-phone", "contact-email"].includes(i.kind)
  );
  const socialItems = visibleItems.filter((i) => i.kind === "social" && (i.href || editable));
  const copyrightItems = visibleItems.filter((i) => i.kind === "copyright");
  const backTopItem =
    footerConfig.backToTopVisible === false
      ? undefined
      : visibleItems.find((i) => i.kind === "back-to-top");

  const surfaceBg = footerConfig.backgroundColor
    ? hexToRgba(footerConfig.backgroundColor, footerConfig.opacity ?? 0.9)
    : undefined;

  const rawBlur = footerConfig.blurPx ?? 20;
  const effectiveBlur =
    typeof window !== "undefined" && window.innerWidth <= 768
      ? Math.min(12, rawBlur)
      : rawBlur;

  const frostedStyle: ViewStyle =
    Platform.OS === "web"
      ? ({
          backgroundColor: footerConfig.gradientBg ? undefined : surfaceBg,
          backgroundImage: footerConfig.gradientBg || undefined,
          backdropFilter:
            footerConfig.frosted !== false
              ? `blur(${effectiveBlur}px) saturate(160%)`
              : "none",
          WebkitBackdropFilter:
            footerConfig.frosted !== false
              ? `blur(${effectiveBlur}px) saturate(160%)`
              : "none",
          opacity: footerConfig.visible ? 1 : 0.4,
        } as unknown as ViewStyle)
      : { opacity: footerConfig.visible ? 1 : 0.4 };

  const alignStyle =
    footerConfig.alignment === "center"
      ? "center"
      : footerConfig.alignment === "left"
      ? "flex-start"
      : undefined;

  const selectRing = (id: string): ViewStyle | undefined =>
    editable && selectedItemId === id
      ? { borderWidth: 2, borderColor: "#0038FF", borderRadius: 10 }
      : undefined;

  return (
    <View
      className="print:hidden w-full"
      style={{
        marginTop: embedded || editable ? 12 : 40,
        marginBottom: embedded || editable ? 8 : 24,
        zIndex: 10,
      }}
    >
      <View
        className="fest-glass-footer mx-auto overflow-hidden"
        style={[
          Platform.OS === "web"
            ? ({
                width: editable ? "100%" : "min(94%, 1220px)",
                borderRadius: 32,
              } as unknown as ViewStyle)
            : {
                width: "94%",
                maxWidth: 1220,
                borderRadius: 32,
              },
          frostedStyle,
        ]}
      >
        {/* Top Rainbow Festival Gradient Accent Strip */}
        <View
          style={
            Platform.OS === "web"
              ? ({
                  height: 5,
                  width: "100%",
                  backgroundImage:
                    "linear-gradient(90deg, #0038FF 0%, #FFD100 25%, #E6007E 52%, #FF5500 76%, #00A878 100%)",
                } as unknown as ViewStyle)
              : { height: 5, width: "100%", backgroundColor: footerConfig.accentColor || "#0038FF" }
          }
        />

        <View
          style={
            Platform.OS === "web"
              ? ({
                  padding: footerConfig.paddingY
                    ? `${footerConfig.paddingY}px clamp(20px, 4vw, 40px)`
                    : "clamp(24px, 4vw, 40px)",
                  alignItems: alignStyle,
                } as unknown as ViewStyle)
              : { padding: footerConfig.paddingY ?? 24 }
          }
        >
          {/* 3-Column Desktop Grid -> 1 Column on Mobile */}
          <View
            style={
              Platform.OS === "web"
                ? ({
                    width: "100%",
                    display: "grid",
                    gridTemplateColumns:
                      footerConfig.alignment === "center"
                        ? "1fr"
                        : "repeat(auto-fit, minmax(240px, 1fr))",
                    gap: 28,
                    textAlign: footerConfig.alignment === "center" ? "center" : undefined,
                  } as unknown as ViewStyle)
                : { gap: 24 }
            }
          >
            {/* Column 1: Independent Logo, Title, Badge, Description & Organizer */}
            <View className="gap-3">
              <View className="flex-row items-center gap-3">
                {col1Items
                  .filter((i) => i.kind === "logo")
                  .map((logoItem) => (
                    <Pressable
                      key={logoItem.id}
                      onPress={() => editable && onSelectChromeItem?.(logoItem.id)}
                      style={selectRing(logoItem.id)}
                    >
                      {footerConfig.logoUrl ? (
                        <Image
                          source={{ uri: footerConfig.logoUrl }}
                          style={{
                            width: footerConfig.logoSize ?? 42,
                            height: footerConfig.logoSize ?? 42,
                            borderRadius: 10,
                          }}
                          resizeMode="contain"
                        />
                      ) : (
                        <AlifCrestEmblem size={footerConfig.logoSize ?? 42} />
                      )}
                    </Pressable>
                  ))}
                <View className="flex-1 gap-1">
                  {col1Items
                    .filter((i) => i.kind === "title")
                    .map((titleItem) => (
                      <Pressable
                        key={titleItem.id}
                        onPress={() => editable && onSelectChromeItem?.(titleItem.id)}
                        style={selectRing(titleItem.id)}
                      >
                        <Text
                          style={{
                            color: titleItem.color || "#0038FF",
                            fontSize: titleItem.fontSize ?? 20,
                            fontWeight: (titleItem.fontWeight as "900") || "900",
                          }}
                          className="tracking-tight"
                        >
                          {titleItem.label}
                        </Text>
                      </Pressable>
                    ))}
                  {col1Items
                    .filter((i) => i.kind === "badge")
                    .map((badgeItem) => (
                      <Pressable
                        key={badgeItem.id}
                        onPress={() => editable && onSelectChromeItem?.(badgeItem.id)}
                        style={[
                          { backgroundColor: badgeItem.bgColor || "#FFD100" },
                          selectRing(badgeItem.id),
                        ]}
                        className="self-start rounded-full px-2.5 py-0.5"
                      >
                        <Text
                          style={{
                            color: badgeItem.color || "#0038FF",
                            fontSize: badgeItem.fontSize ?? 10,
                          }}
                          className="font-extrabold uppercase tracking-wider"
                        >
                          {badgeItem.label}
                        </Text>
                      </Pressable>
                    ))}
                </View>
              </View>

              {col1Items
                .filter((i) => i.kind === "description")
                .map((descItem) => (
                  <Pressable
                    key={descItem.id}
                    onPress={() => editable && onSelectChromeItem?.(descItem.id)}
                    style={selectRing(descItem.id)}
                  >
                    <Text
                      style={{
                        color: descItem.color || "#475569",
                        fontSize: descItem.fontSize ?? 14,
                      }}
                      className="leading-6"
                    >
                      {descItem.label}
                    </Text>
                  </Pressable>
                ))}

              {col1Items
                .filter((i) => i.kind === "organizer")
                .map((orgItem) => (
                  <Pressable
                    key={orgItem.id}
                    onPress={() => editable && onSelectChromeItem?.(orgItem.id)}
                    style={[
                      {
                        backgroundColor: orgItem.bgColor || "rgba(0, 168, 120, 0.1)",
                      },
                      selectRing(orgItem.id),
                    ]}
                    className="rounded-2xl border border-[#00A878]/20 px-3.5 py-2.5"
                  >
                    {Boolean(orgItem.sublabel) && (
                      <Text className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0D9488]">
                        {orgItem.sublabel}
                      </Text>
                    )}
                    <Text
                      style={{
                        color: orgItem.color || "#0F172A",
                        fontSize: orgItem.fontSize ?? 12,
                      }}
                      className="mt-0.5 font-extrabold"
                    >
                      {orgItem.label}
                    </Text>
                  </Pressable>
                ))}
            </View>

            {/* Column 2: Quick Navigation Links & Custom Text */}
            <View className="gap-3">
              <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#0038FF]">
                Explore Platform
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {linkItems.map((item) => {
                  const LinkIcon = getRouteUniqueIcon(item.href);
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() =>
                        editable
                          ? onSelectChromeItem?.(item.id)
                          : item.href
                          ? navigateWithCurtain(router, item.href, item.label)
                          : undefined
                      }
                      style={[
                        item.bgColor ? { backgroundColor: item.bgColor } : undefined,
                        selectRing(item.id),
                      ]}
                      className="flex-row items-center gap-1.5 rounded-xl border border-[#0038FF]/12 bg-white px-3 py-1.5 shadow-sm hover:border-[#E6007E]/40 active:scale-[0.97]"
                    >
                      <LinkIcon size={12} color={item.color || "#0038FF"} />
                      <Text
                        style={{
                          color: item.color || "#1E293B",
                          fontSize: item.fontSize ?? 12,
                        }}
                        className="font-bold"
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Column 3: Venue, Contact Info & Social Buttons */}
            <View className="gap-3">
              <Text className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#E6007E]">
                Campus Venue &amp; Connect
              </Text>
              <View className="gap-1.5">
                {contactItems.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => editable && onSelectChromeItem?.(item.id)}
                    style={selectRing(item.id)}
                  >
                    <Text
                      style={{
                        color: item.color || "#334155",
                        fontSize: item.fontSize ?? 12,
                      }}
                      className={
                        item.kind === "contact-phone"
                          ? "font-bold"
                          : "leading-5 font-semibold"
                      }
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View className="mt-1 flex-row flex-wrap items-center gap-2.5">
                {socialItems.map((btn) => (
                  <Pressable
                    key={btn.id}
                    onPress={() =>
                      editable ? onSelectChromeItem?.(btn.id) : openExternal(btn.href)
                    }
                    accessibilityLabel={btn.label}
                    className="items-center justify-center shadow-sm active:scale-[0.94]"
                    style={[
                      {
                        width: 42,
                        height: 42,
                        borderRadius: 14,
                        backgroundColor: btn.bgColor || "#0038FF",
                      },
                      selectRing(btn.id),
                    ]}
                  >
                    {renderSocialIcon(btn)}
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Bottom Bar separated by 1px solid rgba(15, 23, 42, 0.08) */}
          <View
            className="mt-7 pt-5 flex-col sm:flex-row items-center justify-between gap-4"
            style={{
              borderTopWidth: 1,
              borderTopColor: "rgba(15, 23, 42, 0.08)",
            }}
          >
            <View className="flex-row flex-wrap items-center justify-center sm:justify-start gap-2">
              {copyrightItems.map((cp) => (
                <Pressable
                  key={cp.id}
                  onPress={() => editable && onSelectChromeItem?.(cp.id)}
                  style={selectRing(cp.id)}
                >
                  <Text
                    style={{
                      color: cp.color || footerConfig.textColor || "#475569",
                      fontSize: cp.fontSize ?? 12,
                    }}
                    className="font-semibold text-center sm:text-left"
                  >
                    {cp.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {backTopItem && (
              <Pressable
                onPress={() =>
                  editable
                    ? onSelectChromeItem?.(backTopItem.id)
                    : handleBackToTop()
                }
                style={[
                  { backgroundColor: backTopItem.bgColor || "#FFFFFF" },
                  selectRing(backTopItem.id),
                ]}
                className="flex-row items-center gap-2.5 rounded-2xl border border-[#0038FF]/15 px-4 py-2 shadow-sm hover:border-[#0038FF]/40 active:scale-[0.97]"
              >
                <ArrowUp size={14} color={backTopItem.color || "#0038FF"} />
                <Text
                  style={{
                    color: backTopItem.color || "#0038FF",
                    fontSize: backTopItem.fontSize ?? 12,
                  }}
                  className="font-extrabold"
                >
                  {backTopItem.label}
                </Text>
                <View className="flex-row items-center gap-1 pl-1.5 border-l border-slate-200">
                  {TEAM_INDICATOR_DOTS.map((dotColor) => (
                    <View
                      key={dotColor}
                      style={{ backgroundColor: dotColor }}
                      className="h-2 w-2 rounded-full"
                    />
                  ))}
                </View>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </View>
  );
});
