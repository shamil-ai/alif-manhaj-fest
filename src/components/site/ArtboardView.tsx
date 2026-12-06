import React, { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlifCrestEmblem,
  FindMeRingBadge,
  TeamGeometricMark,
} from "@/components/ui/AlifEmblems";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useHomeData } from "@/components/home/HomeDataContext";
import { navigateWithCurtain } from "@/lib/curtain";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import { resolveFontEntry } from "@/lib/siteEditor/fonts";
import {
  buildAdjustStyle,
  buildExtrudeTextShadow,
  buildFxStyle,
  buildTextureOverlayStyle,
  hexToRgba,
  resolveTextureUrl,
} from "@/components/site/fx/buildFxStyle";
import {
  ANIMATION_KEYFRAMES_CSS,
  buildAnimationStyle,
} from "@/components/site/fx/AnimationsEngine";
import { FxDefs } from "@/components/site/fx/FxDefs";
import { ShapeSvg, type ShapeKind } from "@/components/site/ShapeSvg";
import {
  buildSmoothStrokePath,
  TextOnPathRenderer,
} from "@/components/site/TextOnPathRenderer";
import {
  getContextualIconAndColor,
  getElementIconComponent,
} from "@/lib/siteEditor/elementIcons";
import { STICKER_REGISTRY } from "@/lib/siteEditor/stickers";
import type {
  Artboard,
  ElementIconConfig,
  ProStyleConfig,
  SiteElement,
} from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import { supabase } from "@/lib/supabase";

export interface ArtboardViewProps {
  artboard?: Artboard;
  artboards?: { mobile: Artboard; desktop?: Artboard };
  mode?: "live" | "edit";
  forcedBreakpoint?: "mobile" | "desktop";
  zoom?: number;
  selectedElementId?: string | null;
  editingElementId?: string | null;
  showGrid?: boolean;
  sectionId?: string;
  onSelectElement?: (elementId: string) => void;
  onDoubleClickElement?: (el: SiteElement) => void;
  onLongPressElement?: (el: SiteElement) => void;
  onBackgroundPress?: () => void;
}

const SHADOW_MAP: Record<string, string> = {
  none: "none",
  soft: "0 6px 20px rgba(15, 23, 42, 0.08)",
  medium: "0 12px 28px rgba(15, 23, 42, 0.14)",
  strong: "0 18px 40px rgba(15, 23, 42, 0.22)",
  hard: "4px 4px 0px rgba(15, 23, 42, 0.65)",
  glow: "0 0 24px rgba(0, 56, 255, 0.28)",
};

