import React, { useState } from "react";
import { Text, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  TouchSlider,
} from "@/components/editor/tools/drawers/DrawerPrimitives";

const LIST_OPTIONS = [
  { id: "none", label: "None" },
  { id: "bullet", label: "• Bullet" },
  { id: "numbered", label: "1. Number" },
  { id: "star", label: "★ Star" },
  { id: "arrow", label: "→ Arrow" },
  { id: "check", label: "✓ Check" },
  { id: "plus", label: "+ Plus" },
  { id: "dash", label: "— Dash" },
  { id: "diamond", label: "◆ Diamond" },
] as const;

const SHADOW_STYLES = [
  { id: "none", label: "None" },
  { id: "drop", label: "Drop" },
  { id: "glow", label: "Glow" },
  { id: "echo", label: "Echo" },
  { id: "lift", label: "Lift" },
  { id: "splice", label: "Splice" },
  { id: "hollow", label: "Hollow" },
  { id: "outline", label: "Outline" },
] as const;

const EFFECT_PRESETS = [
  { id: "static", label: "Static" },
  { id: "70s", label: "70s" },
  { id: "sci-fi", label: "Sci-Fi" },
  { id: "screenprint", label: "Screenprint" },
  { id: "neon", label: "Neon" },
  { id: "gradient", label: "Gradient Text" },
  { id: "bg-pill", label: "Background Pill" },
] as const;

/** Custom Icon Lists drawer with independent List Marker Color Picker. */
export function TextIconListDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "text") return null;

  const listStyle = String(
    el.typography?.listStyle ?? el.props.listStyle ?? "none"
  );
  const markerColor = String(
    el.props.listMarkerColor ?? el.props.color ?? "#3B82F6"
  );

  const patchList = (
    nextStyle: string,
    nextColor?: string,
    coalesceKey?: string
  ) => {
    ctx.commit(
      "Text icon list",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
          if (cur.kind !== "text") return cur;
          const col = nextColor ?? String(cur.props.listMarkerColor ?? cur.props.color ?? "#3B82F6");
          return {
            ...cur,
            typography: cur.typography
              ? {
                  ...cur.typography,
                  listStyle: nextStyle as NonNullable<typeof cur.typography>["listStyle"],
                }
              : undefined,
            props: {
              ...cur.props,
              listStyle: nextStyle,
              listMarkerColor: col,
            },
          };
        }),
      coalesceKey
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Custom Icon List Style</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {LIST_OPTIONS.map((opt) => (
          <DrawerPillButton
            key={opt.id}
            label={opt.label}
            active={listStyle === opt.id}
            onPress={() => patchList(opt.id)}
          />
        ))}
      </View>

      {listStyle !== "none" && (
        <ColorPickerField
          label="List Marker Color"
          value={markerColor}
          onChange={(c) => patchList(listStyle, c, `lm_${el.id}`)}
        />
      )}
    </View>
  );
}

