import React from "react";
import { Text, TextInput, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

interface ImagePropsShape {
  flipX?: boolean;
  flipY?: boolean;
  flipH?: boolean;
  flipV?: boolean;
  radius?: number;
  borderRadius?: number;
  shadow?: "none" | "soft" | "hard";
  alt?: string;
}

interface ShapePropsShape {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
  borderRadius?: number;
}

interface SmartPropsShape {
  type?: string;
  label?: string;
  labelText?: string;
  subtitle?: string;
  href?: string;
  variant?: "filled" | "outline";
  fillColor?: string;
  textColor?: string;
  borderColor?: string;
  color?: string;
  radius?: number;
  active?: boolean;
  showDot?: boolean;
  navVariant?: string;
  pointer?: string;
  badgeStyle?: string;
}

export function ImageRelativeSizeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  if (!el || !sec || !ab || el.kind !== "image") return null;

  const pageW = ab.width || (ctx.breakpoint === "desktop" ? 1280 : ctx.breakpoint === "tablet" ? 768 : 390);
  const pageH = ab.height;
  const wPct = Math.round((el.w / pageW) * 100);
  const hPct = Math.round((el.h / pageH) * 100);

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Size (% of Page)</DrawerSectionLabel>
        <DrawerPillButton
          label={ctx.keepRatio ? "Aspect Lock: ON" : "Aspect Lock: OFF"}
          active={ctx.keepRatio}
          onPress={ctx.onToggleKeepRatio}
        />
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Width"
            value={wPct}
            min={5}
            max={100}
            step={5}
            unit="%"
            onChange={(nextW) => {
              const newW = Math.max(24, Math.round((nextW / 100) * pageW));
              const ratio = el.h / Math.max(1, el.w);
              const newH = ctx.keepRatio ? Math.round(newW * ratio) : el.h;
              ctx.commit(
                "Resize image",
                (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                    ...cur,
                    w: newW,
                    h: newH,
                  })),
                `rel_w_${el.id}`
              );
            }}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Height"
            value={hPct}
            min={5}
            max={100}
            step={5}
            unit="%"
            onChange={(nextH) => {
              const newH = Math.max(24, Math.round((nextH / 100) * pageH));
              const ratio = el.w / Math.max(1, el.h);
              const newW = ctx.keepRatio ? Math.round(newH * ratio) : el.w;
              ctx.commit(
                "Resize image",
                (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                    ...cur,
                    w: newW,
                    h: newH,
                  })),
                `rel_h_${el.id}`
              );
            }}
          />
        </View>
      </View>
    </View>
  );
}

export function ImageFlipDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "image") return null;
  const p = el.props as ImagePropsShape;
  const isFlipX = Boolean(p.flipX ?? p.flipH);
  const isFlipY = Boolean(p.flipY ?? p.flipV);

  const updateImg = (patch: Partial<ImagePropsShape>, label: string) => {
    ctx.commit(label, (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
        cur.kind === "image"
          ? { ...cur, props: { ...cur.props, ...patch } }
          : cur
      )
    );
  };

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Flip Image</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <DrawerPillButton
          label="Flip Horizontal"
          active={isFlipX}
          onPress={() =>
            updateImg({ flipX: !isFlipX, flipH: !isFlipX }, "Flip horizontal")
          }
        />
        <DrawerPillButton
          label="Flip Vertical"
          active={isFlipY}
          onPress={() =>
            updateImg({ flipY: !isFlipY, flipV: !isFlipY }, "Flip vertical")
          }
        />
      </View>
    </View>
  );
}

export function ImageRadiusDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "image") return null;
  const p = el.props as ImagePropsShape;
  const currentRad = Number(p.radius ?? p.borderRadius ?? 0);

  return (
    <DrawerStepper
      label="Corner Radius"
      value={currentRad}
      min={0}
      max={200}
      step={4}
      unit="px"
      onChange={(radius) =>
        ctx.commit(
          "Change corner radius",
          (d) =>
            updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
              cur.kind === "image"
                ? {
                    ...cur,
                    props: { ...cur.props, radius, borderRadius: radius },
                  }
                : cur
            ),
          `img_rad_${el.id}`
        )
      }
    />
  );
}

export function ImageShadowDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "image") return null;
  const p = el.props as ImagePropsShape;
  const presets = ["none", "soft", "hard"] as const;

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Shadow</DrawerSectionLabel>
      <View className="flex-row gap-2">
        {presets.map((pr) => (
          <DrawerPillButton
            key={pr}
            label={pr[0].toUpperCase() + pr.slice(1)}
            active={(p.shadow ?? "none") === pr}
            onPress={() =>
              ctx.commit("Change shadow", (d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                  cur.kind === "image"
                    ? { ...cur, props: { ...cur.props, shadow: pr } }
                    : cur
                )
              )
            }
          />
        ))}
      </View>
    </View>
  );
}

