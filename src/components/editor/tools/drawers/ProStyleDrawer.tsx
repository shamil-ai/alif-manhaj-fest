import React from "react";
import { Text, TextInput, View } from "react-native";
import { getEditorIcon } from "@/components/editor/editorIcons";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";
import type { ProStyleConfig } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

const DEFAULT_PRO_STYLE: ProStyleConfig = {
  padding: { top: 0, right: 0, bottom: 0, left: 0, linked: true },
  margin: { top: 0, right: 0, bottom: 0, left: 0, linked: true },
  borderRadius: { tl: 0, tr: 0, br: 0, bl: 0, linked: true },
  blendMode: "normal",
  clipMask: "none",
  flipX: false,
  flipY: false,
  rotate3d: { x: 0, y: 0, perspective: 800 },
  adjustments: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    warmth: 0,
    blur: 0,
    vignette: 0,
  },
  visibility: { mobile: true, desktop: true },
};

const CLIP_MASKS: ProStyleConfig["clipMask"][] = [
  "none",
  "circle",
  "squircle",
  "rounded-rect",
  "star",
  "hexagon",
  "arch",
  "blob",
];

const BLEND_MODES: ProStyleConfig["blendMode"][] = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "color-dodge",
  "color-burn",
  "soft-light",
  "hard-light",
  "difference",
  "luminosity",
];

