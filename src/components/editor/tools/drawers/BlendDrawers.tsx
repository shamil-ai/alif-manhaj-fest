import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { BLEND_MODE_GROUPS } from "@/components/site/fx/buildFxStyle";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import type { ArtboardBackground, BlendMode, Effects, Fx } from "@/lib/siteEditor/types";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

function updateElementFx(
  ctx: DrawerProps["ctx"],
  label: string,
  updater: (fx: Fx) => Fx,
  coalesceKey?: string
) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return;
  ctx.commit(
    label,
    (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        fx: updater(cur.fx ?? {}),
      })),
    coalesceKey
  );
}

function previewEffects(
  ctx: DrawerProps["ctx"],
  patch: Partial<Effects>
) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return;
  ctx.preview((d) =>
    updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
      ...cur,
      fx: {
        ...(cur.fx ?? {}),
        effects: { ...(cur.fx?.effects ?? {}), ...patch },
      },
    }))
  );
}

function updateEffects(
  ctx: DrawerProps["ctx"],
  label: string,
  patch: Partial<Effects>,
  coalesceKey?: string
) {
  updateElementFx(
    ctx,
    label,
    (fx) => ({
      ...fx,
      effects: { ...(fx.effects ?? {}), ...patch },
    }),
    coalesceKey
  );
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const c = hex.replace("#", "").trim();
  if (c.length === 3) {
    return [
      parseInt(c[0] + c[0], 16),
      parseInt(c[1] + c[1], 16),
      parseInt(c[2] + c[2], 16),
    ];
  }
  if (c.length === 6) {
    return [
      parseInt(c.slice(0, 2), 16),
      parseInt(c.slice(2, 4), 16),
      parseInt(c.slice(4, 6), 16),
    ];
  }
  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

async function sampleBackgroundDominantColor(
  bg: ArtboardBackground | undefined
): Promise<string> {
  const fallback = bg?.color && bg.color.startsWith("#") ? bg.color : "#3B82F6";

  // 1. If image background exists, try offscreen canvas sampling
  const imgUrl = bg?.path
    ? (resolveUnifiedAssetUrl(bg.path) ?? "")
    : getBuiltinAsset(bg?.builtinId)?.url;

  if (imgUrl && typeof document !== "undefined") {
    try {
      const sampled = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = 16;
            canvas.height = 16;
            const c2d = canvas.getContext("2d");
            if (!c2d) return reject(new Error("no 2d"));
            c2d.drawImage(img, 0, 0, 16, 16);
            const data = c2d.getImageData(0, 0, 16, 16).data;
            let r = 0;
            let g = 0;
            let b = 0;
            let count = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3] > 20) {
                r += data[i];
                g += data[i + 1];
                b += data[i + 2];
                count++;
              }
            }
            if (count === 0) return resolve(fallback);
            resolve(rgbToHex(r / count, g / count, b / count));
          } catch (e) {
            reject(e);
          }
        };
        img.onerror = () => reject(new Error("img load failed"));
        img.src = imgUrl;
      });
      return sampled;
    } catch {
      // Blocked by CORS or load error -> fall back to color/gradient math
    }
  }

  // 2. Gradient string evaluation (average hex stops)
  if (bg?.color && bg.color.includes("gradient")) {
    const matches = bg.color.match(/#[0-9a-fA-F]{3,6}/g);
    if (matches && matches.length > 0) {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (const m of matches) {
        const rgb = parseHexToRgb(m);
        if (rgb) {
          r += rgb[0];
          g += rgb[1];
          b += rgb[2];
          n++;
        }
      }
      if (n > 0) return rgbToHex(r / n, g / n, b / n);
    }
  }

  return fallback;
}