export function ImageAltTextDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "image") return null;
  const p = el.props as ImagePropsShape;

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Alt Text (Accessibility)</DrawerSectionLabel>
      <TextInput
        value={String(p.alt ?? "")}
        onChangeText={(alt) =>
          ctx.commit(
            "Edit alt text",
            (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                cur.kind === "image"
                  ? { ...cur, props: { ...cur.props, alt } }
                  : cur
              ),
            `alt_${el.id}`
          )
        }
        placeholder="Describe this image..."
        placeholderTextColor="#9AA3B2"
        className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
      />
    </View>
  );
}

export function ShapeFillDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "shape") return null;
  const p = el.props as ShapePropsShape;

  return (
    <ColorPickerField
      label="Fill Color"
      value={String(p.fill ?? "#3B82F6")}
      onChange={(fill) =>
        ctx.commit(
          "Change shape fill",
          (d) =>
            updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
              cur.kind === "shape"
                ? { ...cur, props: { ...cur.props, fill } }
                : cur
            ),
          `fill_${el.id}`
        )
      }
    />
  );
}

export function ShapeStrokeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "shape") return null;
  const p = el.props as ShapePropsShape;

  const updateShape = (patch: Partial<ShapePropsShape>, key: string) => {
    ctx.commit(
      "Change shape stroke",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "shape"
            ? { ...cur, props: { ...cur.props, ...patch } }
            : cur
        ),
      key
    );
  };

  return (
    <View className="gap-3">
      <ColorPickerField
        label="Stroke Color"
        value={String(p.stroke ?? "#0F172A")}
        onChange={(stroke) => updateShape({ stroke }, `sc_${el.id}`)}
      />
      <DrawerStepper
        label="Stroke Width"
        value={Number(p.strokeWidth ?? 0)}
        min={0}
        max={24}
        step={1}
        unit="px"
        onChange={(strokeWidth) => updateShape({ strokeWidth }, `sw_${el.id}`)}
      />
    </View>
  );
}

export function ShapeRadiusDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "shape") return null;
  const p = el.props as ShapePropsShape;
  const currentRad = Number(p.borderRadius ?? p.radius ?? 0);

  return (
    <DrawerStepper
      label="Corner Radius"
      value={currentRad}
      min={0}
      max={200}
      step={4}
      unit="px"
      onChange={(borderRadius) =>
        ctx.commit(
          "Change shape radius",
          (d) =>
            updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
              cur.kind === "shape"
                ? {
                    ...cur,
                    props: { ...cur.props, borderRadius, radius: borderRadius },
                  }
                : cur
            ),
          `srad_${el.id}`
        )
      }
    />
  );
}