/** Tabbed Canva-style Text Effects Studio: Shadows, Advanced Presets & Curved Shape. */
export function TextEffectsStudioDrawer({ ctx }: DrawerProps) {
  const [subTab, setSubTab] = useState<"shadows" | "presets" | "shape">("shadows");
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "text") return null;

  const shadowStyle = String(el.props.textShadowStyle ?? "none");
  const effectPreset = String(el.props.textEffectPreset ?? "static");
  const curve = Number(el.props.curve ?? el.typography?.curveRadius ?? 0);
  const hl = (el.props.highlight as
    | { color?: string; opacity?: number; radius?: number; padL?: number; padR?: number; padT?: number; padB?: number }
    | undefined) ?? { color: "#3B82F6", opacity: 0.9, radius: 10, padL: 10, padR: 10, padT: 5, padB: 5 };

  const commitProps = (label: string, patch: Record<string, unknown>, key?: string) => {
    ctx.commit(
      label,
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "text"
            ? { ...cur, props: { ...cur.props, ...patch } }
            : cur
        ),
      key
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label="Shadows"
          active={subTab === "shadows"}
          onPress={() => setSubTab("shadows")}
        />
        <DrawerPillButton
          label="Presets"
          active={subTab === "presets"}
          onPress={() => setSubTab("presets")}
        />
        <DrawerPillButton
          label="Shape / Curve"
          active={subTab === "shape"}
          onPress={() => setSubTab("shape")}
        />
      </View>

      {subTab === "shadows" && (
        <View className="gap-2">
          <DrawerSectionLabel>Text Shadow Modes</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {SHADOW_STYLES.map((s) => (
              <DrawerPillButton
                key={s.id}
                label={s.label}
                active={shadowStyle === s.id}
                onPress={() =>
                  commitProps(`Text shadow: ${s.label}`, { textShadowStyle: s.id })
                }
              />
            ))}
          </View>
        </View>
      )}

      {subTab === "presets" && (
        <View className="gap-3">
          <DrawerSectionLabel>Advanced Text Presets</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {EFFECT_PRESETS.map((p) => (
              <DrawerPillButton
                key={p.id}
                label={p.label}
                active={effectPreset === p.id}
                onPress={() => {
                  if (p.id === "bg-pill") {
                    commitProps("Preset: Background Pill", {
                      textEffectPreset: "bg-pill",
                      highlight: el.props.highlight ?? hl,
                    });
                  } else if (p.id === "gradient") {
                    ctx.commit("Preset: Gradient Text", (d) =>
                      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                        cur.kind === "text"
                          ? {
                              ...cur,
                              props: { ...cur.props, textEffectPreset: "gradient" },
                              typography: {
                                align: cur.typography?.align ?? "left",
                                textTransform: cur.typography?.textTransform ?? "none",
                                letterSpacing: cur.typography?.letterSpacing ?? 0,
                                lineHeight: cur.typography?.lineHeight ?? 1.3,
                                wordSpacing: cur.typography?.wordSpacing ?? 0,
                                fontWeight: cur.typography?.fontWeight ?? 700,
                                italic: Boolean(cur.typography?.italic),
                                underline: Boolean(cur.typography?.underline),
                                strikethrough: Boolean(cur.typography?.strikethrough),
                                scriptMode: cur.typography?.scriptMode ?? "normal",
                                ...cur.typography,
                                gradientFill: cur.typography?.gradientFill ?? "#E6007E",
                              },
                            }
                          : cur
                      )
                    );
                  } else {
                    commitProps(`Preset: ${p.label}`, {
                      textEffectPreset: p.id,
                      ...(p.id === "static" ? { highlight: undefined } : {}),
                    });
                  }
                }}
              />
            ))}
          </View>

          {effectPreset === "bg-pill" && (
            <View className="gap-2.5 p-3 rounded-xl border border-[#262B36] bg-[#0F1115]">
              <ColorPickerField
                label="Background Pill Color"
                value={hl.color ?? "#3B82F6"}
                onChange={(color) =>
                  commitProps("Pill color", { highlight: { ...hl, color } }, `hlc_${el.id}`)
                }
              />
              <TouchSlider
                label="Pill Opacity"
                value={Math.round((hl.opacity ?? 1) * 100)}
                min={10}
                max={100}
                step={5}
                unit="%"
                onChange={(pct) =>
                  ctx.preview((d) =>
                    updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                      cur.kind === "text"
                        ? { ...cur, props: { ...cur.props, highlight: { ...hl, opacity: pct / 100 } } }
                        : cur
                    )
                  )
                }
                onChangeEnd={(pct) =>
                  commitProps("Pill opacity", { highlight: { ...hl, opacity: pct / 100 } }, `hlo_${el.id}`)
                }
              />
            </View>
          )}
        </View>
      )}

      {subTab === "shape" && (
        <View className="gap-3">
          <DrawerSectionLabel>Text Shape & Curve</DrawerSectionLabel>
          <View className="flex-row gap-2">
            <DrawerPillButton
              label="None (Straight)"
              active={curve === 0}
              onPress={() => commitProps("Straight text", { curve: 0 })}
            />
            <DrawerPillButton
              label="Curved Text"
              active={curve !== 0}
              onPress={() =>
                commitProps("Curve text", { curve: curve === 0 ? 45 : curve })
              }
            />
          </View>
          <TouchSlider
            label="Curve Bend"
            value={curve}
            min={-180}
            max={180}
            step={5}
            unit="°"
            defaultValue={0}
            onChange={(v) =>
              ctx.preview((d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                  cur.kind === "text"
                    ? { ...cur, props: { ...cur.props, curve: v } }
                    : cur
                )
              )
            }
            onChangeEnd={(v) => commitProps("Curve bend", { curve: v }, `crv_${el.id}`)}
          />
          <Text className="text-[10px] text-[#9AA3B2]">
            Negative curves arch downward; positive curves arch upward.
          </Text>
        </View>
      )}
    </View>
  );
}
