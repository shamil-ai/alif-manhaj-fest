import React from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  TouchSlider,
} from "@/components/editor/tools/drawers/DrawerPrimitives";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { TypographyConfig } from "@/lib/siteEditor/types";

function parseWeightNum(raw: unknown, fallback = 700): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  const s = String(raw ?? "").trim().toLowerCase();
  if (s === "bold" || s === "700") return 700;
  if (s === "extrabold" || s === "black" || s === "900") return 900;
  if (s === "semibold" || s === "600") return 600;
  if (s === "medium" || s === "500") return 500;
  if (s === "normal" || s === "regular" || s === "400") return 400;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function patchText(
  ctx: DrawerProps["ctx"],
  label: string,
  typoPatch: Partial<TypographyConfig>,
  propPatch: Record<string, unknown> = {},
  livePreview = false
) {
  const el = ctx.selectedElement;
  const secId = ctx.selection.sectionId;
  if (!el || el.kind !== "text" || !secId) return;

  const curTypo: TypographyConfig = el.typography ?? {
    align: (el.props.align as TypographyConfig["align"]) ?? "left",
    textTransform: el.props.uppercase ? "uppercase" : "none",
    letterSpacing: Number(el.props.letterSpacing ?? 0),
    lineHeight: Number(el.props.lineHeight ?? 1.25),
    wordSpacing: 0,
    fontWeight: parseWeightNum(el.props.fontWeight, 700),
    italic: Boolean(el.props.italic),
    underline: Boolean(el.props.underline),
    strikethrough: Boolean(el.props.strikethrough),
    scriptMode: "normal",
    listStyle: "none",
  };

  const updater = (doc: Parameters<typeof updateElementInDoc>[0]) =>
    updateElementInDoc(doc, secId, ctx.breakpoint, el.id, (target) => ({
      ...target,
      typography: { ...curTypo, ...typoPatch },
      props: { ...target.props, ...propPatch },
    }));

  if (livePreview) ctx.preview(updater);
  else ctx.commit(label, updater);
}

function AlignSvg({ kind, color }: { kind: "left" | "center" | "right" | "justify"; color: string }) {
  if (Platform.OS !== "web") return <Text style={{ color, fontSize: 11, fontWeight: "800" }}>{kind}</Text>;
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      {kind === "left" && <><line x1="3" y1="11" x2="15" y2="11" /><line x1="3" y1="16" x2="18" y2="16" /><line x1="3" y1="21" x2="12" y2="21" /></>}
      {kind === "center" && <><line x1="6" y1="11" x2="18" y2="11" /><line x1="4" y1="16" x2="20" y2="16" /><line x1="7" y1="21" x2="17" y2="21" /></>}
      {kind === "right" && <><line x1="9" y1="11" x2="21" y2="11" /><line x1="6" y1="16" x2="21" y2="16" /><line x1="12" y1="21" x2="21" y2="21" /></>}
      {kind === "justify" && <><line x1="3" y1="11" x2="21" y2="11" /><line x1="3" y1="16" x2="21" y2="16" /><line x1="3" y1="21" x2="21" y2="21" /></>}
    </svg>
  );
}