export function BlendModeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const [target, setTarget] = useState<"element" | "bg">(
    el ? "element" : "bg"
  );

  const effectiveTarget = el ? target : "bg";
  const currentMode: BlendMode =
    effectiveTarget === "element"
      ? el?.fx?.blend?.mode ?? "normal"
      : ab?.background?.fx?.blend?.mode ?? "normal";

  const opacityPct = el ? Math.round((el.opacity ?? 1) * 100) : 100;

  const setMode = (mode: BlendMode) => {
    if (effectiveTarget === "element" && el) {
      updateElementFx(ctx, "Change blend mode", (fx) => ({
        ...fx,
        blend: { mode },
      }));
    } else if (sec && sec.kind === "artboard") {
      ctx.commit("Change background blend", (d) =>
        updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
          ...cur,
          background: {
            ...cur.background,
            fx: { ...(cur.background?.fx ?? {}), blend: { mode } },
          },
        }))
      );
    }
  };

  return (
    <View className="gap-3">
      {el && (
        <View className="flex-row gap-2">
          <DrawerPillButton
            label="Element"
            active={effectiveTarget === "element"}
            onPress={() => setTarget("element")}
          />
          <DrawerPillButton
            label="Page BG"
            active={effectiveTarget === "bg"}
            onPress={() => setTarget("bg")}
          />
        </View>
      )}

      {effectiveTarget === "element" && el && (
        <DrawerStepper
          label="Blend Opacity"
          value={opacityPct}
          min={0}
          max={100}
          step={5}
          unit="%"
          onChange={(nextPct) =>
            ctx.preview((d) =>
              updateElementInDoc(d, sec!.id, ctx.breakpoint, el.id, (cur) => ({
                ...cur,
                opacity: nextPct / 100,
              }))
            )
          }
          onChangeEnd={(nextPct) =>
            ctx.commit(
              "Change blend opacity",
              (d) =>
                updateElementInDoc(d, sec!.id, ctx.breakpoint, el.id, (cur) => ({
                  ...cur,
                  opacity: nextPct / 100,
                })),
              `blend_op_${el.id}`
            )
          }
        />
      )}

      {BLEND_MODE_GROUPS.map((grp) => (
        <View key={grp.group} className="gap-1.5">
          <DrawerSectionLabel>{grp.group}</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {grp.modes.map((m) => {
              const active = currentMode === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setMode(m.id)}
                  accessibilityLabel={`Blend mode ${m.label}`}
                  className={`min-h-[44px] flex-row items-center gap-2 px-2.5 py-1.5 rounded-xl border ${
                    active
                      ? "border-[#FFFFFF] bg-[#FFFFFF]"
                      : "border-[#262626] bg-[#121212]"
                  }`}
                >
                  {/* Live composite thumbnail */}
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      position: "relative",
                      overflow: "hidden",
                      isolation: "isolate",
                      background:
                        "linear-gradient(135deg, #3B82F6 0%, #EC4899 50%, #F59E0B 100%)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 4,
                        borderRadius: 4,
                        backgroundColor: "#E5E7EB",
                        mixBlendMode: m.id,
                      }}
                    />
                  </div>
                  <Text
                    className={`text-xs font-bold ${
                      active ? "text-[#000000]" : "text-[#FFFFFF]"
                    }`}
                  >
                    {m?.label ?? ""}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export function EdgeFeatherDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const feather = el.fx?.effects?.edgeFeather ?? 0;

  return (
    <View className="gap-3">
      <DrawerStepper
        label="Edge Feather"
        value={feather}
        min={0}
        max={50}
        step={2}
        unit="px"
        onChange={(edgeFeather) => previewEffects(ctx, { edgeFeather })}
        onChangeEnd={(edgeFeather) =>
          updateEffects(ctx, "Edge feather", { edgeFeather }, `ef_${el.id}`)
        }
      />
      <View className="flex-row gap-2">
        {[0, 8, 16, 32].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}px`}
            active={feather === v}
            onPress={() => updateEffects(ctx, "Edge feather", { edgeFeather: v })}
          />
        ))}
      </View>
    </View>
  );
}

export function ColorMatchDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const ab = ctx.activeArtboard;
  if (!el || !ab) return null;

  const cm = el.fx?.effects?.colorMatch ?? {
    enabled: false,
    intensity: 40,
    sampled: undefined,
  };

  const handleSample = async (enableAfter = true) => {
    const sampled = await sampleBackgroundDominantColor(ab.background);
    updateEffects(ctx, "Color match", {
      colorMatch: {
        enabled: enableAfter ? true : cm.enabled,
        intensity: cm.intensity || 40,
        sampled,
      },
    });
    ctx.onShowToast(`Sampled ${sampled}`);
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <DrawerPillButton
          label={cm.enabled ? "Color Match: ON" : "Color Match: OFF"}
          active={cm.enabled}
          onPress={() => {
            if (!cm.enabled && !cm.sampled) {
              void handleSample(true);
            } else {
              updateEffects(ctx, "Toggle color match", {
                colorMatch: { ...cm, enabled: !cm.enabled },
              });
            }
          }}
        />
        <DrawerPillButton
          label="Re-sample"
          onPress={() => void handleSample(true)}
        />
      </View>
      {cm.sampled ? (
        <View className="flex-row items-center gap-2">
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: 6,
              backgroundColor: cm.sampled,
              border: "1px solid #262B36",
            }}
          />
          <Text className="text-xs font-bold text-[#9AA3B2]">
            Sampled: {cm.sampled}
          </Text>
        </View>
      ) : null}
      <DrawerStepper
        label="Intensity"
        value={cm.intensity}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(intensity) =>
          previewEffects(ctx, { colorMatch: { ...cm, intensity } })
        }
        onChangeEnd={(intensity) =>
          updateEffects(
            ctx,
            "Color match intensity",
            { colorMatch: { ...cm, intensity } },
            `cm_${el.id}`
          )
        }
      />
    </View>
  );
}

export function ContactShadowDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;

  const cs = el.fx?.effects?.contactShadow ?? {
    enabled: false,
    distance: 8,
    softness: 14,
    opacity: 45,
    angle: 90,
  };

  const previewCs = (patch: Partial<typeof cs>) =>
    previewEffects(ctx, { contactShadow: { ...cs, ...patch } });

  const patchCs = (patch: Partial<typeof cs>, key?: string) =>
    updateEffects(
      ctx,
      "Contact shadow",
      { contactShadow: { ...cs, ...patch } },
      key
    );

  return (
    <View className="gap-3">
      <DrawerPillButton
        label={cs.enabled ? "Contact Shadow: ON" : "Contact Shadow: OFF"}
        active={cs.enabled}
        onPress={() => patchCs({ enabled: !cs.enabled })}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Distance"
            value={cs.distance}
            min={0}
            max={40}
            step={2}
            unit="px"
            onChange={(distance) => previewCs({ distance })}
            onChangeEnd={(distance) => patchCs({ distance }, `csd_${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Softness"
            value={cs.softness}
            min={0}
            max={40}
            step={2}
            unit="px"
            onChange={(softness) => previewCs({ softness })}
            onChangeEnd={(softness) => patchCs({ softness }, `css_${el.id}`)}
          />
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Opacity"
            value={cs.opacity}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(opacity) => previewCs({ opacity })}
            onChangeEnd={(opacity) => patchCs({ opacity }, `cso_${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Angle"
            value={cs.angle}
            min={0}
            max={360}
            step={15}
            unit="°"
            onChange={(angle) => previewCs({ angle })}
            onChangeEnd={(angle) => patchCs({ angle }, `csa_${el.id}`)}
          />
        </View>
      </View>
    </View>
  );
}

export function RimLightDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;

  const rl = el.fx?.effects?.rimLight ?? {
    enabled: false,
    color: "#FFFFFF",
    size: 8,
    opacity: 70,
    angle: 45,
  };

  const previewRl = (patch: Partial<typeof rl>) =>
    previewEffects(ctx, { rimLight: { ...rl, ...patch } });

  const patchRl = (patch: Partial<typeof rl>, key?: string) =>
    updateEffects(
      ctx,
      "Rim light",
      { rimLight: { ...rl, ...patch } },
      key
    );

  return (
    <View className="gap-3">
      <DrawerPillButton
        label={rl.enabled ? "Rim Light: ON" : "Rim Light: OFF"}
        active={rl.enabled}
        onPress={() => patchRl({ enabled: !rl.enabled })}
      />
      <ColorPickerField
        label="Rim Color"
        value={rl.color}
        onChange={(color) => patchRl({ color }, `rlc_${el.id}`)}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Size"
            value={rl.size}
            min={1}
            max={40}
            step={2}
            unit="px"
            onChange={(size) => previewRl({ size })}
            onChangeEnd={(size) => patchRl({ size }, `rls_${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Opacity"
            value={rl.opacity}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(opacity) => previewRl({ opacity })}
            onChangeEnd={(opacity) => patchRl({ opacity }, `rlo_${el.id}`)}
          />
        </View>
      </View>
      <DrawerStepper
        label="Angle"
        value={rl.angle}
        min={0}
        max={360}
        step={15}
        unit="°"
        onChange={(angle) => previewRl({ angle })}
        onChangeEnd={(angle) => patchRl({ angle }, `rla_${el.id}`)}
      />
    </View>
  );
}
