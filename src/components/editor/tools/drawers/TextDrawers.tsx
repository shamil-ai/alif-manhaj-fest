import React from "react";
import { View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import { measureTextAutoHeight } from "@/components/editor/InlineTextEditor";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { FONT_ALLOW_LIST, resolveFontEntry } from "@/lib/siteEditor/fonts";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

interface TextPropsShape {
  fontSize?: number;
  color?: string;
  fontFamily?: string;
  fontWeight?: string;
  italic?: boolean;
  fontStyle?: string;
  uppercase?: boolean;
  textTransform?: string;
  underline?: boolean;
  strikethrough?: boolean;
  align?: "left" | "center" | "right" | "justify";
  verticalAlign?: "top" | "middle" | "bottom";
  letterSpacing?: number;
  lineHeight?: number;
  shadow?: "none" | "soft" | "hard";
  autoHeight?: boolean;
}

function getTextProps(el: { props: Record<string, unknown> }): TextPropsShape {
  return el.props as TextPropsShape;
}

function updateTextProps(
  ctx: DrawerProps["ctx"],
  label: string,
  patch: Partial<TextPropsShape>,
  coalesceKey?: string
) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "text") return;
  ctx.commit(
    label,
    (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
        if (cur.kind !== "text") return cur;
        const nextProps = { ...cur.props, ...patch };
        const nextH = nextProps.autoHeight
          ? measureTextAutoHeight(nextProps, cur.w)
          : cur.h;
        return { ...cur, h: nextH, props: nextProps };
      }),
    coalesceKey
  );
}

export function TextSizeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const size = Number(p.fontSize ?? 18);
  return (
    <View className="gap-3">
      <DrawerStepper
        label="Font Size"
        value={size}
        min={10}
        max={160}
        step={2}
        unit="px"
        onChange={(fontSize) =>
          updateTextProps(ctx, "Change font size", { fontSize }, `fs_${el.id}`)
        }
      />
      <View className="flex-row flex-wrap gap-2">
        {[14, 18, 24, 32, 48, 64].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}px`}
            active={size === v}
            onPress={() => updateTextProps(ctx, "Change font size", { fontSize: v })}
          />
        ))}
      </View>
    </View>
  );
}

export function TextColorDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  return (
    <View className="gap-2">
      <ColorPickerField
        label="Text Color"
        value={String(p.color ?? "#0F172A")}
        onChange={(color) =>
          updateTextProps(ctx, "Change text color", { color }, `tc_${el.id}`)
        }
      />
    </View>
  );
}

export function TextFontDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const currentId = resolveFontEntry(p.fontFamily).id;
  return (
    <View className="gap-2">
      <DrawerSectionLabel>Font Family</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {FONT_ALLOW_LIST.map((font) => (
          <DrawerPillButton
            key={font.id}
            label={font.label}
            active={currentId === font.id}
            onPress={() =>
              updateTextProps(ctx, "Change font", { fontFamily: font.id })
            }
          />
        ))}
      </View>
    </View>
  );
}

export function TextStyleDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const isBold = Number(p.fontWeight ?? "700") >= 700;
  const isItalic = Boolean(p.italic || p.fontStyle === "italic");
  const isUpper = Boolean(p.uppercase || p.textTransform === "uppercase");
  const isUnderline = Boolean(p.underline);
  const isStrike = Boolean(p.strikethrough || el.typography?.strikethrough);

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Text Format</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="B • Bold"
          active={isBold}
          onPress={() =>
            updateTextProps(ctx, "Toggle bold", {
              fontWeight: isBold ? "400" : "800",
            })
          }
        />
        <DrawerPillButton
          label="I • Italic"
          active={isItalic}
          onPress={() =>
            updateTextProps(ctx, "Toggle italic", {
              italic: !isItalic,
              fontStyle: !isItalic ? "italic" : "normal",
            })
          }
        />
        <DrawerPillButton
          label="U • Underline"
          active={isUnderline}
          onPress={() =>
            updateTextProps(ctx, "Toggle underline", {
              underline: !isUnderline,
            })
          }
        />
        <DrawerPillButton
          label="S • Strike"
          active={isStrike}
          onPress={() =>
            updateTextProps(ctx, "Toggle strikethrough", {
              strikethrough: !isStrike,
            })
          }
        />
        <DrawerPillButton
          label="aA • Uppercase"
          active={isUpper}
          onPress={() =>
            updateTextProps(ctx, "Toggle uppercase", {
              uppercase: !isUpper,
              textTransform: !isUpper ? "uppercase" : "none",
            })
          }
        />
      </View>
    </View>
  );
}

export function TextAlignDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const align = p.align ?? "left";
  const vAlign = p.verticalAlign ?? "top";

  return (
    <View className="gap-3">
      <View>
        <DrawerSectionLabel>Horizontal Align</DrawerSectionLabel>
        <View className="flex-row flex-wrap gap-2">
          {(["left", "center", "right", "justify"] as const).map((a) => (
            <DrawerPillButton
              key={a}
              label={a[0].toUpperCase() + a.slice(1)}
              active={align === a}
              onPress={() => updateTextProps(ctx, "Align text", { align: a })}
            />
          ))}
        </View>
      </View>
      <View>
        <DrawerSectionLabel>Vertical Align</DrawerSectionLabel>
        <View className="flex-row gap-2">
          {(["top", "middle", "bottom"] as const).map((v) => (
            <DrawerPillButton
              key={v}
              label={v[0].toUpperCase() + v.slice(1)}
              active={vAlign === v}
              onPress={() =>
                updateTextProps(ctx, "Vertical align text", { verticalAlign: v })
              }
            />
          ))}
        </View>
      </View>
    </View>
  );
}

export function TextSpacingDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  return (
    <DrawerStepper
      label="Letter Spacing"
      value={Number(p.letterSpacing ?? 0)}
      min={-4}
      max={24}
      step={0.5}
      unit="px"
      onChange={(letterSpacing) =>
        updateTextProps(
          ctx,
          "Change letter spacing",
          { letterSpacing },
          `ls_${el.id}`
        )
      }
    />
  );
}

export function TextLineHeightDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  return (
    <DrawerStepper
      label="Line Height"
      value={Number(p.lineHeight ?? 1.25)}
      min={0.8}
      max={3}
      step={0.05}
      onChange={(lineHeight) =>
        updateTextProps(ctx, "Change line height", { lineHeight }, `lh_${el.id}`)
      }
    />
  );
}

export function TextShadowDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const presets = [
    { label: "None", value: "none" as const },
    { label: "Soft", value: "soft" as const },
    { label: "Hard", value: "hard" as const },
  ];
  return (
    <View className="gap-2">
      <DrawerSectionLabel>Text Shadow</DrawerSectionLabel>
      <View className="flex-row gap-2">
        {presets.map((pr) => (
          <DrawerPillButton
            key={pr.value}
            label={pr.label}
            active={(p.shadow ?? "none") === pr.value}
            onPress={() =>
              updateTextProps(ctx, "Change text shadow", { shadow: pr.value })
            }
          />
        ))}
      </View>
    </View>
  );
}

export function TextAutoHeightDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const p = getTextProps(el);
  const autoHeight = Boolean(p.autoHeight);
  return (
    <View className="gap-2">
      <DrawerSectionLabel>Auto Height</DrawerSectionLabel>
      <DrawerPillButton
        label={autoHeight ? "Auto Height: ON" : "Auto Height: OFF"}
        active={autoHeight}
        onPress={() =>
          updateTextProps(ctx, "Toggle auto height", {
            autoHeight: !autoHeight,
          })
        }
      />
    </View>
  );
}