export function CanvaTextFormatDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;

  const weight = parseWeightNum(el.typography?.fontWeight ?? el.props.fontWeight, 700);
  const isBold = weight >= 700;
  const isItalic = Boolean(el.typography?.italic ?? el.props.italic);
  const isUnderline = Boolean(el.typography?.underline ?? el.props.underline);
  const isStrike = Boolean(el.typography?.strikethrough ?? el.props.strikethrough);
  const isUpper =
    (el.typography?.textTransform ?? (el.props.uppercase ? "uppercase" : "none")) === "uppercase";
  const align = String(el.typography?.align ?? el.props.align ?? "left");
  const listStyle = String(el.typography?.listStyle ?? "none");

  const alignOptions: Array<{ id: "left" | "center" | "right" | "justify"; value: TypographyConfig["align"] }> = [
    { id: "left", value: "left" },
    { id: "center", value: "center" },
    { id: "right", value: "right" },
    { id: "justify", value: "justify" },
  ];

  const fmtBtn = (
    active: boolean,
    label: string,
    onPress: () => void,
    extraStyle?: Record<string, unknown>
  ) => (
    <Pressable
      onPress={(e) => {
        e.stopPropagation();
        onPress();
      }}
      className={
        "flex-1 min-h-[42px] rounded-2xl border items-center justify-center " +
        (active ? "bg-[#FFFFFF] border-[#FFFFFF]" : "bg-[#121212] border-[#262626]")
      }
    >
      <Text
        style={extraStyle as never}
        className={"text-sm font-black " + (active ? "text-[#000000]" : "text-[#FFFFFF]")}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <View className="gap-3">
      {/* Row 1: B | I | U | S | aA */}
      <View className="flex-row gap-2">
        {fmtBtn(isBold, "B", () => {
          const nextW = isBold ? 400 : 800;
          patchText(ctx, "Toggle bold", { fontWeight: nextW }, { fontWeight: nextW });
        })}
        {fmtBtn(isItalic, "I", () =>
          patchText(ctx, "Toggle italic", { italic: !isItalic }, { italic: !isItalic }),
          { fontStyle: "italic" }
        )}
        {fmtBtn(isUnderline, "U", () =>
          patchText(ctx, "Toggle underline", { underline: !isUnderline }, { underline: !isUnderline }),
          { textDecorationLine: "underline" }
        )}
        {fmtBtn(isStrike, "S", () =>
          patchText(ctx, "Toggle strikethrough", { strikethrough: !isStrike }, { strikethrough: !isStrike }),
          { textDecorationLine: "line-through" }
        )}
        {fmtBtn(isUpper, "aA", () => {
          const nextT: TypographyConfig["textTransform"] = isUpper ? "none" : "uppercase";
          patchText(ctx, "Toggle uppercase", { textTransform: nextT }, { uppercase: !isUpper });
        })}
      </View>

      {/* Row 2: 4-way Segmented Alignment */}
      <View className="flex-row rounded-2xl bg-[#0F1115] p-1 border border-[#262B36] gap-1">
        {alignOptions.map((opt) => {
          const active = (align === "justify-all" ? "justify" : align) === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={(e) => {
                e.stopPropagation();
                patchText(ctx, "Text alignment", { align: opt.value }, { align: opt.value });
              }}
              accessibilityLabel={"Align " + opt.id}
              className={"flex-1 min-h-[40px] rounded-xl items-center justify-center " + (active ? "bg-[#262B36]" : "")}
            >
              <AlignSvg kind={opt.id} color={active ? "#FFFFFF" : "#9CA3AF"} />
            </Pressable>
          );
        })}
      </View>

      {/* Row 3: Lists */}
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerPillButton
            active={listStyle === "bullet"}
            label="• Bullet"
            onPress={() => {
              const next: TypographyConfig["listStyle"] = listStyle === "bullet" ? "none" : "bullet";
              patchText(ctx, "Bullet list", { listStyle: next });
            }}
          />
        </View>
        <View className="flex-1">
          <DrawerPillButton
            active={listStyle === "numbered"}
            label="1. Number"
            onPress={() => {
              const next: TypographyConfig["listStyle"] = listStyle === "numbered" ? "none" : "numbered";
              patchText(ctx, "Numbered list", { listStyle: next });
            }}
          />
        </View>
        <View className="flex-1">
          <DrawerPillButton
            active={listStyle === "none"}
            label="Clear"
            onPress={() => patchText(ctx, "Clear list", { listStyle: "none" })}
          />
        </View>
      </View>
    </View>
  );
}

