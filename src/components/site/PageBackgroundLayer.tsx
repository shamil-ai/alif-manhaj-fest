import React, { useEffect, useState } from "react";
import { Platform, View, type ViewStyle } from "react-native";
import {
  buildAdjustStyle,
  buildTextureOverlayStyle,
  resolveTextureUrl,
} from "@/components/site/fx/buildFxStyle";
import { FxDefs } from "@/components/site/fx/FxDefs";
import type { ArtboardBackground } from "@/lib/siteEditor/types";

function toLocalEditorFallback(url?: string): string | undefined {
  if (!url) return undefined;
  const match = url.match(/\/public\/(assets\/editor\/[^?#]+)/i);
  if (match) return `/${match[1]}`;
  return undefined;
}

export const PageBackgroundLayer = React.memo(function PageBackgroundLayer({
  background,
  scopeId,
  fallbackColor = "transparent",
  fallbackImageUrl,
  isEditorStage = false,
}: {
  background?: ArtboardBackground & { scroll?: "normal" | "fixed" };
  scopeId: string;
  fallbackColor?: string;
  fallbackImageUrl?: string;
  isEditorStage?: boolean;
}) {
  if (Platform.OS !== "web") return null;

  const hasExplicitColor = Boolean(
    background?.color && background.color !== "transparent"
  );
  const explicitUrl = resolveTextureUrl({
    path: background?.path,
    builtinId: background?.builtinId,
  });
  const primaryBgUrl =
    explicitUrl ??
    (!hasExplicitColor && !background?.path && !background?.builtinId
      ? fallbackImageUrl
      : undefined);

  const [activeBgUrl, setActiveBgUrl] = useState<string | undefined>(primaryBgUrl);
  useEffect(() => {
    setActiveBgUrl(primaryBgUrl);
  }, [primaryBgUrl]);

  const bgUrl = activeBgUrl;
  const colorStr = background?.color;
  const isGrad = Boolean(colorStr && colorStr.includes("gradient"));
  const bgAdjust = buildAdjustStyle(background?.fx?.adjust, scopeId);
  const bgFilter =
    bgAdjust.filterChain.length > 0
      ? bgAdjust.filterChain.join(" ")
      : undefined;
  const bgBlend = background?.fx?.blend?.mode;
  const texStyle = buildTextureOverlayStyle(background?.fx?.texture);
  const hasAny =
    Boolean(colorStr) ||
    Boolean(bgUrl) ||
    Boolean(background?.overlay) ||
    Boolean(background?.fx) ||
    Boolean(texStyle);

  if (!hasAny && fallbackColor === "transparent") return null;

  const handleImgError = () => {
    const localMirror = toLocalEditorFallback(bgUrl);
    if (localMirror && localMirror !== bgUrl) {
      setActiveBgUrl(localMirror);
      return;
    }
    if (fallbackImageUrl && bgUrl !== fallbackImageUrl) {
      setActiveBgUrl(fallbackImageUrl);
      return;
    }
    setActiveBgUrl(undefined);
  };

  return (
    <View
      pointerEvents="none"
      style={
        {
          position:
            !isEditorStage && background?.scroll === "fixed"
              ? "fixed"
              : "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          inset: 0,
          zIndex: 0,
          overflow: "hidden",
          pointerEvents: "none",
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          backgroundAttachment: isEditorStage ? "local" : undefined,
          transform: "translateZ(0)",
          willChange: "auto",
          backgroundColor: !isGrad ? colorStr ?? fallbackColor : fallbackColor,
          backgroundImage: isGrad ? colorStr : undefined,
          opacity: background?.opacity ?? 1,
          filter: !bgUrl ? bgFilter : undefined,
          mixBlendMode:
            !bgUrl && bgBlend && bgBlend !== "normal" ? bgBlend : undefined,
        } as unknown as ViewStyle
      }
    >
      <FxDefs defs={bgAdjust.svgDefs} />
      {bgUrl && (background?.fit as string) === "tile" ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url("${bgUrl}")`,
            backgroundRepeat: "repeat-y",
            backgroundSize: "100% auto",
            backgroundPosition: `${background?.position?.x ?? 50}% top`,
            filter: bgFilter,
            mixBlendMode:
              bgBlend && bgBlend !== "normal" ? bgBlend : undefined,
            pointerEvents: "none",
          }}
        />
      ) : (
        bgUrl && (
          <img
            src={bgUrl}
            alt=""
            loading="eager"
            decoding="async"
            draggable={false}
            onError={handleImgError}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: background?.fit === "contain" ? "contain" : "cover",
              objectPosition: `${background?.position?.x ?? 50}% ${background?.position?.y ?? 50}%`,
              filter: bgFilter,
              mixBlendMode:
                bgBlend && bgBlend !== "normal" ? bgBlend : undefined,
              display: "block",
              pointerEvents: "none",
              touchAction: "none",
              userSelect: "none",
              WebkitUserSelect: "none",
              WebkitTouchCallout: "none",
              transform: "translateZ(0)",
              willChange: "auto",
            }}
          />
        )
      )}
      {bgAdjust.overlays.map((ov) => (
        <div key={ov.key} style={ov.style} />
      ))}
      {texStyle && <div style={texStyle} />}
      {background?.overlay && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: background.overlay.color,
            opacity: background.overlay.opacity,
          }}
        />
      )}
    </View>
  );
});