export function ProStyleDrawer({ ctx }: DrawerProps) {
  const copiedStyle = useEditorStore((s) => s.copiedStyle);
  const copyElementStyle = useEditorStore((s) => s.copyElementStyle);
  const pasteElementStyle = useEditorStore((s) => s.pasteElementStyle);

  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const mergePro = (raw?: ProStyleConfig): ProStyleConfig => ({
    ...DEFAULT_PRO_STYLE,
    ...(raw ?? {}),
    padding: { ...DEFAULT_PRO_STYLE.padding, ...(raw?.padding ?? {}) },
    margin: { ...DEFAULT_PRO_STYLE.margin, ...(raw?.margin ?? {}) },
    borderRadius: {
      ...DEFAULT_PRO_STYLE.borderRadius,
      ...(raw?.borderRadius ?? {}),
    },
    rotate3d: { ...DEFAULT_PRO_STYLE.rotate3d, ...(raw?.rotate3d ?? {}) },
    adjustments: {
      ...DEFAULT_PRO_STYLE.adjustments,
      ...(raw?.adjustments ?? {}),
    },
    visibility: {
      ...DEFAULT_PRO_STYLE.visibility,
      ...(raw?.visibility ?? {}),
    },
  });

  const ps = mergePro(el.proStyle);

  const previewPro = (buildPatch: (curPs: ProStyleConfig) => Partial<ProStyleConfig>) => {
    ctx.preview((d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
        const curPs = mergePro(cur.proStyle);
        return {
          ...cur,
          proStyle: { ...curPs, ...buildPatch(curPs) },
        };
      })
    );
  };

  const patchPro = (
    patchOrFn:
      | Partial<ProStyleConfig>
      | ((curPs: ProStyleConfig) => Partial<ProStyleConfig>),
    key?: string
  ) => {
    ctx.commit(
      "Edit Pro style",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
          const curPs = mergePro(cur.proStyle);
          const patch =
            typeof patchOrFn === "function" ? patchOrFn(curPs) : patchOrFn;
          return {
            ...cur,
            proStyle: { ...curPs, ...patch },
          };
        }),
      key
    );
  };

  const buildPaddingPatch =
    (side: "top" | "right" | "bottom" | "left", val: number) =>
    (curPs: ProStyleConfig): Partial<ProStyleConfig> =>
      curPs.padding.linked
        ? { padding: { top: val, right: val, bottom: val, left: val, linked: true } }
        : { padding: { ...curPs.padding, [side]: val } };

  const setPaddingSide = (
    side: "top" | "right" | "bottom" | "left",
    val: number,
    commitChange = true
  ) => {
    if (!commitChange) {
      previewPro(buildPaddingPatch(side, val));
      return;
    }
    patchPro(
      buildPaddingPatch(side, val),
      ps.padding.linked ? `ps_pad_${el.id}` : `ps_pad_${side}_${el.id}`
    );
  };

  const buildCornerPatch =
    (corner: "tl" | "tr" | "br" | "bl", val: number) =>
    (curPs: ProStyleConfig): Partial<ProStyleConfig> =>
      curPs.borderRadius.linked
        ? { borderRadius: { tl: val, tr: val, br: val, bl: val, linked: true } }
        : { borderRadius: { ...curPs.borderRadius, [corner]: val } };

  const setCornerRadius = (
    corner: "tl" | "tr" | "br" | "bl",
    val: number,
    commitChange = true
  ) => {
    if (!commitChange) {
      previewPro(buildCornerPatch(corner, val));
      return;
    }
    patchPro(
      buildCornerPatch(corner, val),
      ps.borderRadius.linked ? `ps_br_${el.id}` : `ps_br_${corner}_${el.id}`
    );
  };

  const CopyIcon = getEditorIcon("action.copyStyle");
  const PasteIcon = getEditorIcon("action.pasteStyle");

  return (
    <View className="gap-3">
      {/* Copy & Paste Style Bar */}
      <View className="flex-row gap-2">
        <button
          type="button"
          onClick={() => {
            copyElementStyle(el);
            ctx.onShowToast("Copied element style");
          }}
          style={{
            flex: 1,
            minHeight: 38,
            borderRadius: 10,
            border: "1px solid #262B36",
            backgroundColor: "#0F1115",
            color: "#E6E9EF",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <CopyIcon size={13} color="#60A5FA" />
          <span>Copy Style</span>
        </button>

        <button
          type="button"
          disabled={!copiedStyle}
          onClick={() => {
            pasteElementStyle(sec.id, el.id);
            ctx.onShowToast("Pasted style");
          }}
          style={{
            flex: 1,
            minHeight: 38,
            borderRadius: 10,
            border: copiedStyle ? "1px solid #3B82F6" : "1px solid #262B36",
            backgroundColor: copiedStyle ? "rgba(59,130,246,0.18)" : "#0F1115",
            color: copiedStyle ? "#93C5FD" : "#64748B",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            cursor: copiedStyle ? "pointer" : "not-allowed",
          }}
        >
          <PasteIcon size={13} color={copiedStyle ? "#93C5FD" : "#64748B"} />
          <span>Paste Style</span>
        </button>
      </View>

      <DrawerPillButton
        label="Icon & Color Picker"
        active={Boolean(ps.icon && ps.icon.name !== "none")}
        onPress={() =>
          ctx.openDrawer(el.kind === "text" ? "text.iconColor" : "el.iconColor")
        }
      />

      {/* Padding & Corner Radius */}
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Padding & Corner Radius</DrawerSectionLabel>
        <DrawerPillButton
          label={ps.padding.linked ? "Linked Pad" : "Split Pad"}
          active={ps.padding.linked}
          onPress={() =>
            patchPro({ padding: { ...ps.padding, linked: !ps.padding.linked } })
          }
        />
      </View>

      {ps.padding.linked ? (
        <DrawerStepper
          label="All Padding"
          value={ps.padding.top}
          min={0}
          max={80}
          step={2}
          unit="px"
          onChange={(v) => setPaddingSide("top", v, false)}
          onChangeEnd={(v) => setPaddingSide("top", v, true)}
        />
      ) : (
        <View className="flex-row gap-2">
          <View className="flex-1 gap-2">
            <DrawerStepper
              label="Top"
              value={ps.padding.top}
              min={0}
              max={80}
              step={2}
              unit="px"
              onChange={(v) => setPaddingSide("top", v, false)}
              onChangeEnd={(v) => setPaddingSide("top", v, true)}
            />
            <DrawerStepper
              label="Left"
              value={ps.padding.left}
              min={0}
              max={80}
              step={2}
              unit="px"
              onChange={(v) => setPaddingSide("left", v, false)}
              onChangeEnd={(v) => setPaddingSide("left", v, true)}
            />
          </View>
          <View className="flex-1 gap-2">
            <DrawerStepper
              label="Right"
              value={ps.padding.right}
              min={0}
              max={80}
              step={2}
              unit="px"
              onChange={(v) => setPaddingSide("right", v, false)}
              onChangeEnd={(v) => setPaddingSide("right", v, true)}
            />
            <DrawerStepper
              label="Bottom"
              value={ps.padding.bottom}
              min={0}
              max={80}
              step={2}
              unit="px"
              onChange={(v) => setPaddingSide("bottom", v, false)}
              onChangeEnd={(v) => setPaddingSide("bottom", v, true)}
            />
          </View>
        </View>
      )}

      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Corner Radius</DrawerSectionLabel>
        <DrawerPillButton
          label={ps.borderRadius.linked ? "Linked Corners" : "Split TL/TR/BR/BL"}
          active={ps.borderRadius.linked}
          onPress={() =>
            patchPro({
              borderRadius: {
                ...ps.borderRadius,
                linked: !ps.borderRadius.linked,
              },
            })
          }
        />
      </View>

      {ps.borderRadius.linked ? (
        <DrawerStepper
          label="Corner Radius"
          value={ps.borderRadius.tl}
          min={0}
          max={160}
          step={2}
          unit="px"
          onChange={(v) => setCornerRadius("tl", v, false)}
          onChangeEnd={(v) => setCornerRadius("tl", v, true)}
        />
      ) : (
        <View className="flex-row gap-2">
          <View className="flex-1 gap-2">
            <DrawerStepper
              label="Top-L"
              value={ps.borderRadius.tl}
              min={0}
              max={160}
              step={2}
              unit="px"
              onChange={(v) => setCornerRadius("tl", v, false)}
              onChangeEnd={(v) => setCornerRadius("tl", v, true)}
            />
            <DrawerStepper
              label="Bot-L"
              value={ps.borderRadius.bl}
              min={0}
              max={160}
              step={2}
              unit="px"
              onChange={(v) => setCornerRadius("bl", v, false)}
              onChangeEnd={(v) => setCornerRadius("bl", v, true)}
            />
          </View>
          <View className="flex-1 gap-2">
            <DrawerStepper
              label="Top-R"
              value={ps.borderRadius.tr}
              min={0}
              max={160}
              step={2}
              unit="px"
              onChange={(v) => setCornerRadius("tr", v, false)}
              onChangeEnd={(v) => setCornerRadius("tr", v, true)}
            />
            <DrawerStepper
              label="Bot-R"
              value={ps.borderRadius.br}
              min={0}
              max={160}
              step={2}
              unit="px"
              onChange={(v) => setCornerRadius("br", v, false)}
              onChangeEnd={(v) => setCornerRadius("br", v, true)}
            />
          </View>
        </View>
      )}

      {/* Shape Mask, Flip, Blend */}
      <DrawerSectionLabel>Shape Clip Mask & Flip</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {CLIP_MASKS.map((m) => (
          <DrawerPillButton
            key={m}
            label={m}
            active={ps.clipMask === m}
            onPress={() => patchPro({ clipMask: m })}
          />
        ))}
        <DrawerPillButton
          label={ps.flipX ? "Flip X: ON" : "Flip X"}
          active={ps.flipX}
          onPress={() => patchPro({ flipX: !ps.flipX })}
        />
        <DrawerPillButton
          label={ps.flipY ? "Flip Y: ON" : "Flip Y"}
          active={ps.flipY}
          onPress={() => patchPro({ flipY: !ps.flipY })}
        />
      </View>

      <DrawerSectionLabel>Blend Mode</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {BLEND_MODES.map((bm) => (
          <DrawerPillButton
            key={bm}
            label={bm}
            active={ps.blendMode === bm}
            onPress={() => patchPro({ blendMode: bm })}
          />
        ))}
      </View>

      {/* Lightroom Photo Adjustments */}
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Photo / Element Adjustments</DrawerSectionLabel>
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => patchPro({ adjustments: DEFAULT_PRO_STYLE.adjustments })}
        />
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Brightness"
            value={ps.adjustments.brightness}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(brightness) =>
              previewPro((cur) => ({
                adjustments: { ...cur.adjustments, brightness },
              }))
            }
            onChangeEnd={(brightness) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, brightness } }),
                `ps_ab_${el.id}`
              )
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Contrast"
            value={ps.adjustments.contrast}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(contrast) =>
              previewPro((cur) => ({
                adjustments: { ...cur.adjustments, contrast },
              }))
            }
            onChangeEnd={(contrast) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, contrast } }),
                `ps_ac_${el.id}`
              )
            }
          />
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Saturation"
            value={ps.adjustments.saturation}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(saturation) =>
              previewPro((cur) => ({
                adjustments: { ...cur.adjustments, saturation },
              }))
            }
            onChangeEnd={(saturation) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, saturation } }),
                `ps_as_${el.id}`
              )
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Hue"
            value={ps.adjustments.hue}
            min={-180}
            max={180}
            step={10}
            unit="°"
            onChange={(hue) =>
              previewPro((cur) => ({ adjustments: { ...cur.adjustments, hue } }))
            }
            onChangeEnd={(hue) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, hue } }),
                `ps_ah_${el.id}`
              )
            }
          />
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Warmth"
            value={ps.adjustments.warmth}
            min={-100}
            max={100}
            step={5}
            onChange={(warmth) =>
              previewPro((cur) => ({
                adjustments: { ...cur.adjustments, warmth },
              }))
            }
            onChangeEnd={(warmth) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, warmth } }),
                `ps_aw_${el.id}`
              )
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Blur"
            value={ps.adjustments.blur}
            min={0}
            max={30}
            step={1}
            unit="px"
            onChange={(blur) =>
              previewPro((cur) => ({
                adjustments: { ...cur.adjustments, blur },
              }))
            }
            onChangeEnd={(blur) =>
              patchPro(
                (cur) => ({ adjustments: { ...cur.adjustments, blur } }),
                `ps_abl_${el.id}`
              )
            }
          />
        </View>
      </View>
      <DrawerStepper
        label="Vignette"
        value={ps.adjustments.vignette}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(vignette) =>
          previewPro((cur) => ({
            adjustments: { ...cur.adjustments, vignette },
          }))
        }
        onChangeEnd={(vignette) =>
          patchPro(
            (cur) => ({ adjustments: { ...cur.adjustments, vignette } }),
            `ps_av_${el.id}`
          )
        }
      />

      {/* Responsive Visibility & Link */}
      <DrawerSectionLabel>Responsive Visibility</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={ps.visibility.mobile ? "Mobile: Visible" : "Mobile: Hidden"}
          active={ps.visibility.mobile}
          onPress={() =>
            patchPro({
              visibility: { ...ps.visibility, mobile: !ps.visibility.mobile },
            })
          }
        />
        <DrawerPillButton
          label={ps.visibility.desktop ? "Desktop: Visible" : "Desktop: Hidden"}
          active={ps.visibility.desktop}
          onPress={() =>
            patchPro({
              visibility: { ...ps.visibility, desktop: !ps.visibility.desktop },
            })
          }
        />
      </View>

      <DrawerSectionLabel>Click Action / Link URL</DrawerSectionLabel>
      <View className="flex-row gap-2 items-center">
        <TextInput
          value={ps.link?.url ?? ""}
          placeholder="/results or https://..."
          placeholderTextColor="#64748B"
          onChangeText={(url) =>
            patchPro(
              {
                link: {
                  url,
                  openInNewTab: Boolean(ps.link?.openInNewTab),
                },
              },
              `ps_lnk_${el.id}`
            )
          }
          className="flex-1 min-h-[38px] rounded-lg border border-[#262B36] bg-[#0F1115] px-2.5 text-xs text-[#E6E9EF]"
        />
        <DrawerPillButton
          label={ps.link?.openInNewTab ? "New Tab" : "Same Tab"}
          active={Boolean(ps.link?.openInNewTab)}
          onPress={() =>
            patchPro({
              link: {
                url: ps.link?.url ?? "",
                openInNewTab: !ps.link?.openInNewTab,
              },
            })
          }
        />
      </View>
      <Text className="text-[10px] text-[#94A3B8]">
        All Pro styles, masks, Lightroom adjustments, and visibility toggles sync identically on Editor & Published Live Website.
      </Text>
    </View>
  );
}