export function SmartElementDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "smart") return null;
  const p = el.props as SmartPropsShape;

  const patchSmart = (patch: Partial<SmartPropsShape>, label: string, key?: string) => {
    ctx.commit(
      label,
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "smart"
            ? { ...cur, props: { ...cur.props, ...patch } }
            : cur
        ),
      key
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>{`Smart Element (${String(p.type ?? "block")})`}</DrawerSectionLabel>
      {p.type === "cta-button" ? (
        <>
          <TextInput
            value={String(p.label ?? "")}
            onChangeText={(label) =>
              patchSmart({ label }, "Edit button label", `cta_lbl_${el.id}`)
            }
            placeholder="Button label"
            placeholderTextColor="#9AA3B2"
            className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <TextInput
            value={String(p.href ?? "")}
            onChangeText={(href) =>
              patchSmart({ href }, "Edit button link", `cta_href_${el.id}`)
            }
            placeholder="/results or https://..."
            placeholderTextColor="#9AA3B2"
            autoCapitalize="none"
            className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <View className="flex-row gap-2">
            <DrawerPillButton
              label="Filled"
              active={(p.variant ?? "filled") === "filled"}
              onPress={() => patchSmart({ variant: "filled" }, "Button variant")}
            />
            <DrawerPillButton
              label="Outline"
              active={p.variant === "outline"}
              onPress={() => patchSmart({ variant: "outline" }, "Button variant")}
            />
          </View>
          <ColorPickerField
            label={(p.variant ?? "filled") === "filled" ? "Fill Color" : "Border & Text Color"}
            value={String(
              (p.variant ?? "filled") === "filled"
                ? p.fillColor ?? "#0038FF"
                : p.borderColor ?? "#0038FF"
            )}
            onChange={(col) =>
              patchSmart(
                (p.variant ?? "filled") === "filled"
                  ? { fillColor: col }
                  : { borderColor: col },
                "Button color",
                `cta_fc_${el.id}`
              )
            }
          />
          {(p.variant ?? "filled") === "filled" && (
            <ColorPickerField
              label="Text Color"
              value={String(p.textColor ?? "#FFFFFF")}
              onChange={(textColor) =>
                patchSmart({ textColor }, "Button text color", `cta_tc_${el.id}`)
              }
            />
          )}
          <DrawerStepper
            label="Corner Radius"
            value={Number(p.radius ?? 20)}
            min={0}
            max={100}
            step={2}
            unit="px"
            onChange={(radius) =>
              patchSmart({ radius }, "Button radius", `cta_rad_${el.id}`)
            }
          />
        </>
      ) : p.type === "nav-pointer-tab" ? (
        <>
          <TextInput
            value={String(p.label ?? "")}
            onChangeText={(label) =>
              patchSmart({ label }, "Edit nav tab label", `nav_lbl_${el.id}`)
            }
            placeholder="Menu label"
            placeholderTextColor="#9AA3B2"
            className="min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <TextInput
            value={String(p.href ?? "")}
            onChangeText={(href) =>
              patchSmart({ href }, "Edit nav tab link", `nav_href_${el.id}`)
            }
            placeholder="/programs or https://..."
            placeholderTextColor="#9AA3B2"
            autoCapitalize="none"
            className="min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <View className="flex-row gap-2">
            <DrawerPillButton
              label={p.active ? "Active Tab: ON" : "Active Tab: OFF"}
              active={Boolean(p.active)}
              onPress={() => patchSmart({ active: !p.active }, "Toggle active nav tab")}
            />
            <DrawerPillButton
              label={p.showDot ? "Blue Dot: ON" : "Dot: OFF"}
              active={Boolean(p.showDot)}
              onPress={() => patchSmart({ showDot: !p.showDot }, "Toggle tab indicator dot")}
            />
          </View>
          <ColorPickerField
            label="Tab Fill Color"
            value={String(p.fillColor ?? "#1D4ED8")}
            onChange={(fillColor) =>
              patchSmart({ fillColor }, "Nav tab fill", `nav_fc_${el.id}`)
            }
          />
          <ColorPickerField
            label="Tab Text Color"
            value={String(p.textColor ?? "#FFFFFF")}
            onChange={(textColor) =>
              patchSmart({ textColor }, "Nav tab text color", `nav_tc_${el.id}`)
            }
          />
        </>
      ) : p.type === "trust-badge" ? (
        <>
          <TextInput
            value={String(p.label ?? "")}
            onChangeText={(label) =>
              patchSmart({ label }, "Edit badge title", `bdg_lbl_${el.id}`)
            }
            placeholder="Badge title"
            placeholderTextColor="#9AA3B2"
            className="min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <TextInput
            value={String(p.subtitle ?? "")}
            onChangeText={(subtitle) =>
              patchSmart({ subtitle }, "Edit badge subtitle", `bdg_sub_${el.id}`)
            }
            placeholder="Subtitle / Year"
            placeholderTextColor="#9AA3B2"
            className="min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <ColorPickerField
            label="Badge Accent / Border"
            value={String(p.color ?? "#1D4ED8")}
            onChange={(col) =>
              patchSmart({ color: col, borderColor: col }, "Badge color", `bdg_c_${el.id}`)
            }
          />
        </>
      ) : p.type === "nav-search" ? (
        <>
          <TextInput
            value={String(p.label ?? "")}
            onChangeText={(label) =>
              patchSmart({ label }, "Search placeholder", `ns_lbl_${el.id}`)
            }
            placeholder="Search placeholder..."
            placeholderTextColor="#9AA3B2"
            className="min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <ColorPickerField
            label="Search Icon Color"
            value={String(p.color ?? "#1D4ED8")}
            onChange={(color) =>
              patchSmart({ color }, "Search icon color", `ns_c_${el.id}`)
            }
          />
        </>
      ) : p.type === "world-map-svg" ? (
        <>
          <ColorPickerField
            label="World Map Dot Color"
            value={String(p.color ?? "#CBD5E1")}
            onChange={(color) =>
              patchSmart({ color }, "World map watermark color", `wm_c_${el.id}`)
            }
          />
        </>
      ) : (
        <>
          <TextInput
            value={String(p.labelText ?? "")}
            onChangeText={(labelText) =>
              patchSmart({ labelText }, "Edit label", `sm_lbl_${el.id}`)
            }
            placeholder="Custom label..."
            placeholderTextColor="#9AA3B2"
            className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
          />
          <ColorPickerField
            label="Accent Color"
            value={String(p.color ?? "#0038FF")}
            onChange={(color) =>
              patchSmart({ color }, "Smart element color", `sm_c_${el.id}`)
            }
          />
          <Text className="text-xs text-[#9AA3B2]">
            Live data block ({String(p.type ?? "live")}) updates automatically from your festival database.
          </Text>
        </>
      )}
    </View>
  );
}
