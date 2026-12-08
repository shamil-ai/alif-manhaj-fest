import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import { getEditorIcon } from "@/components/editor/editorIcons";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  VISUAL_EFFECT_PRESETS,
  type VisualPresetDef,
} from "@/components/site/fx/VisualEffectsEngine";
import type { GlassEffectConfig } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  TouchSlider,
} from "./DrawerPrimitives";

const DEFAULT_GLASS: GlassEffectConfig = {
  enabled: false,
  backdropCard: false,
  blur: 16,
  transparency: 24,
  bevelShine: 70,
  depth3d: 55,
  glareAngle: 135,
  glareIntensity: 45,
  refraction: 0,
  prismEdge: 25,
  tintColor: "#FFFFFF",
  causticShadow: 35,
  frostedNoise: 0,
};

const subTabMemory = new Map<string, "presets" | "glass">();

export function VisualEffectsDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const initialSubTab: "presets" | "glass" = el
    ? subTabMemory.get(el.id) ??
      (el.fx?.glass?.enabled && !el.fx?.preset3dId ? "glass" : "presets")
    : "presets";
  const [tab, setTabState] = useState<"presets" | "glass">(initialSubTab);

  if (!el || !sec) return null;

  const GlassIcon = getEditorIcon("fx.glass");
  const PresetsIcon = getEditorIcon("fx.presets3d");
  const ResetIcon = getEditorIcon("img.resetCrop");
  const CardBoxIcon = getEditorIcon("el.addRect");

  const setTab = (next: "presets" | "glass") => {
    subTabMemory.set(el.id, next);
    setTabState(next);
  };

  const activePresetId = el.fx?.preset3dId;
  const glass: GlassEffectConfig = {
    ...DEFAULT_GLASS,
    ...(el.fx?.glass ?? {}),
  };

  const applyPreset = (preset: VisualPresetDef) => {
    ctx.commit(`Apply preset: ${preset.label}`, (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
        const keepCard = Boolean(cur.fx?.glass?.backdropCard);
        return {
          ...cur,
          fx: {
            ...(cur.fx ?? {}),
            preset3dId: preset.id,
            ...(preset.glass
              ? {
                  glass: {
                    ...DEFAULT_GLASS,
                    ...preset.glass,
                    enabled: true,
                    backdropCard: keepCard,
                  },
                }
              : { glass: undefined }),
            ...(preset.effects
              ? { effects: { ...(cur.fx?.effects ?? {}), ...preset.effects } }
              : {}),
          },
        };
      })
    );
  };

  const buildGlassUpdater =
    (patch: Partial<GlassEffectConfig>, autoEnable = true) =>
    (d: typeof ctx.doc) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        fx: {
          ...(cur.fx ?? {}),
          glass: {
            ...DEFAULT_GLASS,
            ...(cur.fx?.glass ?? {}),
            ...(autoEnable ? { enabled: true } : {}),
            ...patch,
          },
        },
      }));

  const previewGlass = (patch: Partial<GlassEffectConfig>) => {
    ctx.preview(buildGlassUpdater(patch, true));
  };

  const patchGlass = (
    patch: Partial<GlassEffectConfig>,
    key?: string,
    autoEnable = true
  ) => {
    ctx.commit("Edit glass effect", buildGlassUpdater(patch, autoEnable), key);
  };

  const resetAllEffects = () => {
    ctx.commit("Clear 3D & Glass FX", (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        fx: cur.fx
          ? {
              ...cur.fx,
              preset3dId: undefined,
              glass: undefined,
            }
          : undefined,
      }))
    );
  };

  const isSmart = el.kind === "smart";

  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-2">
        <DrawerPillButton
          label="20 Presets"
          icon={PresetsIcon}
          active={tab === "presets"}
          onPress={() => setTab("presets")}
        />
        <DrawerPillButton
          label="Glass Sliders"
          icon={GlassIcon}
          active={tab === "glass"}
          onPress={() => setTab("glass")}
        />
        <View className="ml-auto">
          <DrawerPillButton
            label="Reset"
            icon={ResetIcon}
            danger
            onPress={resetAllEffects}
          />
        </View>
      </View>

      {/* Object Effect vs Optional Glass Card Behind (Box) Toggle */}
      {!isSmart && (
        <View className="rounded-xl border border-[#262626] bg-[#121212] p-2.5 gap-1.5">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2 flex-1">
              <CardBoxIcon
                size={15}
                color="#FFFFFF"
              />
              <View className="flex-1">
                <Text className="text-[11px] font-extrabold text-[#FFFFFF]">
                  Glass Card Behind (Box)
                </Text>
                <Text className="text-[10px] text-[#A1A1AA]">
                  {glass.backdropCard
                    ? "ON: Frosted card behind object + object glass"
                    : "OFF (Default): Transforms the object itself"}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                patchGlass(
                  {
                    backdropCard: !glass.backdropCard,
                    enabled: glass.enabled || !glass.backdropCard,
                  },
                  `gl_card_${el.id}`,
                  false
                );
              }}
              className={`min-h-[34px] px-3 rounded-lg border items-center justify-center ${
                glass.backdropCard
                  ? "border-[#FFFFFF] bg-[#FFFFFF]"
                  : "border-[#262626] bg-[#0A0A0A]"
              }`}
            >
              <Text
                className={`text-[11px] font-extrabold ${
                  glass.backdropCard ? "text-[#000000]" : "text-[#A1A1AA]"
                }`}
              >
                {glass.backdropCard ? "ON" : "OFF"}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {tab === "presets" ? (
        <View className="gap-2">
          <DrawerSectionLabel>3D, Liquid Glass & Bubble Presets (20)</DrawerSectionLabel>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 8,
            }}
          >
            {VISUAL_EFFECT_PRESETS.map((preset) => {
              const active = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    applyPreset(preset);
                  }}
                  style={{
                    minHeight: 44,
                    padding: "6px 8px",
                    borderRadius: 10,
                    border: active ? "1.5px solid #FFFFFF" : "1px solid #262626",
                    backgroundColor: active ? "#1A1A1A" : "#0A0A0A",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: preset.previewBg,
                      border: "1px solid rgba(255,255,255,0.45)",
                      flexShrink: 0,
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: active ? "#93C5FD" : "#E2E8F0",
                      lineHeight: 1.2,
                    }}
                  >
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </View>
      ) : (
        <View className="gap-3">
          <DrawerPillButton
            label={glass.enabled ? "Object Glass Effect: ON" : "Enable Object Glass"}
            icon={GlassIcon}
            active={Boolean(glass.enabled)}
            onPress={() =>
              patchGlass({ enabled: !glass.enabled }, `gl_en_${el.id}`, false)
            }
          />
          <TouchSlider
            label="Glass Strength / Blur"
            value={glass.blur ?? 16}
            min={0}
            max={48}
            step={1}
            unit="px"
            defaultValue={16}
            onChange={(blur) => previewGlass({ blur })}
            onChangeEnd={(blur) => patchGlass({ blur }, `gl_b_${el.id}`)}
          />
          <TouchSlider
            label="Glass Transparency / Opacity"
            value={glass.transparency ?? 24}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={24}
            onChange={(transparency) => previewGlass({ transparency })}
            onChangeEnd={(transparency) =>
              patchGlass({ transparency }, `gl_t_${el.id}`)
            }
          />
          <TouchSlider
            label="Specular Shine / Rim Light"
            value={glass.glareIntensity ?? 45}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={45}
            onChange={(glareIntensity) => previewGlass({ glareIntensity })}
            onChangeEnd={(glareIntensity) =>
              patchGlass({ glareIntensity }, `gl_gi_${el.id}`)
            }
          />
          <TouchSlider
            label="3D Depth / Bevel Intensity"
            value={glass.depth3d ?? glass.bevelShine ?? 60}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={60}
            onChange={(depth3d) =>
              previewGlass({ depth3d, bevelShine: Math.max(20, depth3d) })
            }
            onChangeEnd={(depth3d) =>
              patchGlass(
                { depth3d, bevelShine: Math.max(20, depth3d) },
                `gl_d3_${el.id}`
              )
            }
          />
          <TouchSlider
            label="Bevel Rim Sharpness"
            value={glass.bevelShine ?? 70}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={70}
            onChange={(bevelShine) => previewGlass({ bevelShine })}
            onChangeEnd={(bevelShine) =>
              patchGlass({ bevelShine }, `gl_bv_${el.id}`)
            }
          />
          <TouchSlider
            label="Liquid Refraction"
            value={glass.refraction ?? 0}
            min={0}
            max={40}
            step={1}
            unit="px"
            defaultValue={0}
            onChange={(refraction) => previewGlass({ refraction })}
            onChangeEnd={(refraction) =>
              patchGlass({ refraction }, `gl_rf_${el.id}`)
            }
          />
          <TouchSlider
            label="Glare Angle"
            value={glass.glareAngle ?? 135}
            min={0}
            max={360}
            step={5}
            unit="°"
            defaultValue={135}
            onChange={(glareAngle) => previewGlass({ glareAngle })}
            onChangeEnd={(glareAngle) =>
              patchGlass({ glareAngle }, `gl_ga_${el.id}`)
            }
          />
          <TouchSlider
            label="Prism Edge"
            value={glass.prismEdge ?? 25}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={25}
            onChange={(prismEdge) => previewGlass({ prismEdge })}
            onChangeEnd={(prismEdge) =>
              patchGlass({ prismEdge }, `gl_pr_${el.id}`)
            }
          />
          <TouchSlider
            label="Caustic Shadow"
            value={glass.causticShadow ?? 35}
            min={0}
            max={100}
            step={2}
            unit="%"
            defaultValue={35}
            onChange={(causticShadow) => previewGlass({ causticShadow })}
            onChangeEnd={(causticShadow) =>
              patchGlass({ causticShadow }, `gl_cs_${el.id}`)
            }
          />
          <ColorPickerField
            label="Glass Tint Color"
            value={glass.tintColor ?? "#FFFFFF"}
            onChange={(tintColor) => patchGlass({ tintColor }, `gl_tc_${el.id}`)}
          />
          <TouchSlider
            label="Frosted Noise Texture"
            value={glass.frostedNoise ?? 0}
            min={0}
            max={100}
            step={5}
            unit="%"
            defaultValue={0}
            onChange={(frostedNoise) => previewGlass({ frostedNoise })}
            onChangeEnd={(frostedNoise) =>
              patchGlass({ frostedNoise }, `gl_fn_${el.id}`)
            }
          />
          <Text className="text-[10px] text-[#94A3B8]">
            Effects apply directly to letter glyphs, PNG/sticker silhouettes, and shape geometry identically across Editor &amp; Live site.
          </Text>
        </View>
      )}
    </View>
  );
}