export function CanvaTextAdvancedDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;

  const letterSpacing = Number(el.typography?.letterSpacing ?? el.props.letterSpacing ?? 0);
  const lineHeight = Number(el.typography?.lineHeight ?? el.props.lineHeight ?? 1.25);
  const vAlign = String(el.props.verticalAlign ?? "top");
  const scriptMode = el.typography?.scriptMode ?? "normal";
  const kerningOn = el.props.kerning !== false;
  const ligaturesOn = el.props.ligatures !== false;

  return (
    <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
      <View className="gap-3 pb-2">
        <DrawerSectionLabel>Spacing</DrawerSectionLabel>
        <TouchSlider
          label="Letter spacing"
          value={letterSpacing}
          min={-5}
          max={40}
          step={0.5}
          unit="px"
          onChange={(v) => patchText(ctx, "Letter spacing", { letterSpacing: v }, { letterSpacing: v }, true)}
          onChangeEnd={(v) => patchText(ctx, "Letter spacing", { letterSpacing: v }, { letterSpacing: v }, false)}
        />
        <TouchSlider
          label="Line spacing"
          value={lineHeight}
          min={0.8}
          max={3}
          step={0.05}
          onChange={(v) => patchText(ctx, "Line spacing", { lineHeight: v }, { lineHeight: v }, true)}
          onChangeEnd={(v) => patchText(ctx, "Line spacing", { lineHeight: v }, { lineHeight: v }, false)}
        />

        <DrawerSectionLabel>Anchor text box</DrawerSectionLabel>
        <View className="flex-row gap-2">
          {([
            { id: "top", label: "Top" },
            { id: "middle", label: "Middle" },
            { id: "bottom", label: "Bottom" },
          ] as const).map((a) => (
            <View key={a.id} className="flex-1">
              <DrawerPillButton
                active={vAlign === a.id}
                label={a.label}
                onPress={() => patchText(ctx, "Anchor text box", {}, { verticalAlign: a.id })}
              />
            </View>
          ))}
        </View>

        <DrawerSectionLabel>Text position</DrawerSectionLabel>
        <View className="flex-row gap-2">
          {([
            { id: "normal", label: "A2" },
            { id: "sup", label: "A²" },
            { id: "sub", label: "A₂" },
          ] as const).map((sp) => (
            <View key={sp.id} className="flex-1">
              <DrawerPillButton
                active={scriptMode === sp.id}
                label={sp.label}
                onPress={() => patchText(ctx, "Text position", { scriptMode: sp.id })}
              />
            </View>
          ))}
        </View>

        <DrawerSectionLabel>Typography</DrawerSectionLabel>
        <View className="flex-row gap-2">
          <View className="flex-1">
            <DrawerPillButton
              active={kerningOn}
              label={"Kerning: " + (kerningOn ? "On" : "Off")}
              onPress={() => patchText(ctx, "Toggle kerning", {}, { kerning: !kerningOn })}
            />
          </View>
          <View className="flex-1">
            <DrawerPillButton
              active={ligaturesOn}
              label={"Ligatures (fi): " + (ligaturesOn ? "On" : "Off")}
              onPress={() => patchText(ctx, "Toggle ligatures", {}, { ligatures: !ligaturesOn })}
            />
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

export function CanvaTextStylesDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;

  const presets: Array<{ id: string; label: string; size: number; weight: number; tag: string }> = [
    { id: "title", label: "Title", size: 42, weight: 900, tag: "h1" },
    { id: "subtitle", label: "Subtitle", size: 22, weight: 600, tag: "h2" },
    { id: "heading", label: "Heading", size: 30, weight: 800, tag: "h2" },
    { id: "subheading", label: "Subheading", size: 20, weight: 700, tag: "h3" },
    { id: "section", label: "Section header", size: 14, weight: 800, tag: "h3" },
    { id: "body", label: "Body", size: 16, weight: 500, tag: "p" },
  ];

  return (
    <View className="gap-1.5">
      {presets.map((p) => (
        <Pressable
          key={p.id}
          onPress={(e) => {
            e.stopPropagation();
            patchText(
              ctx,
              "Apply " + p.label + " style",
              { fontWeight: p.weight },
              { fontSize: p.size, fontWeight: p.weight, tag: p.tag }
            );
          }}
          className="min-h-[44px] flex-row items-center justify-between rounded-xl border border-[#262B36] bg-[#0F1115] px-3.5"
        >
          <Text
            style={{ fontSize: Math.min(22, Math.max(13, Math.round(p.size * 0.6))) }}
            className="font-extrabold text-[#E6E9EF]"
          >
            {p.label}
          </Text>
          <Text className="text-[11px] font-bold text-[#9CA3AF]">{p.size}px</Text>
        </Pressable>
      ))}
    </View>
  );
}