function scrollPageToTopWeb(): void {
  if (typeof window === "undefined") return;
  try {
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch {
    // ignore
  }
  if (typeof document !== "undefined") {
    const scroller = document.getElementById("public-home-scroll");
    if (scroller && typeof scroller.scrollTo === "function") {
      scroller.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
}

function getPublicAssetUrl(path: string): string {
  return resolveUnifiedAssetUrl(path) ?? path;
}

function computeCountdownUnit(
  targetIso: string,
  field: string
): { value: number; defaultLabel: string } {
  const diff = Math.max(0, Date.parse(targetIso) - Date.now());
  if (field === "hours") {
    return {
      value: Math.floor((diff / (1000 * 60 * 60)) % 24),
      defaultLabel: "HOURS",
    };
  }
  if (field === "minutes") {
    return {
      value: Math.floor((diff / (1000 * 60)) % 60),
      defaultLabel: "MINS",
    };
  }
  if (field === "seconds") {
    return {
      value: Math.floor((diff / 1000) % 60),
      defaultLabel: "SECS",
    };
  }
  return {
    value: Math.floor(diff / (1000 * 60 * 60 * 24)),
    defaultLabel: "DAYS",
  };
}

const SmartCountdownUnit = React.memo(function SmartCountdownUnit({
  props,
  proStyle,
}: {
  props: Record<string, unknown>;
  proStyle?: ProStyleConfig;
}) {
  const { targetStartIso } = useHomeData();
  const field = String(props.field ?? "days");
  const styleVariant = props.style === "plain" ? "plain" : "bubble";
  const fontSize = Number(props.fontSize ?? 28);
  const color = String(props.color ?? "#0038FF");
  const labelColor = String(props.labelColor ?? "#475569");
  const showLabel = props.showLabel !== false;
  const fontEntry = resolveFontEntry(props.fontFamily);

  const [unit, setUnit] = useState(() =>
    computeCountdownUnit(targetStartIso, field)
  );
  const [isVisible, setIsVisible] = useState(true);
  const hostRef = useRef<View | null>(null);

  useEffect(() => {
    setUnit(computeCountdownUnit(targetStartIso, field));
  }, [targetStartIso, field]);

  useEffect(() => {
    if (
      Platform.OS !== "web" ||
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined"
    ) {
      return;
    }
    const node = hostRef.current as unknown as Element | null;
    if (!node || typeof node.getBoundingClientRect !== "function") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        setIsVisible(visible && document.visibilityState !== "hidden");
      },
      { threshold: 0.05 }
    );
    observer.observe(node);

    const onVis = () => {
      if (document.visibilityState === "hidden") {
        setIsVisible(false);
      } else {
        setUnit(computeCountdownUnit(targetStartIso, field));
        setIsVisible(true);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [targetStartIso, field]);

  useEffect(() => {
    if (!isVisible) return;
    const id = setInterval(() => {
      setUnit(computeCountdownUnit(targetStartIso, field));
    }, 1000);
    return () => clearInterval(id);
  }, [targetStartIso, field, isVisible]);

  const padded = String(unit.value).padStart(2, "0");
  const hasProRad = Boolean(
    proStyle?.borderRadius &&
      (proStyle.borderRadius.tl > 0 ||
        proStyle.borderRadius.tr > 0 ||
        proStyle.borderRadius.br > 0 ||
        proStyle.borderRadius.bl > 0)
  );
  const bubbleRadius = hasProRad ? "inherit" : Number(props.radius ?? 22);

  return (
    <View
      ref={hostRef}
      collapsable={false}
      className="w-full h-full items-center justify-center"
      style={
        styleVariant === "bubble"
          ? Platform.OS === "web"
            ? ({
                borderRadius: bubbleRadius,
                overflow: "hidden",
                isolation: "isolate",
                backgroundColor:
                  proStyle?.bgColor && proStyle.bgColor !== "transparent"
                    ? proStyle.bgColor
                    : "rgba(255, 255, 255, 0.90)",
                borderWidth: proStyle?.borderWidth ?? 1.5,
                borderColor:
                  proStyle?.borderColor && proStyle.borderColor !== "transparent"
                    ? proStyle.borderColor
                    : "rgba(255, 255, 255, 0.95)",
                boxShadow: "0 10px 26px rgba(15, 23, 42, 0.08)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
              } as unknown as ViewStyle)
            : {
                borderRadius: Number(props.radius ?? 22),
                backgroundColor: "rgba(255, 255, 255, 0.92)",
              }
          : undefined
      }
    >
      <Text
        className="tabular-nums font-black"
        style={
          Platform.OS === "web"
            ? ({
                fontFamily: fontEntry.cssFamily,
                fontSize,
                color,
                lineHeight: `${Math.round(fontSize * 1.1)}px`,
              } as unknown as TextStyle)
            : { fontSize, color, fontWeight: "900" }
        }
      >
        {padded}
      </Text>
      {showLabel && (
        <Text
          className="mt-1 font-extrabold uppercase tracking-wider"
          style={
            Platform.OS === "web"
              ? ({
                  fontFamily: fontEntry.cssFamily,
                  fontSize: 10,
                  color: labelColor,
                } as unknown as TextStyle)
              : { fontSize: 10, color: labelColor }
          }
        >
          {String(props.labelText || unit.defaultLabel)}
        </Text>
      )}
    </View>
  );
});

const SmartStatCounter = React.memo(function SmartStatCounter({
  props,
  proStyle,
}: {
  props: Record<string, unknown>;
  proStyle?: ProStyleConfig;
}) {
  const { liveCounts } = useHomeData();
  const field = String(props.field ?? "teams");
  const target =
    field === "days"
      ? liveCounts.days
      : field === "categories"
      ? liveCounts.categories
      : field === "candidates"
      ? liveCounts.candidates
      : field === "programs"
      ? liveCounts.programs
      : liveCounts.teams;

  const fontSize = Number(props.fontSize ?? 32);
  const color = String(props.color ?? "#00A878");
  const labelSize = Number(props.labelSize ?? 12);
  const labelColor = String(props.labelColor ?? "#0F172A");
  const showLabel = props.showLabel !== false;
  const showPlus = Boolean(props.showPlus);
  const labelText = String(props.labelText || field);
  const fontEntry = resolveFontEntry(props.fontFamily);
  const iconCfg = proStyle?.icon && proStyle.icon.name !== "none" ? proStyle.icon : undefined;
  const IconComp = getElementIconComponent(iconCfg?.name);
  const hasProRad = Boolean(
    proStyle?.borderRadius &&
      (proStyle.borderRadius.tl > 0 ||
        proStyle.borderRadius.tr > 0 ||
        proStyle.borderRadius.br > 0 ||
        proStyle.borderRadius.bl > 0)
  );

  return (
    <View
      className="w-full h-full items-center justify-center rounded-[22px] bg-white/90 border border-white px-2"
      style={
        Platform.OS === "web"
          ? ({
              ...(hasProRad ? { borderRadius: "inherit" } : {}),
              ...(proStyle?.bgColor && proStyle.bgColor !== "transparent"
                ? { backgroundColor: proStyle.bgColor }
                : {}),
              ...(proStyle?.borderColor && proStyle.borderColor !== "transparent"
                ? {
                    borderColor: proStyle.borderColor,
                    borderWidth: proStyle.borderWidth ?? 1.5,
                  }
                : {}),
            } as unknown as ViewStyle)
          : undefined
      }
    >
      {IconComp && iconCfg && (
        <View
          style={{
            marginBottom: 4,
            ...(iconCfg.badgeBg
              ? {
                  backgroundColor: iconCfg.badgeBg,
                  padding: 6,
                  borderRadius: 10,
                }
              : {}),
          }}
        >
          <IconComp size={iconCfg.size ?? 18} color={iconCfg.color ?? color} />
        </View>
      )}
      <AnimatedCounter
        target={target}
        suffix={showPlus ? "+" : ""}
        className="font-black tabular-nums"
        style={
          Platform.OS === "web"
            ? ({
                fontFamily: fontEntry.cssFamily,
                fontSize,
                color,
              } as unknown as TextStyle)
            : { fontSize, color, fontWeight: "900" }
        }
      />
      {showLabel && (
        <Text
          className="mt-0.5 text-center font-extrabold uppercase tracking-wider"
          style={
            Platform.OS === "web"
              ? ({
                  fontFamily: fontEntry.cssFamily,
                  fontSize: labelSize,
                  color: labelColor,
                } as unknown as TextStyle)
              : { fontSize: labelSize, color: labelColor }
          }
          numberOfLines={1}
        >
          {labelText}
        </Text>
      )}
    </View>
  );
});

const SmartCtaButton = React.memo(function SmartCtaButton({
  props,
  mode,
  proStyle,
}: {
  props: Record<string, unknown>;
  mode: "live" | "edit";
  proStyle?: ProStyleConfig;
}) {
  const router = useRouter();
  const label = String(props.label ?? "Open");
  const linkObj = props.link as { href?: string; newTab?: boolean } | undefined;
  const href = String(linkObj?.href || props.href || "/results");
  const variant = props.variant === "outline" ? "outline" : "filled";
  const fillColor =
    proStyle?.bgColor && proStyle.bgColor !== "transparent"
      ? proStyle.bgColor
      : String(props.fillColor ?? "#0038FF");
  const textColor = String(props.textColor ?? "#FFFFFF");
  const borderColor =
    proStyle?.borderColor && proStyle.borderColor !== "transparent"
      ? proStyle.borderColor
      : String(props.borderColor ?? "#0038FF");
  const hasProRad = Boolean(
    proStyle?.borderRadius &&
      (proStyle.borderRadius.tl > 0 ||
        proStyle.borderRadius.tr > 0 ||
        proStyle.borderRadius.br > 0 ||
        proStyle.borderRadius.bl > 0)
  );
  const radius = Number(props.radius ?? 20);
  const fontSize = Number(props.fontSize ?? 15);
  const fontWeight = String(props.fontWeight ?? "800") as TextStyle["fontWeight"];
  const fontEntry = resolveFontEntry(props.fontFamily);

  const explicitIcon = proStyle?.icon;
  const contextualMeta = getContextualIconAndColor(label, href);
  const resolvedIconName =
    explicitIcon?.name === "none"
      ? null
      : explicitIcon?.name || contextualMeta.iconName;
  const IconComp = getElementIconComponent(resolvedIconName);
  const iconPos = explicitIcon?.position ?? "left";
  const iconSize =
    explicitIcon?.size ?? Math.max(13, Math.min(22, Math.round(fontSize * 1.08)));
  const iconColor =
    explicitIcon?.color ?? (variant === "filled" ? textColor : borderColor);

  const handlePress = () => {
    if (mode !== "live") return;
    if (href === "#top") {
      scrollPageToTopWeb();
      return;
    }
    if (href.startsWith("#")) {
      if (Platform.OS === "web" && typeof document !== "undefined") {
        document.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    if (href.startsWith("/") && !href.startsWith("//")) {
      navigateWithCurtain(router, href, label);
    } else if (/^(tel:|mailto:)/i.test(href)) {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = href;
      } else {
        Linking.openURL(href).catch(() => {});
      }
    } else if (Platform.OS === "web" && typeof window !== "undefined") {
      if (linkObj?.newTab !== false) {
        window.open(href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = href;
      }
    } else {
      Linking.openURL(href).catch(() => {});
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={mode !== "live"}
      className="w-full h-full items-center justify-center px-4"
      style={
        Platform.OS === "web"
          ? ({
              borderRadius: hasProRad ? "inherit" : radius,
              backgroundColor:
                variant === "filled" ? fillColor : "rgba(255,255,255,0.92)",
              borderWidth:
                proStyle?.borderWidth !== undefined
                  ? proStyle.borderWidth
                  : variant === "outline"
                  ? 2
                  : 0,
              borderColor,
              flexDirection:
                iconPos === "top"
                  ? "column"
                  : iconPos === "right"
                  ? "row-reverse"
                  : "row",
              gap: 8,
            } as unknown as ViewStyle)
          : {
              borderRadius: radius,
              backgroundColor:
                variant === "filled" ? fillColor : "rgba(255,255,255,0.92)",
              borderWidth: variant === "outline" ? 2 : 0,
              borderColor,
              flexDirection: iconPos === "top" ? "column" : "row",
              gap: 8,
            }
      }
    >
      {IconComp && (
        <View
          style={
            explicitIcon?.badgeBg
              ? {
                  backgroundColor: explicitIcon.badgeBg,
                  padding: 5,
                  borderRadius: 9,
                }
              : undefined
          }
        >
          <IconComp size={iconSize} color={iconColor} />
        </View>
      )}
      <Text
        style={
          Platform.OS === "web"
            ? ({
                fontFamily: fontEntry.cssFamily,
                color: variant === "filled" ? textColor : borderColor,
                fontSize,
                fontWeight,
              } as unknown as TextStyle)
            : {
                color: variant === "filled" ? textColor : borderColor,
                fontSize,
                fontWeight,
              }
        }
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
});

const SmartLiveStatus = React.memo(function SmartLiveStatus({
  props,
  proStyle,
}: {
  props: Record<string, unknown>;
  proStyle?: ProStyleConfig;
}) {
  const { liveStagesCount } = useHomeData();
  const fontSize = Number(props.fontSize ?? 12);
  const color = String(props.color ?? "#00A878");
  const fontEntry = resolveFontEntry(props.fontFamily);
  const label =
    liveStagesCount > 0
      ? `Live Now (${liveStagesCount} Stage${liveStagesCount > 1 ? "s" : ""})`
      : String(props.labelText || "Live Festival Hub");
  const iconCfg = proStyle?.icon && proStyle.icon.name !== "none" ? proStyle.icon : undefined;
  const IconComp = getElementIconComponent(iconCfg?.name);

  return (
    <View
      className="w-full h-full flex-row items-center justify-center gap-1.5 rounded-full bg-[#00A878]/12 px-3"
      style={
        Platform.OS === "web"
          ? ({
              ...(proStyle?.bgColor && proStyle.bgColor !== "transparent"
                ? { backgroundColor: proStyle.bgColor }
                : {}),
              ...(proStyle?.borderColor && proStyle.borderColor !== "transparent"
                ? {
                    borderColor: proStyle.borderColor,
                    borderWidth: proStyle.borderWidth ?? 1,
                  }
                : {}),
            } as unknown as ViewStyle)
          : undefined
      }
    >
      {IconComp && iconCfg ? (
        <IconComp size={iconCfg.size ?? 14} color={iconCfg.color ?? color} />
      ) : (
        <View className="h-2 w-2 rounded-full bg-[#00A878]" />
      )}
      <Text
        style={
          Platform.OS === "web"
            ? ({
                fontFamily: fontEntry.cssFamily,
                fontSize,
                fontWeight: "800",
                color,
              } as unknown as TextStyle)
            : { fontSize, fontWeight: "800", color }
        }
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
});

const SmartEventText = React.memo(function SmartEventText({
  kind,
  props,
}: {
  kind: "event-date" | "event-venue";
  props: Record<string, unknown>;
}) {
  const { dateRangeLabel, venueLabel } = useHomeData();
  const text = kind === "event-date" ? dateRangeLabel : venueLabel;
  const fontSize = Number(props.fontSize ?? 14);
  const color = String(props.color ?? "#1E293B");
  const fontEntry = resolveFontEntry(props.fontFamily);

  return (
    <View className="w-full h-full justify-center">
      <Text
        style={
          Platform.OS === "web"
            ? ({
                fontFamily: fontEntry.cssFamily,
                fontSize,
                color,
                fontWeight: String(props.fontWeight ?? "600"),
              } as unknown as TextStyle)
            : { fontSize, color, fontWeight: "600" }
        }
        numberOfLines={2}
      >
        {text}
      </Text>
    </View>
  );
});

const SmartMarquee = React.memo(function SmartMarquee({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const items = Array.isArray(props.items)
    ? (props.items as string[])
    : ["ALIF 2K26", "MANHAJ ART FIESTA"];
  const doubled = [...items, ...items];
  const bg = String(props.backgroundColor ?? "#0038FF");
  const textColor = String(props.textColor ?? "#FFFFFF");
  const fontSize = Number(props.fontSize ?? 12);
  const letterSpacing = Number(props.letterSpacing ?? 2);
  const showIcons = props.icons !== "none";
  const speed = Number(props.speed ?? (props.direction === "right" ? 32 : 28));
  const trackClass =
    props.direction === "right"
      ? "alif-marquee-track-right"
      : "alif-marquee-track-left";

  return (
    <View
      className="w-full h-full justify-center overflow-hidden"
      style={{ backgroundColor: bg }}
    >
      <View
        className={`${trackClass} flex-row items-center`}
        style={
          Platform.OS === "web"
            ? ({ animationDuration: `${speed}s` } as unknown as ViewStyle)
            : undefined
        }
      >
        {doubled.map((label, idx) => (
          <View key={`${idx}-${label}`} className="flex-row items-center gap-3 px-4">
            <Text
              className="font-black uppercase"
              style={{ color: textColor, fontSize, letterSpacing }}
            >
              {label}
            </Text>
            {showIcons && (
              <TeamGeometricMark index={idx} color={textColor} size={14} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
});

const SmartFestivalBadge = React.memo(function SmartFestivalBadge({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const team = String(props.team ?? "crest");
  return (
    <View className="w-full h-full items-center justify-center">
      {team === "find-me" ? (
        <FindMeRingBadge size={26} />
      ) : (
        <AlifCrestEmblem size={32} />
      )}
    </View>
  );
});

export type SmartElementComponent = React.ComponentType<{
  props: Record<string, unknown>;
  mode: "live" | "edit";
  proStyle?: ProStyleConfig;
}>;

const SmartIconBox = React.memo(function SmartIconBox({
  props,
  proStyle,
}: {
  props: Record<string, unknown>;
  proStyle?: ProStyleConfig;
}) {
  const accent = String(props.color ?? proStyle?.icon?.color ?? "#0038FF");
  const bg = proStyle?.bgColor ?? String(props.backgroundColor ?? "#FFFFFF");
  const radius = Number(props.radius ?? 22);
  const title = String(props.label ?? "Feature Card");
  const subtitle = String(props.subtitle ?? "");
  const iconName = proStyle?.icon?.name ?? "sparkles";
  const IconComp = getElementIconComponent(iconName);
  return (
    <View
      className="w-full h-full items-center justify-center p-4 gap-2"
      style={{
        backgroundColor: bg,
        borderRadius: radius,
        borderWidth: 1,
        borderColor: String(props.borderColor ?? "rgba(15,23,42,0.08)"),
      }}
    >
      {IconComp && (
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: proStyle?.icon?.badgeBg ?? hexToRgba(accent, 0.14),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <IconComp size={proStyle?.icon?.size ?? 20} color={accent} />
        </View>
      )}
      <Text className="text-sm font-black text-[#0F172A] text-center" numberOfLines={2}>
        {title}
      </Text>
      {Boolean(subtitle) && (
        <Text className="text-[11px] font-semibold text-[#475569] text-center" numberOfLines={3}>
          {subtitle}
        </Text>
      )}
    </View>
  );
});

const SmartGlassCard = React.memo(function SmartGlassCard({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const title = String(props.label ?? "Glass Card");
  const subtitle = String(props.subtitle ?? "");
  const textColor = String(props.color ?? "#0F172A");
  return (
    <View className="w-full h-full justify-center p-5 gap-1.5">
      <Text style={{ color: textColor }} className="text-base font-black" numberOfLines={2}>
        {title}
      </Text>
      {Boolean(subtitle) && (
        <Text style={{ color: textColor, opacity: 0.8 }} className="text-xs font-semibold" numberOfLines={4}>
          {subtitle}
        </Text>
      )}
    </View>
  );
});

const SmartCarousel = React.memo(function SmartCarousel({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const rawSlides = Array.isArray(props.slides) ? props.slides : [];
  const slides =
    rawSlides.length > 0
      ? (rawSlides as { title?: string; caption?: string; imageUrl?: string; bgColor?: string }[])
      : [
          { title: "Festival Highlight 1", caption: "Main Stage", bgColor: "#0038FF" },
          { title: "Creative Showcase", caption: "Art Pavilion", bgColor: "#E6007E" },
        ];
  const [idx, setIdx] = useState(0);
  const active = slides[idx % slides.length];
  const radius = Number(props.radius ?? 22);
  return (
    <View
      className="w-full h-full relative overflow-hidden justify-end p-5"
      style={{
        backgroundColor: active.bgColor || "#0038FF",
        borderRadius: radius,
      }}
    >
      {Boolean(active.imageUrl) &&
        (Platform.OS === "web" ? (
          <img
            src={active.imageUrl}
            alt={active.title || ""}
            draggable={false}
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              pointerEvents: "none",
            }}
          />
        ) : (
          <Image
            source={{ uri: active.imageUrl }}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              width: "100%",
              height: "100%",
              zIndex: 0,
            }}
            resizeMode="cover"
          />
        ))}
      {Boolean(active.imageUrl) && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 0,
            backgroundColor: "rgba(15, 23, 42, 0.4)",
          }}
        />
      )}
      <Text style={{ position: "relative", zIndex: 1 }} className="text-lg font-black text-white" numberOfLines={2}>
        {active.title || "Slide"}
      </Text>
      {Boolean(active.caption) && (
        <Text style={{ position: "relative", zIndex: 1 }} className="text-xs font-semibold text-white/85 mt-0.5" numberOfLines={2}>
          {active.caption}
        </Text>
      )}
      <View style={{ position: "relative", zIndex: 1 }} className="flex-row items-center justify-between mt-3">
        <View className="flex-row gap-1.5">
          {slides.map((_, i) => (
            <Pressable
              key={i}
              onPress={(e) => {
                e.stopPropagation();
                setIdx(i);
              }}
              style={{
                width: i === idx % slides.length ? 18 : 7,
                height: 7,
                borderRadius: 999,
                backgroundColor: i === idx % slides.length ? "#FFFFFF" : "rgba(255,255,255,0.4)",
              }}
            />
          ))}
        </View>
        <View className="flex-row gap-1.5">
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              setIdx((v) => (v - 1 + slides.length) % slides.length);
            }}
            className="w-8 h-8 rounded-full bg-white/20 items-center justify-center"
          >
            <Text className="text-xs font-black text-white">‹</Text>
          </Pressable>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              setIdx((v) => (v + 1) % slides.length);
            }}
            className="w-8 h-8 rounded-full bg-white/20 items-center justify-center"
          >
            <Text className="text-xs font-black text-white">›</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
});

const SmartAccordion = React.memo(function SmartAccordion({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const rawItems = Array.isArray(props.accordionItems) ? props.accordionItems : [];
  const items =
    rawItems.length > 0
      ? (rawItems as { question?: string; answer?: string }[])
      : [{ question: "Event Information", answer: "Tap to expand or collapse details." }];
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const accent = String(props.color ?? "#0038FF");
  const bg = String(props.backgroundColor ?? "#FFFFFF");
  return (
    <View
      className="w-full h-full p-3 gap-2 overflow-hidden"
      style={{
        backgroundColor: bg,
        borderRadius: Number(props.radius ?? 18),
        borderWidth: 1,
        borderColor: String(props.borderColor ?? "#E2E8F0"),
      }}
    >
      {items.map((it, i) => {
        const open = openIdx === i;
        return (
          <View key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2">
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                setOpenIdx(open ? null : i);
              }}
              className="flex-row items-center justify-between gap-2"
            >
              <Text className="flex-1 text-xs font-black text-[#0F172A]">
                {it.question || "Question"}
              </Text>
              <Text style={{ color: accent }} className="text-sm font-black">
                {open ? "−" : "+"}
              </Text>
            </Pressable>
            {open && Boolean(it.answer) && (
              <Text className="text-[11px] font-medium text-[#475569] mt-1.5 leading-4">
                {it.answer}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
});

const SmartDivider = React.memo(function SmartDivider({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const styleKind = String(props.dividerStyle ?? "solid");
  if (styleKind === "spacer") return <View className="w-full h-full" />;
  const thickness = Number(props.dividerThickness ?? 2);
  const color = String(props.color ?? "#CBD5E1");
  return (
    <View className="w-full h-full justify-center">
      <View
        style={{
          width: "100%",
          borderTopWidth: thickness,
          borderTopColor: color,
          borderStyle: styleKind === "dashed" ? "dashed" : styleKind === "dotted" ? "dotted" : "solid",
        }}
      />
    </View>
  );
});

const SmartEmbed = React.memo(function SmartEmbed({
  props,
}: {
  props: Record<string, unknown>;
}) {
  const url = typeof props.embedUrl === "string" ? props.embedUrl : "";
  const radius = Number(props.radius ?? 20);
  if (Platform.OS !== "web" || !url) {
    return (
      <View
        className="w-full h-full items-center justify-center bg-slate-100 border border-slate-200"
        style={{ borderRadius: radius }}
      >
        <Text className="text-xs font-bold text-slate-500">
          {String(props.label ?? "Video / Map Embed")}
        </Text>
      </View>
    );
  }
  return (
    <div style={{ width: "100%", height: "100%", borderRadius: radius, overflow: "hidden" }}>
      <iframe
        src={url}
        title={String(props.label ?? "Embedded Content")}
        style={{ width: "100%", height: "100%", border: 0 }}
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-popups"
      />
    </div>
  );
});

export const SMART_ELEMENT_REGISTRY: Record<string, SmartElementComponent> = {
  "cta-button": ({ props, mode, proStyle }) => (
    <SmartCtaButton props={props} mode={mode} proStyle={proStyle} />
  ),
  "stat-counter": ({ props, proStyle }) => (
    <SmartStatCounter props={props} proStyle={proStyle} />
  ),
  "countdown-unit": ({ props, proStyle }) => (
    <SmartCountdownUnit props={props} proStyle={proStyle} />
  ),
  "live-status": ({ props, proStyle }) => (
    <SmartLiveStatus props={props} proStyle={proStyle} />
  ),
  "event-date": ({ props }) => (
    <SmartEventText kind="event-date" props={props} />
  ),
  "event-venue": ({ props }) => (
    <SmartEventText kind="event-venue" props={props} />
  ),
  marquee: ({ props }) => <SmartMarquee props={props} />,
  "festival-badge": ({ props }) => <SmartFestivalBadge props={props} />,
  "icon-box": ({ props, proStyle }) => (
    <SmartIconBox props={props} proStyle={proStyle} />
  ),
  "glass-card": ({ props }) => <SmartGlassCard props={props} />,
  carousel: ({ props }) => <SmartCarousel props={props} />,
  accordion: ({ props }) => <SmartAccordion props={props} />,
  divider: ({ props }) => <SmartDivider props={props} />,
  embed: ({ props }) => <SmartEmbed props={props} />,
};

const ArtboardElementItem = React.memo(function ArtboardElementItem({
  element,
  mode,
  isSelected,
  isEditingText,
  isDesktopViewport,
  onSelect,
  onDoubleClick,
  onLongPress,
}: {
  element: SiteElement;
  mode: "live" | "edit";
  isSelected: boolean;
  isEditingText: boolean;
  isDesktopViewport: boolean;
  onSelect?: (id: string) => void;
  onDoubleClick?: (el: SiteElement) => void;
  onLongPress?: (el: SiteElement) => void;
}) {
  const router = useRouter();
  const lastTapTsRef = useRef<number>(0);
  const longPressRef = useRef<{
    timer: ReturnType<typeof setTimeout> | null;
    startX: number;
    startY: number;
    fired: boolean;
  }>({ timer: null, startX: 0, startY: 0, fired: false });

  useEffect(() => {
    return () => {
      if (longPressRef.current.timer) clearTimeout(longPressRef.current.timer);
    };
  }, []);

  const clearLongPress = () => {
    if (longPressRef.current.timer) {
      clearTimeout(longPressRef.current.timer);
      longPressRef.current.timer = null;
    }
  };

  const props = useMemo(
    () => sanitizeElementProps(element.kind, element.props),
    [element.kind, element.props]
  );

  const proLink = element.proStyle?.link?.url
    ? {
        href: element.proStyle.link.url,
        newTab: element.proStyle.link.openInNewTab,
      }
    : undefined;
  const link = proLink ?? (props.link as { href: string; newTab?: boolean } | undefined);
  const isCtaSmart =
    element.kind === "smart" && props.type === "cta-button";
  const isInteractiveSmart =
    element.kind === "smart" &&
    ["cta-button", "carousel", "accordion", "embed"].includes(
      String(props.type ?? "")
    );
  const hasHoverAnim =
    Boolean(element.anim && element.anim.type !== "none") &&
    element.anim?.trigger === "on-hover";
  const hasLink = mode === "live" && Boolean(link?.href) && !isCtaSmart;
  const isInteractiveLive =
    hasLink || (mode === "live" && (isInteractiveSmart || hasHoverAnim));

  const [hovered, setHovered] = useState(false);
  const [popupOpen, setPopupOpen] = useState(false);

  const visOk = element.proStyle?.visibility
    ? isDesktopViewport
      ? element.proStyle.visibility.desktop !== false
      : element.proStyle.visibility.mobile !== false
    : true;
  if (!visOk && mode === "live") {
    return null;
  }

  const shadowCss = SHADOW_MAP[String(props.shadow ?? "none")] ?? "none";

  const handleLinkPress = () => {
    if (!hasLink || !link) return;
    const actionType = element.proStyle?.link?.actionType;
    if (actionType === "popup") {
      setPopupOpen(true);
      return;
    }
    if (link.href === "#top") {
      scrollPageToTopWeb();
      return;
    }
    if (actionType === "scroll" || link.href.startsWith("#")) {
      if (Platform.OS === "web" && typeof document !== "undefined") {
        const targetId = link.href.replace(/^#/, "");
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth" });
      }
      return;
    }
    if (link.href.startsWith("/") && !link.href.startsWith("//")) {
      navigateWithCurtain(router, link.href, element.name);
      return;
    }
    if (/^(tel:|mailto:)/i.test(link.href)) {
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.location.href = link.href;
      } else {
        Linking.openURL(link.href).catch(() => {});
      }
      return;
    }
    if (Platform.OS === "web" && typeof window !== "undefined") {
      if (link.newTab !== false) {
        window.open(link.href, "_blank", "noopener,noreferrer");
      } else {
        window.location.href = link.href;
      }
    } else {
      Linking.openURL(link.href).catch(() => {});
    }
  };

  const renderInner = () => {
    if (element.kind === "text") {
      if (isEditingText) return null;
      const fontEntry = resolveFontEntry(props.fontFamily);
      const fontSize = Number(props.fontSize ?? 18);
      const lineHeight = Number(props.lineHeight ?? 1.3) * fontSize;
      const letterSpacing = Number(props.letterSpacing ?? 0);
      const padL = Number(props.padL ?? 0);
      const padR = Number(props.padR ?? 0);
      const bgCol =
        typeof props.backgroundColor === "string"
          ? props.backgroundColor
          : undefined;
      const strokeColor =
        typeof props.strokeColor === "string" ? props.strokeColor : undefined;
      const strokeWidth = Number(props.strokeWidth ?? 0);
      const highlight = props.highlight as
        | {
            color?: string;
            padL?: number;
            padR?: number;
            padT?: number;
            padB?: number;
            radius?: number;
          }
        | undefined;
      const curvePct = Number(element.typography?.curveRadius ?? props.curve ?? 0);
      const vAlign =
        props.verticalAlign === "middle"
          ? "center"
          : props.verticalAlign === "bottom"
          ? "flex-end"
          : "flex-start";

      const tex = element.fx?.texture;
      const texUrl = resolveTextureUrl(tex?.source);
      const texOpacity = Math.min(1, Math.max(0, (tex?.opacity ?? 100) / 100));
      const texScale = Math.max(10, tex?.scale ?? 100);
      const texBgPos = `${50 + (tex?.offset?.x ?? 0)}% ${50 + (tex?.offset?.y ?? 0)}%`;
      const texBgSize =
        tex?.maintainRatio !== false
          ? `${texScale}% auto`
          : `${texScale}% ${texScale}%`;
      const baseTextColor = String(props.color ?? "#0F172A");

      if (Platform.OS === "web" && curvePct !== 0) {
        const w = Math.max(40, element.w);
        const h = Math.max(40, element.h);
        const midY = h / 2;
        const arcOffset = -(curvePct / 100) * (h * 0.7);
        const pathId = `txt-curve-${element.id}`;
        const texPatId = `txt-tex-${element.id}`;
        const d = `M 8 ${midY} Q ${w / 2} ${midY + arcOffset} ${w - 8} ${midY}`;
        const txtContent = props.uppercase
          ? String(props.text ?? "").toUpperCase()
          : String(props.text ?? "");
        return (
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${w} ${h}`}
            style={{ overflow: "visible", display: "block" }}
          >
            <defs>
              <path id={pathId} d={d} fill="none" />
              {texUrl && tex && (
                <pattern
                  id={texPatId}
                  patternUnits="objectBoundingBox"
                  patternContentUnits="objectBoundingBox"
                  width={texScale / 100}
                  height={texScale / 100}
                >
                  <image
                    href={texUrl}
                    x={(tex.offset?.x ?? 0) / 200}
                    y={(tex.offset?.y ?? 0) / 200}
                    width={texScale / 100}
                    height={texScale / 100}
                    preserveAspectRatio={
                      tex.maintainRatio !== false ? "xMidYMid slice" : "none"
                    }
                  />
                </pattern>
              )}
            </defs>
            <text
              fill={texUrl ? `url(#${texPatId})` : baseTextColor}
              fontFamily={fontEntry.cssFamily}
              fontSize={fontSize}
              fontWeight={String(props.fontWeight ?? "700")}
              fontStyle={props.italic ? "italic" : "normal"}
              letterSpacing={letterSpacing}
              textAnchor={
                props.align === "center"
                  ? "middle"
                  : props.align === "right"
                  ? "end"
                  : "start"
              }
            >
              <textPath
                href={`#${pathId}`}
                startOffset={
                  props.align === "center"
                    ? "50%"
                    : props.align === "right"
                    ? "100%"
                    : "0%"
                }
              >
                {txtContent}
              </textPath>
            </text>
          </svg>
        );
      }

      const textTextureStyles: Record<string, unknown> =
        Platform.OS === "web" && texUrl
          ? {
              backgroundImage:
                texOpacity < 1
                  ? `linear-gradient(${hexToRgba(baseTextColor, 1 - texOpacity)}, ${hexToRgba(baseTextColor, 1 - texOpacity)}), url("${texUrl}")`
                  : `url("${texUrl}")`,
              backgroundSize: texBgSize,
              backgroundPosition: texBgPos,
              backgroundRepeat: "repeat",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              WebkitTextFillColor: "transparent",
            }
          : {};

      const typo = element.typography;
      const effAlign = typo?.align ?? String(props.align ?? "left");
      const effFontSize = fontSize;
      const effLineHeight = typo?.lineHeight
        ? typo.lineHeight * effFontSize
        : lineHeight;
      const effLetterSpacing = typo?.letterSpacing ?? letterSpacing;
      const effWordSpacing = typo?.wordSpacing ?? 0;
      const effWeight = String(typo?.fontWeight ?? props.fontWeight ?? "700");
      const effItalic = typo ? typo.italic : Boolean(props.italic);
      const effUnderline = typo ? typo.underline : Boolean(props.underline);
      const effStrike = Boolean(props.strikethrough || typo?.strikethrough);
      const effTransform = typo?.textTransform ?? (props.uppercase ? "uppercase" : "none");
      const effStrokeW = typo?.strokeWidth ?? strokeWidth;
      const effStrokeCol = typo?.strokeColor ?? strokeColor;
      const effCurve = typo?.curveRadius ?? curvePct;
      const effDropCap = typo?.dropCap;

      const listMode = String(typo?.listStyle ?? props.listStyle ?? "none");
      const markerColor = String(props.listMarkerColor ?? baseTextColor);
      const textShadowStyle = String(props.textShadowStyle ?? "none");
      const textEffectPreset = String(props.textEffectPreset ?? "static");

      const LIST_GLYPHS: Record<string, string> = {
        bullet: "•",
        star: "★",
        arrow: "→",
        check: "✓",
        plus: "+",
        dash: "—",
        diamond: "◆",
      };

      let displayRawText = String(props.text ?? "");
      const hasCustomList = listMode !== "none";
      const listLines = hasCustomList ? displayRawText.split("\n") : null;

      let presetShadowCss = "";
      let presetColorOverride: string | undefined;
      let presetStrokeOverride: string | undefined;
      let presetGradientCss: string | undefined;

      if (textShadowStyle === "drop") {
        presetShadowCss = "0 4px 10px rgba(0,0,0,0.42)";
      } else if (textShadowStyle === "glow") {
        presetShadowCss = `0 0 12px ${hexToRgba(baseTextColor, 0.75)}, 0 0 26px ${hexToRgba(baseTextColor, 0.45)}`;
      } else if (textShadowStyle === "echo") {
        presetShadowCss = `4px 4px 0 ${hexToRgba(baseTextColor, 0.45)}, 8px 8px 0 ${hexToRgba(baseTextColor, 0.22)}`;
      } else if (textShadowStyle === "lift") {
        presetShadowCss = "0 12px 24px rgba(0,0,0,0.48)";
      } else if (textShadowStyle === "splice") {
        presetShadowCss = `4px 4px 0 ${hexToRgba("#E6007E", 0.85)}`;
        presetStrokeOverride = `1.5px ${baseTextColor}`;
        presetColorOverride = "transparent";
      } else if (textShadowStyle === "hollow") {
        presetStrokeOverride = `2px ${baseTextColor}`;
        presetColorOverride = "transparent";
      } else if (textShadowStyle === "outline") {
        presetStrokeOverride = `2px ${effStrokeCol ?? "#0F172A"}`;
      }

      if (textEffectPreset === "70s") {
        presetShadowCss = "3px 3px 0 #FF5500, 6px 6px 0 #E6007E, 9px 9px 0 #FFD100";
      } else if (textEffectPreset === "sci-fi") {
        presetShadowCss = "0 0 8px #38BDF8, 2px 0 0 #0EA5E9, -2px 0 0 #6366F1";
        presetStrokeOverride = "1px #E0F2FE";
      } else if (textEffectPreset === "screenprint") {
        presetShadowCss = `3px 3px 0 ${hexToRgba("#0038FF", 0.7)}, 5px 5px 0 ${hexToRgba("#FFD100", 0.85)}`;
      } else if (textEffectPreset === "neon") {
        presetShadowCss = `0 0 6px #FFFFFF, 0 0 14px ${baseTextColor}, 0 0 30px ${baseTextColor}`;
      } else if (textEffectPreset === "gradient") {
        presetGradientCss = `linear-gradient(135deg, ${baseTextColor}, ${typo?.gradientFill ?? "#E6007E"})`;
      }

      const extrudeShadowCss =
        Platform.OS === "web"
          ? buildExtrudeTextShadow(element.fx?.effects?.extrude, baseTextColor)
          : "";
      const combinedTextShadow = [
        presetShadowCss,
        extrudeShadowCss,
        shadowCss !== "none" ? shadowCss : "",
      ]
        .filter(Boolean)
        .join(", ");

      const hlOpacity = Number(
        (highlight as { opacity?: number } | undefined)?.opacity ?? 1
      );

      const textGradientStyle: Record<string, unknown> =
        Platform.OS === "web" && (typo?.gradientFill || presetGradientCss) && !texUrl
          ? {
              backgroundImage:
                presetGradientCss ??
                `linear-gradient(135deg, ${baseTextColor}, ${typo?.gradientFill})`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              WebkitTextFillColor: "transparent",
            }
          : {};

      const scriptStyle: Record<string, unknown> =
        typo?.scriptMode === "sup"
          ? { verticalAlign: "super", fontSize: Math.max(10, Math.round(effFontSize * 0.65)) }
          : typo?.scriptMode === "sub"
          ? { verticalAlign: "sub", fontSize: Math.max(10, Math.round(effFontSize * 0.65)) }
          : {};

      const dropCapFont =
        effDropCap?.fontFamily ? resolveFontEntry(effDropCap.fontFamily).cssFamily : fontEntry.cssFamily;
      const useDropCap =
        Platform.OS === "web" && Boolean(effDropCap?.enabled) && displayRawText.trim().length > 0 && effCurve === 0;
      const firstChar = useDropCap ? displayRawText.trimStart().slice(0, 1) : "";
      const restText = useDropCap ? displayRawText.trimStart().slice(1) : displayRawText;

      return (
        <View
          className="w-full h-full"
          style={{
            justifyContent: vAlign,
            overflow: props.overflow === "hidden" ? "hidden" : "visible",
            backgroundColor: bgCol,
            paddingLeft: padL,
            paddingRight: padR,
            borderRadius: bgCol ? 10 : undefined,
          }}
        >
          <View
            style={
              highlight
                ? {
                    alignSelf:
                      effAlign === "center"
                        ? "center"
                        : effAlign === "right"
                        ? "flex-end"
                        : "flex-start",
                    backgroundColor: hexToRgba(
                      highlight.color ?? "#3B82F6",
                      hlOpacity
                    ),
                    paddingLeft: highlight.padL ?? 8,
                    paddingRight: highlight.padR ?? 8,
                    paddingTop: highlight.padT ?? 4,
                    paddingBottom: highlight.padB ?? 4,
                    borderRadius: highlight.radius ?? 6,
                  }
                : undefined
            }
          >
            {listLines ? (
              <View style={{ gap: Math.max(2, Math.round(effFontSize * 0.18)) }}>
                {listLines.map((ln, idx) => {
                  const glyph =
                    listMode === "numbered"
                      ? `${idx + 1}.`
                      : LIST_GLYPHS[listMode] ?? "•";
                  return (
                    <View
                      key={idx}
                      style={{ flexDirection: "row", alignItems: "flex-start", gap: 6 }}
                    >
                      <Text
                        style={
                          Platform.OS === "web"
                            ? ({
                                fontFamily: fontEntry.cssFamily,
                                fontSize: effFontSize,
                                fontWeight: "900",
                                color: markerColor,
                                lineHeight: `${effLineHeight}px`,
                              } as unknown as TextStyle)
                            : {
                                fontSize: effFontSize,
                                fontWeight: "900",
                                color: markerColor,
                              }
                        }
                      >
                        {glyph}
                      </Text>
                      <Text
                        // @ts-expect-error dir="auto" supported on react-native-web DOM Text
                        dir="auto"
                        style={
                          Platform.OS === "web"
                            ? ({
                                flex: 1,
                                fontFamily: fontEntry.cssFamily,
                                fontSize: effFontSize,
                                fontWeight: effWeight,
                                fontStyle: effItalic ? "italic" : "normal",
                                color: presetColorOverride ?? baseTextColor,
                                textAlign: effAlign === "justify-all" ? "justify" : effAlign,
                                lineHeight: `${effLineHeight}px`,
                                letterSpacing: effLetterSpacing,
                                textShadow: combinedTextShadow || undefined,
                                WebkitTextStroke:
                                  presetStrokeOverride ??
                                  (effStrokeW > 0 && effStrokeCol
                                    ? `${effStrokeW}px ${effStrokeCol}`
                                    : undefined),
                              } as unknown as TextStyle)
                            : {
                                flex: 1,
                                fontSize: effFontSize,
                                color: baseTextColor,
                              }
                        }
                      >
                        {ln}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : useDropCap ? (
              <div
                dir="auto"
                style={{
                  fontFamily: fontEntry.cssFamily,
                  fontSize: effFontSize,
                  fontWeight: effWeight,
                  fontStyle: effItalic ? "italic" : "normal",
                  textTransform:
                    effTransform === "small-caps" ? "none" : (effTransform as CSSProperties["textTransform"]),
                  fontVariant: effTransform === "small-caps" ? "small-caps" : "normal",
                  textDecoration:
                    [effUnderline ? "underline" : "", effStrike ? "line-through" : ""]
                      .filter(Boolean)
                      .join(" ") || "none",
                  color: baseTextColor,
                  textAlign: effAlign === "justify-all" ? "justify" : (effAlign as CSSProperties["textAlign"]),
                  textAlignLast: effAlign === "justify-all" ? "justify" : undefined,
                  lineHeight: `${effLineHeight}px`,
                  letterSpacing: effLetterSpacing,
                  wordSpacing: effWordSpacing,
                  textShadow: combinedTextShadow || undefined,
                  WebkitTextStroke:
                    effStrokeW > 0 && effStrokeCol
                      ? `${effStrokeW}px ${effStrokeCol}`
                      : undefined,
                }}
              >
                <span
                  style={{
                    float: "left",
                    fontFamily: dropCapFont,
                    fontSize: Math.round(effFontSize * (effDropCap?.lines ?? 3) * 0.85),
                    lineHeight: 0.86,
                    fontWeight: 900,
                    color: effDropCap?.color ?? baseTextColor,
                    backgroundColor: effDropCap?.background,
                    padding: effDropCap?.padding ?? 4,
                    borderRadius: effDropCap?.borderRadius ?? 8,
                    marginRight: 8,
                    marginTop: 2,
                  }}
                >
                  {firstChar}
                </span>
                {restText}
              </div>
            ) : (
              <Text
                // @ts-expect-error dir="auto" supported on react-native-web DOM Text
                dir="auto"
                style={
                  Platform.OS === "web"
                    ? ({
                        fontFamily: fontEntry.cssFamily,
                        fontSize: effFontSize,
                        fontWeight: effWeight,
                        fontStyle: effItalic ? "italic" : "normal",
                        textTransform:
                          effTransform === "small-caps" ? "none" : effTransform,
                        fontVariant:
                          effTransform === "small-caps" ? "small-caps" : "normal",
                        textDecorationLine:
                          effUnderline && effStrike
                            ? "underline line-through"
                            : effUnderline
                            ? "underline"
                            : effStrike
                            ? "line-through"
                            : "none",
                        color: presetColorOverride ?? baseTextColor,
                        textAlign: effAlign === "justify-all" ? "justify" : effAlign,
                        textAlignLast: effAlign === "justify-all" ? "justify" : undefined,
                        lineHeight: `${effLineHeight}px`,
                        letterSpacing: effLetterSpacing,
                        wordSpacing: effWordSpacing,
                        textShadow: combinedTextShadow || undefined,
                        WebkitTextStroke:
                          presetStrokeOverride ??
                          (effStrokeW > 0 && effStrokeCol
                            ? `${effStrokeW}px ${effStrokeCol}`
                            : undefined),
                        ...scriptStyle,
                        ...textGradientStyle,
                        ...textTextureStyles,
                      } as unknown as TextStyle)
                    : {
                        fontSize: effFontSize,
                        color: baseTextColor,
                        textAlign: effAlign as TextStyle["textAlign"],
                        lineHeight: effLineHeight,
                      }
                }
              >
                {displayRawText}
              </Text>
            )}
          </View>
        </View>
      );
    }

    if (element.kind === "image") {
      const path = typeof props.path === "string" ? props.path : undefined;
      const builtin = getBuiltinAsset(props.builtinId);
      const uri = path ? getPublicAssetUrl(path) : builtin?.url;
      const focus = (props.focus as { x: number; y: number }) ?? {
        x: 50,
        y: 50,
      };
      const zoom = Number(props.zoom ?? 1);
      const radius = Number(props.radius ?? 0);
      const contentRotate = Number(props.contentRotate ?? 0);
      const scaleX = props.flipX ? -zoom : zoom;
      const scaleY = props.flipY ? -zoom : zoom;

      if (!uri) {
        return (
          <View
            className="w-full h-full items-center justify-center bg-slate-100 border border-slate-200"
            style={{ borderRadius: radius }}
          >
            <Text className="text-[11px] font-bold text-slate-400">
              No Image
            </Text>
          </View>
        );
      }

      return (
        <View
          className="w-full h-full overflow-hidden"
          style={
            Platform.OS === "web"
              ? ({
                  borderRadius: radius,
                  boxShadow: shadowCss,
                } as unknown as ViewStyle)
              : { borderRadius: radius }
          }
        >
          {Platform.OS === "web" ? (
            <img
              src={uri}
              alt={props.decorative ? "" : String(props.alt ?? "")}
              width={element.w}
              height={element.h}
              loading={element.y > 700 ? "lazy" : "eager"}
              decoding="async"
              draggable={false}
              style={{
                width: "100%",
                height: "100%",
                objectFit: props.fit === "contain" ? "contain" : "cover",
                objectPosition: `${focus.x}% ${focus.y}%`,
                transform: `scale(${scaleX}, ${scaleY}) rotate(${contentRotate}deg)`,
                display: "block",
                userSelect: "none",
                WebkitUserSelect: "none",
                WebkitTouchCallout: "none",
              } as React.CSSProperties}
            />
          ) : null}
        </View>
      );
    }

    if (element.kind === "shape") {
      const shapeKind = String(props.shape ?? "rect") as ShapeKind;
      if (Platform.OS === "web") {
        const texSrc = element.fx?.texture?.source;
        const texUrl = texSrc?.path
          ? getPublicAssetUrl(texSrc.path)
          : texSrc?.builtinId
          ? getBuiltinAsset(texSrc.builtinId)?.url
          : undefined;
        return (
          <div style={{ width: "100%", height: "100%", boxShadow: shadowCss }}>
            <ShapeSvg
              id={element.id}
              shape={shapeKind}
              props={props}
              fx={element.fx}
              textureUrl={texUrl}
            />
          </div>
        );
      }
      const radius =
        shapeKind === "ellipse" ? 9999 : Number(props.radius ?? 16);
      const stroke =
        typeof props.stroke === "string" ? props.stroke : undefined;
      const strokeWidth = Number(props.strokeWidth ?? 0);
      const fill = props.fill;

      let backgroundStyle: Record<string, unknown> = {};
      if (typeof fill === "string") {
        backgroundStyle = { backgroundColor: fill };
      } else if (fill && typeof fill === "object") {
        const g = fill as { from: string; to: string; angle: number };
        backgroundStyle = { backgroundColor: g.from };
      }

      if (shapeKind === "line") {
        return (
          <View className="w-full h-full justify-center">
            <View
              style={{
                width: "100%",
                height: Math.max(1, strokeWidth || 2),
                backgroundColor:
                  stroke || (typeof fill === "string" ? fill : "#0038FF"),
                borderRadius: 999,
              }}
            />
          </View>
        );
      }

      return (
        <View
          className="w-full h-full"
          style={{
            ...backgroundStyle,
            borderRadius: radius,
            borderWidth: strokeWidth,
            borderColor: stroke,
          }}
        />
      );
    }

    if (element.kind === "sticker") {
      const stk =
        STICKER_REGISTRY.find((s) => s.id === props.stickerId) ??
        STICKER_REGISTRY[0];
      const fillCol = String(props.color ?? "#3B82F6");
      const strokeCol =
        typeof props.stroke === "string" ? props.stroke : undefined;
      const strokeW = Number(props.strokeWidth ?? 0);
      const isGlassSticker = Boolean(stk.accentStops || stk.glassPresetId);
      const gradId = `stk-g-${element.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const glossId = `stk-gl-${element.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
      const stops = stk.accentStops ?? ["#FFFFFF", fillCol, fillCol];
      if (Platform.OS === "web") {
        return (
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 100 100"
            preserveAspectRatio="xMidYMid meet"
            style={{ display: "block", overflow: "visible" }}
          >
            {isGlassSticker && (
              <defs>
                <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={stops[0]} stopOpacity="0.65" />
                  <stop offset="50%" stopColor={stops[1]} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={stops[2]} stopOpacity="0.48" />
                </linearGradient>
                <radialGradient id={glossId} cx="32%" cy="28%" r="55%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
                  <stop offset="60%" stopColor="#FFFFFF" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </radialGradient>
              </defs>
            )}
            <path
              d={stk.d}
              fill={isGlassSticker ? `url(#${gradId})` : fillCol}
              stroke={
                isGlassSticker
                  ? "rgba(255,255,255,0.72)"
                  : strokeW > 0
                  ? strokeCol ?? "#0F172A"
                  : "none"
              }
              strokeWidth={isGlassSticker ? 1.8 : strokeW}
              vectorEffect="non-scaling-stroke"
            />
            {isGlassSticker && (
              <path
                d={stk.d}
                fill={`url(#${glossId})`}
                pointerEvents="none"
              />
            )}
          </svg>
        );
      }
      return null;
    }

    if (element.kind === "path") {
      if (Platform.OS !== "web") return null;
      const variant = props.variant === "bezier" ? "bezier" : "arrow";
      if (variant === "arrow") {
        const col = String(props.color ?? "#3B82F6");
        const thick = Math.max(1, Number(props.thickness ?? 4));
        const endHead = String(props.endHead ?? "triangle");
        const w = Math.max(40, element.w);
        const h = Math.max(20, element.h);
        const midY = h / 2;
        const headSz = Math.max(8, thick * 2.4);
        const lineEnd = endHead === "none" ? w - 4 : w - headSz - 2;
        return (
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${w} ${h}`}
            style={{ display: "block", overflow: "visible" }}
          >
            <line
              x1={4}
              y1={midY}
              x2={Math.max(8, lineEnd)}
              y2={midY}
              stroke={col}
              strokeWidth={thick}
              strokeLinecap="round"
            />
            {endHead === "triangle" && (
              <polygon
                points={`${w - 2},${midY} ${w - headSz - 4},${midY - headSz * 0.65} ${w - headSz - 4},${midY + headSz * 0.65}`}
                fill={col}
              />
            )}
            {endHead === "open" && (
              <polyline
                points={`${w - headSz - 4},${midY - headSz * 0.6} ${w - 3},${midY} ${w - headSz - 4},${midY + headSz * 0.6}`}
                fill="none"
                stroke={col}
                strokeWidth={thick}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {endHead === "circle" && (
              <circle cx={w - headSz * 0.6} cy={midY} r={headSz * 0.45} fill={col} />
            )}
            {endHead === "diamond" && (
              <polygon
                points={`${w - 2},${midY} ${w - headSz * 0.6},${midY - headSz * 0.5} ${w - headSz * 1.2},${midY} ${w - headSz * 0.6},${midY + headSz * 0.5}`}
                fill={col}
              />
            )}
            {endHead === "bar" && (
              <line
                x1={w - 4}
                y1={midY - headSz * 0.6}
                x2={w - 4}
                y2={midY + headSz * 0.6}
                stroke={col}
                strokeWidth={thick}
                strokeLinecap="round"
              />
            )}
          </svg>
        );
      }

      return (
        <TextOnPathRenderer
          element={element}
          mode={mode}
          isSelected={isSelected}
        />
      );
    }

    if (element.kind === "draw") {
      if (Platform.OS !== "web") return null;
      const strokes = Array.isArray(props.strokes)
        ? (props.strokes as {
            color?: string;
            width?: number;
            opacity?: number;
            points: { x: number; y: number }[];
          }[])
        : [];
      const defaultColor = String(props.color ?? "#22C55E");
      const defaultSize = Number(props.penSize ?? 6);
      const defaultOpacity =
        typeof props.opacity === "number"
          ? Math.max(0, Math.min(1, props.opacity))
          : 1;
      const glow = Boolean(props.glow);
      const w = Math.max(40, element.w);
      const h = Math.max(40, element.h);
      const renderStrokes =
        strokes.length > 0
          ? strokes
          : [
              {
                color: defaultColor,
                width: defaultSize,
                opacity: defaultOpacity,
                points: [
                  { x: Math.round(w * 0.12), y: Math.round(h * 0.62) },
                  { x: Math.round(w * 0.35), y: Math.round(h * 0.3) },
                  { x: Math.round(w * 0.62), y: Math.round(h * 0.7) },
                  { x: Math.round(w * 0.88), y: Math.round(h * 0.36) },
                ],
              },
            ];
      return (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          style={{
            display: "block",
            overflow: "visible",
            filter: glow ? `drop-shadow(0 0 8px ${defaultColor})` : undefined,
          }}
        >
          {renderStrokes.map((st, idx) => (
            <path
              key={idx}
              fill="none"
              stroke={st.color ?? defaultColor}
              strokeWidth={st.width ?? defaultSize}
              strokeOpacity={
                typeof st.opacity === "number" ? st.opacity : defaultOpacity
              }
              strokeLinecap="round"
              strokeLinejoin="round"
              d={buildSmoothStrokePath(st.points)}
            />
          ))}
        </svg>
      );
    }

    if (element.kind === "adjustment") {
      if (Platform.OS !== "web") return null;
      const b = Number(props.brightness ?? 100);
      const c = Number(props.contrast ?? 100);
      const s = Number(props.saturation ?? 100);
      const h = Number(props.hueRotate ?? 0);
      const bl = Number(props.blur ?? 0);
      const g = Number(props.grayscale ?? 0);
      const sp = Number(props.sepia ?? 0);
      const filter = [
        b !== 100 ? `brightness(${b}%)` : "",
        c !== 100 ? `contrast(${c}%)` : "",
        s !== 100 ? `saturate(${s}%)` : "",
        h !== 0 ? `hue-rotate(${h}deg)` : "",
        bl > 0 ? `blur(${bl}px)` : "",
        g > 0 ? `grayscale(${g}%)` : "",
        sp > 0 ? `sepia(${sp}%)` : "",
      ]
        .filter(Boolean)
        .join(" ");
      return (
        <div
          style={{
            width: "100%",
            height: "100%",
            backdropFilter: filter || "none",
            WebkitBackdropFilter: filter || "none",
            pointerEvents: "none",
            position: "relative",
            border:
              mode === "edit" && isSelected
                ? "1.5px dashed rgba(59,130,246,0.85)"
                : mode === "edit"
                ? "1px dotted rgba(148,163,184,0.45)"
                : undefined,
          }}
        >
          {mode === "edit" && (
            <div
              style={{
                position: "absolute",
                top: 6,
                left: 6,
                padding: "2px 6px",
                borderRadius: 6,
                backgroundColor: "rgba(15,23,42,0.78)",
                border: "1px solid rgba(96,165,250,0.5)",
                color: "#93C5FD",
                fontSize: 9,
                fontWeight: 900,
                letterSpacing: "0.05em",
              }}
            >
              ADJ
            </div>
          )}
        </div>
      );
    }

    // Smart element
    const smartType = String(props.type ?? "cta-button");
    const Comp = SMART_ELEMENT_REGISTRY[smartType];
    if (!Comp) return null;
    return <Comp props={props} mode={mode} proStyle={element.proStyle} />;
  };

  const fx = Platform.OS === "web" ? buildFxStyle(element) : null;
  const ps = element.proStyle;
  const elementIconCfg: ElementIconConfig | undefined =
    element.kind !== "smart" && ps?.icon && ps.icon.name !== "none"
      ? ps.icon
      : undefined;
  const ElementIconComp = getElementIconComponent(elementIconCfg?.name);
  const animTrigger = element.anim?.trigger ?? "on-scroll";
  const shouldPlayAnim =
    Platform.OS === "web" &&
    Boolean(element.anim && element.anim.type !== "none") &&
    (animTrigger !== "on-hover" || hovered);
  const animCss = shouldPlayAnim ? buildAnimationStyle(element.anim) : undefined;

  const proTransforms: string[] = [];
  if (element.rotation) proTransforms.push(`rotate(${element.rotation}deg)`);
  if (fx?.rotate3dTransform) proTransforms.push(fx.rotate3dTransform);
  if (ps?.rotate3d && (ps.rotate3d.x !== 0 || ps.rotate3d.y !== 0)) {
    proTransforms.push(
      `perspective(${ps.rotate3d.perspective ?? 800}px) rotateX(${ps.rotate3d.x}deg) rotateY(${ps.rotate3d.y}deg)`
    );
  }
  if (ps?.flipX || ps?.flipY) {
    proTransforms.push(`scale(${ps.flipX ? -1 : 1}, ${ps.flipY ? -1 : 1})`);
  }

  const combinedTransform =
    Platform.OS === "web" ? proTransforms.filter(Boolean).join(" ") || undefined : undefined;

  const proFilterParts: string[] = [];
  if (ps?.adjustments) {
    const a = ps.adjustments;
    if (a.brightness !== 100) proFilterParts.push(`brightness(${a.brightness}%)`);
    if (a.contrast !== 100) proFilterParts.push(`contrast(${a.contrast}%)`);
    if (a.saturation !== 100) proFilterParts.push(`saturate(${a.saturation}%)`);
    if (a.hue !== 0) proFilterParts.push(`hue-rotate(${a.hue}deg)`);
    if (a.warmth > 0) proFilterParts.push(`sepia(${Math.min(100, a.warmth)}%)`);
    if (a.blur > 0) proFilterParts.push(`blur(${a.blur}px)`);
  }
  const mergedFilter = [
    fx?.wrapperStyle?.filter ? String(fx.wrapperStyle.filter) : "",
    ...proFilterParts,
  ]
    .filter(Boolean)
    .join(" ");

  const proClipPath =
    ps?.clipMask && ps.clipMask !== "none"
      ? ps.clipMask === "circle"
        ? "circle(50% at 50% 50%)"
        : ps.clipMask === "squircle"
        ? "inset(0 round 22%)"
        : ps.clipMask === "rounded-rect"
        ? "inset(0 round 16px)"
        : ps.clipMask === "star"
        ? "polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)"
        : ps.clipMask === "hexagon"
        ? "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)"
        : ps.clipMask === "arch"
        ? "inset(0 round 999px 999px 0 0)"
        : "polygon(48% 4%, 76% 6%, 95% 26%, 94% 62%, 74% 92%, 42% 96%, 14% 78%, 5% 44%, 20% 14%)"
      : undefined;

  const hasProRadius = Boolean(
    ps?.borderRadius &&
      (ps.borderRadius.tl > 0 ||
        ps.borderRadius.tr > 0 ||
        ps.borderRadius.br > 0 ||
        ps.borderRadius.bl > 0)
  );
  const proRadiusCss =
    hasProRadius && ps?.borderRadius
      ? `${ps.borderRadius.tl}px ${ps.borderRadius.tr}px ${ps.borderRadius.br}px ${ps.borderRadius.bl}px`
      : undefined;

  const fallbackRadiusPx =
    element.kind === "image"
      ? Number(props.radius ?? props.borderRadius ?? 0)
      : element.kind === "shape"
      ? String(props.shape ?? "rect") === "ellipse" ||
        String(props.shape ?? "rect") === "circle"
        ? 9999
        : Number(props.borderRadius ?? props.radius ?? 0)
      : element.kind === "smart"
      ? props.type === "live-status"
        ? 999
        : props.type === "stat-counter" || props.type === "countdown-unit"
        ? Number(props.radius ?? 22)
        : Number(props.radius ?? 20)
      : element.kind === "text" && typeof props.backgroundColor === "string"
      ? 10
      : 0;

  const effectiveRadiusCss: string | number | undefined =
    proRadiusCss ?? (fallbackRadiusPx > 0 ? fallbackRadiusPx : undefined);

  const stkDef =
    element.kind === "sticker"
      ? STICKER_REGISTRY.find((s) => s.id === props.stickerId) ??
        STICKER_REGISTRY[0]
      : undefined;
  const stkClipId = `stk-clip-${element.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  let shapeAutoClip: string | undefined;
  if (element.kind === "shape" && !proClipPath && !fx?.wrapperStyle?.clipPath) {
    const sk = String(props.shape ?? "rect");
    if (sk === "circle" || sk === "ellipse") {
      shapeAutoClip = "ellipse(49% 49% at 50% 50%)";
    } else if (sk === "triangle") {
      shapeAutoClip = "polygon(50% 2%, 98% 98%, 2% 98%)";
    } else if (sk === "polygon") {
      const n = Math.max(3, Math.min(12, Math.round(Number(props.sides ?? 6))));
      const pts: string[] = [];
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        pts.push(
          `${(50 + 48 * Math.cos(a)).toFixed(2)}% ${(50 + 48 * Math.sin(a)).toFixed(2)}%`
        );
      }
      shapeAutoClip = `polygon(${pts.join(", ")})`;
    } else if (sk === "star") {
      const n = Math.max(3, Math.min(12, Math.round(Number(props.points ?? 5))));
      const inner = Number(props.innerRadius ?? 45) / 100;
      const pts: string[] = [];
      for (let i = 0; i < n * 2; i++) {
        const r = i % 2 === 0 ? 48 : 48 * inner;
        const a = (Math.PI * i) / n - Math.PI / 2;
        pts.push(
          `${(50 + r * Math.cos(a)).toFixed(2)}% ${(50 + r * Math.sin(a)).toFixed(2)}%`
        );
      }
      shapeAutoClip = `polygon(${pts.join(", ")})`;
    }
  }

  const resolvedMaskClipPath: string | undefined =
    proClipPath ??
    (fx?.wrapperStyle?.clipPath ? String(fx.wrapperStyle.clipPath) : undefined);

  const glassClipPath: string | undefined =
    resolvedMaskClipPath ??
    shapeAutoClip ??
    (stkDef ? `url(#${stkClipId})` : undefined);

  const needsStickerClipSvg =
    Platform.OS === "web" &&
    Boolean(stkDef) &&
    Boolean(fx?.glassStyle) &&
    !resolvedMaskClipPath;

  const stkAspect = element.w / Math.max(1, element.h);
  const stkScaleX = stkAspect > 1 ? 0.01 / stkAspect : 0.01;
  const stkScaleY = stkAspect < 1 ? 0.01 * stkAspect : 0.01;
  const stkTx = stkAspect > 1 ? (1 - 1 / stkAspect) / 2 : 0;
  const stkTy = stkAspect < 1 ? (1 - stkAspect) / 2 : 0;

  const hasProBg =
    element.kind !== "smart" &&
    Boolean(ps?.bgColor && ps.bgColor !== "transparent");
  const hasProBorder =
    element.kind !== "smart" &&
    Boolean(
      ps?.borderColor &&
        ps.borderColor !== "transparent" &&
        (ps.borderWidth ?? 0) > 0
    );
  const hasProPadding = Boolean(
    ps?.padding &&
      (ps.padding.top > 0 ||
        ps.padding.right > 0 ||
        ps.padding.bottom > 0 ||
        ps.padding.left > 0)
  );

  const shouldClipOuter = Boolean(
    resolvedMaskClipPath ||
      effectiveRadiusCss ||
      fx?.glassStyle ||
      ps?.adjustments?.blur ||
      hasProBg ||
      hasProBorder
  );

  const containerStyle: ViewStyle =
    Platform.OS === "web"
      ? ({
          position: "absolute",
          left: element.x,
          top: element.y,
          width: element.w,
          height: element.h,
          opacity: visOk ? element.opacity : 0.35,
          zIndex: element.z,
          transform: combinedTransform,
          transformOrigin: "center center",
          touchAction: mode === "edit" && isSelected ? "none" : undefined,
          userSelect: mode === "edit" ? "none" : undefined,
          WebkitUserSelect: mode === "edit" ? "none" : undefined,
          WebkitTouchCallout: mode === "edit" ? "none" : undefined,
          ...(ps?.margin
            ? {
                marginTop: ps.margin.top,
                marginRight: ps.margin.right,
                marginBottom: ps.margin.bottom,
                marginLeft: ps.margin.left,
              }
            : {}),
          ...(effectiveRadiusCss ? { borderRadius: effectiveRadiusCss } : {}),
          ...(ps?.blendMode && ps.blendMode !== "normal"
            ? { mixBlendMode: ps.blendMode }
            : {}),
          ...(resolvedMaskClipPath
            ? {
                clipPath: resolvedMaskClipPath,
                WebkitClipPath: resolvedMaskClipPath,
              }
            : {}),
          ...(fx?.wrapperStyle ?? {}),
          ...(mergedFilter ? { filter: mergedFilter } : {}),
          ...(animCss ?? {}),
        } as unknown as ViewStyle)
      : {
          position: "absolute",
          left: element.x,
          top: element.y,
          width: element.w,
          height: element.h,
          opacity: element.opacity,
          zIndex: element.z,
          transform: [{ rotate: `${element.rotation}deg` }],
        };

  const nonShapeTexOverlay =
    Platform.OS === "web" &&
    element.kind !== "text" &&
    element.kind !== "shape"
      ? buildTextureOverlayStyle(element.fx?.texture)
      : null;

  const proVignette = ps?.adjustments?.vignette ?? 0;

  const renderInnerWithIcon = () => {
    const padStyle: React.CSSProperties = hasProPadding && ps?.padding
      ? {
          paddingTop: ps.padding.top,
          paddingRight: ps.padding.right,
          paddingBottom: ps.padding.bottom,
          paddingLeft: ps.padding.left,
          boxSizing: "border-box",
        }
      : {};

    const flexStyle: React.CSSProperties =
      element.layout?.display === "flex"
        ? {
            display: "flex",
            flexDirection: element.layout.flexDirection ?? "column",
            justifyContent: element.layout.justifyContent ?? "flex-start",
            alignItems: element.layout.alignItems ?? "stretch",
            gap: element.layout.gap ?? 0,
            flexWrap: element.layout.flexWrap ?? "nowrap",
            ...(hasProPadding ? {} : { padding: element.layout.padding ?? 0 }),
          }
        : {};

    const iconNode =
      ElementIconComp && elementIconCfg ? (
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            pointerEvents: "none",
            ...(elementIconCfg.badgeBg
              ? {
                  backgroundColor: elementIconCfg.badgeBg,
                  padding: 6,
                  borderRadius: 10,
                }
              : {}),
          }}
        >
          <ElementIconComp
            size={elementIconCfg.size ?? 20}
            color={
              elementIconCfg.color ??
              (typeof props.color === "string" ? props.color : "#FFFFFF")
            }
          />
        </div>
      ) : null;

    if (
      iconNode &&
      element.kind === "text" &&
      elementIconCfg?.position !== "center"
    ) {
      return (
        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection:
              elementIconCfg?.position === "top"
                ? "column"
                : elementIconCfg?.position === "right"
                ? "row-reverse"
                : "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            ...padStyle,
          }}
        >
          {iconNode}
          <div style={{ flex: 1, minWidth: 0, height: "100%" }}>
            {renderInner()}
          </div>
        </div>
      );
    }

    return (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          ...padStyle,
          ...flexStyle,
        }}
      >
        {renderInner()}
        {iconNode && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems:
                elementIconCfg?.position === "top" ? "flex-start" : "center",
              justifyContent:
                elementIconCfg?.position === "left"
                  ? "flex-start"
                  : elementIconCfg?.position === "right"
                  ? "flex-end"
                  : "center",
              padding: elementIconCfg?.position === "center" ? 0 : 10,
              pointerEvents: "none",
              zIndex: 3,
            }}
          >
            {iconNode}
          </div>
        )}
      </div>
    );
  };

  const renderContent = () => (
    <>
      {needsStickerClipSvg && stkDef && (
        <svg
          width={0}
          height={0}
          aria-hidden="true"
          style={{
            position: "absolute",
            width: 0,
            height: 0,
            pointerEvents: "none",
          }}
        >
          <defs>
            <clipPath id={stkClipId} clipPathUnits="objectBoundingBox">
              <path
                d={stkDef.d}
                transform={`translate(${stkTx} ${stkTy}) scale(${stkScaleX} ${stkScaleY})`}
              />
            </clipPath>
          </defs>
        </svg>
      )}
      {fx?.underlays.map((u) => (
        <div key={u.key} style={u.style} />
      ))}
      {Platform.OS === "web" && fx?.glassStyle && (
        <div
          key="isolated-glass-layer"
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            isolation: "isolate",
            pointerEvents: "none",
            zIndex: 0,
            borderRadius: effectiveRadiusCss,
            clipPath: glassClipPath,
            WebkitClipPath: glassClipPath,
            ...fx.glassStyle,
          }}
        >
          {fx.glassOverlays?.map((o) => (
            <div key={o.key} style={o.style} />
          ))}
        </div>
      )}
      {Platform.OS === "web" && shouldClipOuter ? (
        <div
          style={{
            position: "relative",
            zIndex: 1,
            width: "100%",
            height: "100%",
            overflow: "hidden",
            isolation: "isolate",
            borderRadius: effectiveRadiusCss,
            clipPath: resolvedMaskClipPath,
            WebkitClipPath: resolvedMaskClipPath,
            ...(hasProBg ? { backgroundColor: ps?.bgColor } : {}),
            ...(hasProBorder
              ? {
                  border: `${ps?.borderWidth ?? 2}px solid ${ps?.borderColor}`,
                  boxSizing: "border-box",
                }
              : {}),
          }}
        >
          {renderInnerWithIcon()}
          {nonShapeTexOverlay && <div key="el-tex" style={nonShapeTexOverlay} />}
          {Platform.OS === "web" && proVignette > 0 && (
            <div
              key="pro-vig"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                borderRadius: "inherit",
                background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${(
                  (proVignette / 100) *
                  0.8
                ).toFixed(2)}) 100%)`,
              }}
            />
          )}
          {fx?.overlays.map((o) => (
            <div key={o.key} style={o.style} />
          ))}

        </div>
      ) : (
        <>
          {Platform.OS === "web" ? renderInnerWithIcon() : renderInner()}
          {nonShapeTexOverlay && <div key="el-tex" style={nonShapeTexOverlay} />}
          {Platform.OS === "web" && proVignette > 0 && (
            <div
              key="pro-vig"
              style={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                borderRadius: "inherit",
                background: `radial-gradient(circle, transparent 40%, rgba(0,0,0,${(
                  (proVignette / 100) *
                  0.8
                ).toFixed(2)}) 100%)`,
              }}
            />
          )}
          {fx?.overlays.map((o) => (
            <div key={o.key} style={o.style} />
          ))}
        </>
      )}
      {popupOpen && (
        <Modal
          visible={popupOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setPopupOpen(false)}
        >
          <Pressable
            onPress={() => setPopupOpen(false)}
            className="flex-1 items-center justify-center bg-slate-900/65 p-4"
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] rounded-3xl bg-white p-6 shadow-2xl"
            >
              <Text className="text-lg font-black text-[#0F172A]">
                {element.proStyle?.link?.popupTitle || element.name}
              </Text>
              <Text className="text-sm font-medium text-[#475569] mt-2 leading-5">
                {element.proStyle?.link?.popupBody || ""}
              </Text>
              <Pressable
                onPress={() => setPopupOpen(false)}
                className="mt-4 min-h-[42px] rounded-xl bg-[#0038FF] items-center justify-center"
              >
                <Text className="text-xs font-extrabold text-white">Close</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </>
  );

  if (mode === "edit") {
    const startLongPress = (clientX: number, clientY: number) => {
      if (element.locked) return;
      clearLongPress();
      longPressRef.current = {
        timer: setTimeout(() => {
          longPressRef.current.timer = null;
          longPressRef.current.fired = true;
          onSelect?.(element.id);
          onLongPress?.(element);
        }, 500),
        startX: clientX,
        startY: clientY,
        fired: false,
      };
    };

    const moveLongPress = (clientX: number, clientY: number) => {
      if (!longPressRef.current.timer) return;
      const dist = Math.hypot(
        clientX - longPressRef.current.startX,
        clientY - longPressRef.current.startY
      );
      if (dist > 6) clearLongPress();
    };

    const webHandlers: Record<string, unknown> =
      Platform.OS === "web"
        ? {
            onPointerDown: (e: { clientX?: number; clientY?: number }) => {
              startLongPress(e.clientX ?? 0, e.clientY ?? 0);
            },
            onPointerMove: (e: { clientX?: number; clientY?: number }) => {
              moveLongPress(e.clientX ?? 0, e.clientY ?? 0);
            },
            onPointerUp: clearLongPress,
            onPointerCancel: clearLongPress,
            onDoubleClick: (e: { stopPropagation: () => void }) => {
              e.stopPropagation();
              clearLongPress();
              if (!element.locked) onDoubleClick?.(element);
            },
          }
        : {};

    return (
      <View
        // @ts-expect-error react-native-web dataSet renders data-element-id
        dataSet={{ elementId: element.id }}
        pointerEvents="auto"
        style={containerStyle}
      >
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            if (longPressRef.current.fired) {
              longPressRef.current.fired = false;
              return;
            }
            if (element.locked) {
              onSelect?.(element.id);
              return;
            }
            const now = Date.now();
            if (isSelected && now - lastTapTsRef.current < 320) {
              lastTapTsRef.current = 0;
              onDoubleClick?.(element);
            } else {
              lastTapTsRef.current = now;
              onSelect?.(element.id);
            }
          }}
          {...webHandlers}
          className="w-full h-full"
        >
          {renderContent()}
        </Pressable>
        {Platform.OS === "web" && isSelected && element.locked && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              border: "1.5px dashed #F59E0B",
              boxShadow: "0 0 0 1px rgba(17, 24, 39, 0.55)",
              pointerEvents: "none",
              zIndex: 9995,
            }}
          />
        )}
      </View>
    );
  }

  return (
    <View
      // @ts-expect-error web hover event for tilt-3d-hover/on-hover animations
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      pointerEvents={isInteractiveLive ? "auto" : "none"}
      style={containerStyle}
    >
      {hasLink ? (
        <Pressable onPress={handleLinkPress} className="w-full h-full">
          {renderContent()}
        </Pressable>
      ) : (
        renderContent()
      )}
    </View>
  );
});

/**
 * Scales and renders an Artboard (mobile or desktop) with background and elements.
 * Shared identically between public live rendering and /editor edit mode.
 */
export const ArtboardView = React.memo(function ArtboardView({
  artboard,
  artboards,
  mode = "live",
  forcedBreakpoint,
  zoom,
  selectedElementId,
  editingElementId,
  showGrid = false,
  sectionId = "sec",
  onSelectElement,
  onDoubleClickElement,
  onLongPressElement,
  onBackgroundPress,
}: ArtboardViewProps) {
  const hostRef = useRef<View | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(() =>
    typeof window !== "undefined" ? window.innerWidth : 390
  );

  useEffect(() => {
    if (
      mode !== "live" ||
      Platform.OS !== "web" ||
      typeof ResizeObserver === "undefined"
    ) {
      return;
    }
    const node = hostRef.current as unknown as HTMLElement | null;
    if (!node) return;

    let rafId: number | null = null;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect?.width;
      if (!w || w <= 0) return;
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        setContainerWidth(w);
      });
    });
    ro.observe(node);
    if (node.clientWidth > 0) setContainerWidth(node.clientWidth);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [mode]);

  const activeArtboard = useMemo(() => {
    if (artboards) {
      if (forcedBreakpoint === "desktop" && artboards.desktop) {
        return artboards.desktop;
      }
      if (forcedBreakpoint === "mobile") {
        return artboards.mobile;
      }
      if (containerWidth >= 768 && artboards.desktop) {
        return artboards.desktop;
      }
      return artboards.mobile;
    }
    return artboard;
  }, [artboard, artboards, forcedBreakpoint, containerWidth]);

  const scale = useMemo(() => {
    if (!activeArtboard) return 1;
    if (mode === "edit") return zoom ?? 1;
    if (containerWidth <= 0) return 1;
    const isDesktopFallbackMobile =
      containerWidth >= 768 && Boolean(artboards && !artboards.desktop);
    const raw = containerWidth / activeArtboard.width;
    return isDesktopFallbackMobile ? Math.min(1.25, raw) : raw;
  }, [activeArtboard, artboards, containerWidth, mode, zoom]);

  const sortedElements = useMemo(() => {
    if (!activeArtboard) return [];
    return activeArtboard.elements
      .map((el, idx) => ({ el, idx }))
      .filter(({ el }) => !el.hidden)
      .sort((a, b) => a.el.z - b.el.z || a.idx - b.idx)
      .map(({ el }) => el);
  }, [activeArtboard]);

  if (!activeArtboard) return null;

  const bg = activeArtboard.background;
  const builtinBg = getBuiltinAsset(bg?.builtinId);
  const bgUrl = bg?.path ? getPublicAssetUrl(bg.path) : builtinBg?.url;
  const scaledW = activeArtboard.width * scale;
  const scaledH = activeArtboard.height * scale;

  const bgAdjust =
    Platform.OS === "web"
      ? buildAdjustStyle(bg?.fx?.adjust, `bg-${sectionId}`)
      : { filterChain: [], overlays: [], svgDefs: [], weight: 0 };

  const allSvgDefs =
    Platform.OS === "web"
      ? [
          ...bgAdjust.svgDefs,
          ...sortedElements.flatMap((el) => buildFxStyle(el).svgDefs),
        ]
      : [];
  const bgBlendMode = bg?.fx?.blend?.mode;
  const bgColorStr = bg?.color;
  const isBgGradient = Boolean(bgColorStr && bgColorStr.includes("gradient"));
  const bgOpacity = bg?.opacity ?? 1;
  const bgFilterCss =
    bgAdjust.filterChain.length > 0 ? bgAdjust.filterChain.join(" ") : undefined;
  const bgTexOverlay =
    Platform.OS === "web" ? buildTextureOverlayStyle(bg?.fx?.texture) : null;

  return (
    <View
      ref={hostRef}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && mode === "live") setContainerWidth(w);
      }}
      className={mode === "live" ? "w-full items-center overflow-hidden" : "overflow-hidden"}
      style={{
        height: scaledH,
        width: mode === "live" ? "100%" : scaledW,
      }}
    >
      <View
        style={{
          width: scaledW,
          height: scaledH,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Pressable
          onPress={() => {
            if (mode === "edit") onBackgroundPress?.();
          }}
          disabled={mode !== "edit"}
          style={
            Platform.OS === "web"
              ? ({
                  width: activeArtboard.width,
                  height: activeArtboard.height,
                  transform: `scale(${scale})`,
                  transformOrigin: "top left",
                  position: "relative",
                  overflow: "hidden",
                  isolation: "isolate",
                  backgroundColor: "transparent",
                } as unknown as ViewStyle)
              : {
                  width: activeArtboard.width,
                  height: activeArtboard.height,
                  position: "relative",
                  overflow: "hidden",
                  backgroundColor: !isBgGradient ? bgColorStr ?? "transparent" : "transparent",
                }
          }
        >
          {Platform.OS === "web" && <FxDefs defs={allSvgDefs} />}

          {/* Background color / gradient + image layer with live Adjust & Blend */}
          {Platform.OS === "web" && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 0,
                pointerEvents: "none",
                backgroundColor: !isBgGradient
                  ? bgColorStr ?? "transparent"
                  : undefined,
                backgroundImage: isBgGradient ? bgColorStr : undefined,
                opacity: bgOpacity,
                filter: !bgUrl ? bgFilterCss : undefined,
                mixBlendMode:
                  !bgUrl && bgBlendMode && bgBlendMode !== "normal"
                    ? bgBlendMode
                    : undefined,
              }}
            >
              {bgUrl && (
                <img
                  src={bgUrl}
                  alt=""
                  decoding="async"
                  draggable={false}
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: bg?.fit === "contain" ? "contain" : "cover",
                    objectPosition: `${bg?.position?.x ?? 50}% ${bg?.position?.y ?? 50}%`,
                    filter: bgFilterCss,
                    mixBlendMode:
                      bgBlendMode && bgBlendMode !== "normal"
                        ? bgBlendMode
                        : undefined,
                    pointerEvents: "none",
                    userSelect: "none",
                  }}
                />
              )}
              {bgAdjust.overlays.map((ov) => (
                <div key={ov.key} style={ov.style} />
              ))}
              {bgTexOverlay && <div style={bgTexOverlay} />}
            </div>
          )}

          {bg?.overlay && (
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 0,
                backgroundColor: bg.overlay.color,
                opacity: bg.overlay.opacity,
              }}
            />
          )}

          {Platform.OS === "web" && <style>{ANIMATION_KEYFRAMES_CSS}</style>}
          {sortedElements.map((el) => (
            <ArtboardElementItem
              key={el.id}
              element={el}
              mode={mode}
              isSelected={selectedElementId === el.id}
              isEditingText={editingElementId === el.id}
              isDesktopViewport={activeArtboard.width >= 768}
              onSelect={onSelectElement}
              onDoubleClick={onDoubleClickElement}
              onLongPress={onLongPressElement}
            />
          ))}

          {Platform.OS === "web" &&
            mode === "edit" &&
            (showGrid || activeArtboard.gridConfig?.enabled) && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  pointerEvents: "none",
                  zIndex: 9990,
                  backgroundImage: `linear-gradient(to right, rgba(59,130,246,${
                    activeArtboard.gridConfig?.opacity ?? 0.14
                  }) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,${
                    activeArtboard.gridConfig?.opacity ?? 0.14
                  }) 1px, transparent 1px)`,
                  backgroundSize: `${activeArtboard.gridConfig?.size ?? 16}px ${
                    activeArtboard.gridConfig?.size ?? 16
                  }px`,
                }}
              />
            )}

          {Platform.OS === "web" &&
            mode === "edit" &&
            activeArtboard.guides?.v?.map((vx, i) => (
              <div
                key={`gv-${i}`}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: vx,
                  width: 1,
                  borderLeft: "1px dashed #3B82F6",
                  pointerEvents: "none",
                  zIndex: 9991,
                }}
              />
            ))}

          {Platform.OS === "web" &&
            mode === "edit" &&
            activeArtboard.guides?.h?.map((hy, i) => (
              <div
                key={`gh-${i}`}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: hy,
                  height: 1,
                  borderTop: "1px dashed #3B82F6",
                  pointerEvents: "none",
                  zIndex: 9991,
                }}
              />
            ))}
        </Pressable>
      </View>
    </View>
  );
});
