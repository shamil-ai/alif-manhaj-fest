import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  applyPageMetaToHtml,
  parseHtmlPageMeta,
  type HtmlInsertPreset,
} from "@/lib/siteEditor/htmlBridge";
import {
  ImageIcon,
  Plus,
  Upload,
  X,
} from "@/components/editor/icons";

export type HtmlDrawerSection =
  | "all"
  | "text"
  | "color"
  | "box"
  | "image"
  | "elements"
  | "canvas"
  | "page-setup"
  | "brand"
  | "adjust"
  | "blend";

const COLOR_SWATCHES = [
  "#ffffff",
  "#0f172a",
  "#e2e8f0",
  "#38bdf8",
  "#0038ff",
  "#00a878",
  "#ffd100",
  "#ff5500",
  "#e6007e",
  "transparent",
];

const FONT_FAMILIES = [
  { label: "Poppins", value: "'Poppins', sans-serif" },
  { label: "Outfit", value: "'Outfit', sans-serif" },
  { label: "Inter", value: "'Inter', sans-serif" },
  { label: "Serif", value: "Georgia, serif" },
  { label: "Mono", value: "ui-monospace, SFMono-Regular, monospace" },
];

const FONT_WEIGHTS = ["300", "400", "500", "600", "700", "800", "900"];

const BLEND_MODES = [
  "normal",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "soft-light",
  "color-dodge",
];

const TEXT_GRADIENTS = [
  { label: "None", bg: "", clip: "", fill: "" },
  {
    label: "Sky",
    bg: "linear-gradient(90deg, #38BDF8, #818CF8)",
    clip: "text",
    fill: "transparent",
  },
  {
    label: "Alif",
    bg: "linear-gradient(90deg, #0038FF, #E6007E, #FF5500)",
    clip: "text",
    fill: "transparent",
  },
  {
    label: "Gold",
    bg: "linear-gradient(90deg, #FFD100, #FF5500)",
    clip: "text",
    fill: "transparent",
  },
  {
    label: "Emerald",
    bg: "linear-gradient(90deg, #00A878, #38BDF8)",
    clip: "text",
    fill: "transparent",
  },
];

const SHADOW_PRESETS = [
  { label: "None", val: "none" },
  { label: "Soft", val: "0 8px 24px rgba(0,0,0,0.22)" },
  { label: "Glass", val: "0 16px 40px rgba(0,0,0,0.45)" },
  { label: "Glow", val: "0 0 28px rgba(56,189,248,0.55)" },
];

const ADD_ELEMENT_ITEMS: Array<{ label: string; preset: HtmlInsertPreset }> = [
  { label: "Heading", preset: "heading" },
  { label: "Subheading", preset: "subheading" },
  { label: "Paragraph", preset: "body" },
  { label: "Caption", preset: "caption" },
  { label: "Button", preset: "button" },
  { label: "Glass Card", preset: "card" },
  { label: "Badge", preset: "badge" },
  { label: "Countdown", preset: "countdown" },
  { label: "Divider", preset: "divider" },
];

function parsePx(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const num = parseFloat(val);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

function parseFilterNums(filterStr: string | undefined): {
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  blur: number;
} {
  const s = filterStr || "";
  const grab = (fn: string, def: number) => {
    const m = new RegExp(`${fn}\\(([\\d.]+)`, "i").exec(s);
    return m ? Number(m[1]) : def;
  };
  return {
    brightness: Math.round(grab("brightness", 1) * 100),
    contrast: Math.round(grab("contrast", 1) * 100),
    saturate: Math.round(grab("saturate", 1) * 100),
    sepia: Math.round(grab("sepia", 0) * 100),
    blur: Math.round(grab("blur", 0)),
  };
}

function StepperRow({
  label,
  valueText,
  onDec,
  onInc,
}: {
  label: string;
  valueText: string;
  onDec: () => void;
  onInc: () => void;
}) {
  return (
    <View className="flex-row items-center justify-between gap-2">
      <Text className="text-xs font-bold text-white">{label}</Text>
      <View className="flex-row items-center gap-1.5">
        <Pressable
          onPress={onDec}
          className="w-8 h-8 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
        >
          <Text className="text-sm font-black text-white">-</Text>
        </Pressable>
        <Text className="text-xs font-extrabold text-white min-w-[48px] text-center">
          {valueText}
        </Text>
        <Pressable
          onPress={onInc}
          className="w-8 h-8 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
        >
          <Text className="text-sm font-black text-white">+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function HtmlStyleDrawer({
  visible,
  initialSection = "all",
  onClose,
  onOpenAssetPicker,
  onTriggerUpload,
  onInsertImagePicker,
}: {
  visible: boolean;
  initialSection?: HtmlDrawerSection;
  onClose: () => void;
  onOpenAssetPicker: () => void;
  onTriggerUpload: () => void;
  onInsertImagePicker?: () => void;
}) {
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const commitHtml = useEditorStore((s) => s.commitHtml);
  const selected = useEditorStore((s) => s.selectedHtmlElement);
  const mutateSelectedHtmlElement = useEditorStore(
    (s) => s.mutateSelectedHtmlElement
  );
  const requestHtmlTextEdit = useEditorStore((s) => s.requestHtmlTextEdit);

  const [activeSection, setActiveSection] = useState<HtmlDrawerSection>(initialSection);
  const [textDraft, setTextDraft] = useState("");
  const [hrefDraft, setHrefDraft] = useState("");
  const [imgSrcDraft, setImgSrcDraft] = useState("");
  const [imgAltDraft, setImgAltDraft] = useState("");
  const [pageTitleDraft, setPageTitleDraft] = useState("");
  const [pageDescDraft, setPageDescDraft] = useState("");
  const [pageBgDraft, setPageBgDraft] = useState("");

  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!visible) return;
    const meta = parseHtmlPageMeta(htmlContent);
    setPageTitleDraft(meta.title);
    setPageDescDraft(meta.description);
    setPageBgDraft(meta.bodyBg);
  }, [visible, htmlContent]);

  useEffect(() => {
    if (!selected) return;
    setTextDraft(selected.text || "");
    setHrefDraft(selected.href || "");
    setImgSrcDraft(selected.imgSrc || selected.bgImageUrl || "");
    setImgAltDraft(selected.imgAlt || "");
  }, [
    selected?.eid,
    selected?.text,
    selected?.href,
    selected?.imgSrc,
    selected?.imgAlt,
    selected?.bgImageUrl,
  ]);

  if (!visible) return null;

  const isPageLevelSection =
    activeSection === "elements" ||
    activeSection === "canvas" ||
    activeSection === "page-setup" ||
    activeSection === "brand";

  const fontSizePx = parsePx(
    selected?.inlineStyle.fontSize || selected?.computedStyle.fontSize,
    16
  );
  const borderRadiusPx = parsePx(
    selected?.inlineStyle.borderRadius || selected?.computedStyle.borderRadius,
    0
  );
  const paddingPx = parsePx(
    selected?.inlineStyle.padding || selected?.computedStyle.padding,
    0
  );
  const letterSpacingPx = parsePx(
    selected?.inlineStyle.letterSpacing || selected?.computedStyle.letterSpacing,
    0
  );
  const borderWidthPx = parsePx(selected?.inlineStyle.borderWidth, 0);
  const opacityPct = Math.round(
    (parseFloat(selected?.inlineStyle.opacity || selected?.computedStyle.opacity || "1") || 1) *
      100
  );
  const activeWeight = String(
    selected?.inlineStyle.fontWeight || selected?.computedStyle.fontWeight || "400"
  );
  const activeAlign =
    selected?.inlineStyle.textAlign || selected?.computedStyle.textAlign || "left";
  const activeColor =
    selected?.inlineStyle.color || selected?.computedStyle.color || "#ffffff";
  const activeBg =
    selected?.inlineStyle.backgroundColor ||
    selected?.computedStyle.backgroundColor ||
    "transparent";
  const activeBlend =
    selected?.inlineStyle.mixBlendMode || selected?.computedStyle.mixBlendMode || "normal";
  const filterNums = parseFilterNums(selected?.inlineStyle.filter);
  const backdropBlurPx = parsePx(selected?.inlineStyle.backdropFilter?.replace(/[^\d.]/g, ""), 0);

  const applyFilterValues = (patch: Partial<typeof filterNums>) => {
    const next = { ...filterNums, ...patch };
    const filterCss = `brightness(${(next.brightness / 100).toFixed(2)}) contrast(${(
      next.contrast / 100
    ).toFixed(2)}) saturate(${(next.saturate / 100).toFixed(2)}) sepia(${(
      next.sepia / 100
    ).toFixed(2)}) blur(${next.blur}px)`;
    mutateSelectedHtmlElement(
      "Adjust filters",
      { type: "set-style", style: { filter: filterCss } },
      `html-filter-${selected?.eid}`
    );
  };

  return (
    <View
      style={{
        backgroundColor: "#0A0A0A",
        borderTopWidth: 1,
        borderTopColor: "#262626",
        maxHeight: 370,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between px-3 py-2 border-b border-[#262626]">
        <View className="flex-row items-center gap-2">
          <Text className="text-xs font-black text-white">
            {activeSection === "elements"
              ? "Add Elements"
              : activeSection === "canvas" || activeSection === "page-setup"
              ? "Page & Canvas"
              : activeSection === "brand"
              ? "Brand Kit"
              : activeSection === "adjust"
              ? "Adjust & Filters"
              : activeSection === "blend"
              ? "Blend & Transform"
              : "Edit Element"}
          </Text>
          {selected && !isPageLevelSection && (
            <View className="px-2 py-0.5 rounded bg-[#18181B] border border-[#333333]">
              <Text className="text-[10px] font-bold text-[#38BDF8]">
                {selected.label}
              </Text>
            </View>
          )}
        </View>
        <View className="flex-row items-center gap-1.5">
          {selected?.isTextEditable && !isPageLevelSection && (
            <Pressable
              onPress={() => {
                onClose();
                requestHtmlTextEdit();
              }}
              className="min-h-[30px] px-2.5 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
            >
              <Text className="text-[10px] font-bold text-white">Inline Edit</Text>
            </Pressable>
          )}
          <Pressable
            onPress={onClose}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#FFFFFF] flex-row items-center gap-1 justify-center"
          >
            <X size={12} color="#000000" />
            <Text className="text-[10px] font-extrabold text-[#000000]">Done</Text>
          </Pressable>
        </View>
      </View>

      {/* Section Quick Switcher when inspecting an element */}
      {selected && !isPageLevelSection && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ borderBottomWidth: 1, borderBottomColor: "#1E1E22", maxHeight: 38 }}
          contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 5, gap: 6 }}
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "text", label: "Text" },
              { id: "color", label: "Color" },
              { id: "adjust", label: "Adjust" },
              { id: "blend", label: "Blend" },
              { id: "box", label: "Box" },
            ] as const
          ).map((tab) => {
            const active = activeSection === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveSection(tab.id)}
                style={{
                  paddingHorizontal: 10,
                  height: 26,
                  borderRadius: 999,
                  backgroundColor: active ? "#FFFFFF" : "#18181B",
                }}
                className="items-center justify-center"
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "800",
                    color: active ? "#000000" : "#A1A1AA",
                  }}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <ScrollView
        style={{ maxHeight: 286 }}
        contentContainerStyle={{ padding: 12, gap: 14 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* ELEMENTS HUB (works with or without selection) */}
        {activeSection === "elements" && (
          <View className="gap-2.5">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
              Insert Block Into Active Page
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {ADD_ELEMENT_ITEMS.map((item) => (
                <Pressable
                  key={item.preset}
                  onPress={() =>
                    mutateSelectedHtmlElement(`Insert ${item.label}`, {
                      type: "insert-element",
                      preset: item.preset,
                    })
                  }
                  className="px-3 py-2 rounded-xl bg-[#121212] border border-[#262626] flex-row items-center gap-1.5"
                >
                  <Plus size={12} color="#38BDF8" />
                  <Text className="text-xs font-bold text-white">{item.label}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  onClose();
                  (onInsertImagePicker ?? onOpenAssetPicker)();
                }}
                className="px-3 py-2 rounded-xl bg-[#FFFFFF] flex-row items-center gap-1.5"
              >
                <ImageIcon size={12} color="#000000" />
                <Text className="text-xs font-extrabold text-[#000000]">
                  Image / Gallery
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* CANVAS / PAGE SETUP */}
        {(activeSection === "canvas" || activeSection === "page-setup") && (
          <View className="gap-2.5">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
              Page Title &amp; Metadata
            </Text>
            <TextInput
              value={pageTitleDraft}
              onChangeText={(val) => {
                setPageTitleDraft(val);
                const nextHtml = applyPageMetaToHtml(htmlContent, { title: val });
                commitHtml("Update page title", nextHtml, undefined, "html-page-title");
              }}
              placeholder="Page title..."
              placeholderTextColor="#64748B"
              style={{
                minHeight: 38,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#262626",
                backgroundColor: "#121212",
                color: "#FFFFFF",
                paddingHorizontal: 10,
                fontSize: 12,
                fontWeight: "700",
              }}
            />
            <TextInput
              multiline
              value={pageDescDraft}
              onChangeText={(val) => {
                setPageDescDraft(val);
                const nextHtml = applyPageMetaToHtml(htmlContent, {
                  description: val,
                });
                commitHtml("Update meta description", nextHtml, undefined, "html-page-desc");
              }}
              placeholder="Meta description..."
              placeholderTextColor="#64748B"
              style={{
                minHeight: 52,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#262626",
                backgroundColor: "#121212",
                color: "#FFFFFF",
                padding: 10,
                fontSize: 11,
              }}
            />
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] mt-1">
              Page Backdrop Color ({pageBgDraft || "Default Scene"})
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {["#0b0d1f", "#090d16", "#0f172a", "#fffdf7", "#0038ff", ""].map((bg) => (
                <Pressable
                  key={`pagebg-${bg || "default"}`}
                  onPress={() => {
                    setPageBgDraft(bg);
                    const nextHtml = applyPageMetaToHtml(htmlContent, { bodyBg: bg });
                    commitHtml("Update page background", nextHtml);
                  }}
                  style={{
                    paddingHorizontal: 10,
                    height: 28,
                    borderRadius: 999,
                    backgroundColor: bg || "#18181B",
                    borderWidth: 1,
                    borderColor: pageBgDraft === bg ? "#38BDF8" : "#3F3F46",
                  }}
                  className="items-center justify-center"
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "800",
                      color: bg === "#fffdf7" ? "#0F172A" : "#FFFFFF",
                    }}
                  >
                    {bg || "Default"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* BRAND KIT */}
        {activeSection === "brand" && (
          <View className="gap-2.5">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
              Alif 2k26 Brand Palette &amp; Fonts
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {COLOR_SWATCHES.filter((c) => c !== "transparent").map((hex) => (
                <Pressable
                  key={`brand-${hex}`}
                  onPress={() => {
                    if (!selected) return;
                    mutateSelectedHtmlElement("Apply brand color", {
                      type: "set-style",
                      style: { color: hex },
                    });
                  }}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    backgroundColor: hex,
                    borderWidth: 1,
                    borderColor: "#3F3F46",
                  }}
                />
              ))}
            </View>
            <View className="flex-row flex-wrap gap-1.5">
              {FONT_FAMILIES.map((f) => (
                <Pressable
                  key={f.label}
                  onPress={() => {
                    if (!selected) return;
                    mutateSelectedHtmlElement("Apply brand font", {
                      type: "set-style",
                      style: { fontFamily: f.value },
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                >
                  <Text className="text-xs font-bold text-white">{f.label}</Text>
                </Pressable>
              ))}
            </View>
            {!selected && (
              <Text className="text-[11px] text-[#94A3B8]">
                Tap any element on the page to apply a brand color or font directly.
              </Text>
            )}
          </View>
        )}

        {/* Notice when element-only section opened with no selection */}
        {!isPageLevelSection && !selected && (
          <View className="p-4 rounded-xl border border-[#262626] bg-[#121212]">
            <Text className="text-xs font-bold text-[#E4E4E7]">
              Tap any element on the page (Navbar, Hero title, Card, Button, Image, or Footer) to edit its properties here.
            </Text>
          </View>
        )}

        {/* ELEMENT INSPECTOR SECTIONS */}
        {selected && !isPageLevelSection && (
          <>
            {/* Text & Link Content */}
            {selected.isTextEditable &&
              (activeSection === "all" || activeSection === "text") && (
                <View className="gap-1.5">
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                    Text Content
                  </Text>
                  <TextInput
                    multiline
                    value={textDraft}
                    onChangeText={(val) => {
                      setTextDraft(val);
                      mutateSelectedHtmlElement(
                        "Edit text",
                        { type: "set-text", text: val },
                        `html-text-${selected.eid}`
                      );
                    }}
                    placeholder="Enter text..."
                    placeholderTextColor="#64748B"
                    style={{
                      minHeight: 54,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      padding: 10,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  />
                </View>
              )}

            {selected.tagName === "A" &&
              (activeSection === "all" || activeSection === "text") && (
                <View className="gap-1.5">
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                    Link Destination (href)
                  </Text>
                  <TextInput
                    value={hrefDraft}
                    onChangeText={(val) => {
                      setHrefDraft(val);
                      mutateSelectedHtmlElement(
                        "Update link URL",
                        { type: "set-attr", href: val },
                        `html-href-${selected.eid}`
                      );
                    }}
                    placeholder="results.html or https://..."
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    style={{
                      minHeight: 38,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      paddingHorizontal: 10,
                      fontSize: 12,
                    }}
                  />
                </View>
              )}

            {/* Image Replacement */}
            {(selected.isImage || selected.bgImageUrl || activeSection === "image") &&
              (activeSection === "all" ||
                activeSection === "image" ||
                activeSection === "box") && (
                <View className="gap-2">
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                    Image Source &amp; Fit
                  </Text>
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={onOpenAssetPicker}
                      className="flex-1 min-h-[38px] rounded-xl bg-[#FFFFFF] flex-row items-center justify-center gap-1.5"
                    >
                      <ImageIcon size={14} color="#000000" />
                      <Text className="text-xs font-extrabold text-[#000000]">
                        Choose Library
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={onTriggerUpload}
                      className="flex-1 min-h-[38px] rounded-xl bg-[#18181B] border border-[#333333] flex-row items-center justify-center gap-1.5"
                    >
                      <Upload size={14} color="#FFFFFF" />
                      <Text className="text-xs font-bold text-[#FFFFFF]">Upload</Text>
                    </Pressable>
                  </View>
                  <TextInput
                    value={imgSrcDraft}
                    onChangeText={(val) => {
                      setImgSrcDraft(val);
                      if (val.trim()) {
                        mutateSelectedHtmlElement(
                          "Replace image URL",
                          { type: "set-image", src: val.trim() },
                          `html-img-${selected.eid}`
                        );
                      }
                    }}
                    placeholder="/uploads/images/... or https://..."
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    style={{
                      minHeight: 38,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      paddingHorizontal: 10,
                      fontSize: 11,
                    }}
                  />
                  {selected.isImage && (
                    <>
                      <TextInput
                        value={imgAltDraft}
                        onChangeText={(val) => {
                          setImgAltDraft(val);
                          mutateSelectedHtmlElement(
                            "Update image alt",
                            { type: "set-attr", alt: val },
                            `html-alt-${selected.eid}`
                          );
                        }}
                        placeholder="Image alt text..."
                        placeholderTextColor="#64748B"
                        style={{
                          minHeight: 36,
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: "#262626",
                          backgroundColor: "#121212",
                          color: "#FFFFFF",
                          paddingHorizontal: 10,
                          fontSize: 11,
                        }}
                      />
                      <View className="flex-row gap-1.5">
                        {(["cover", "contain", "fill"] as const).map((fit) => (
                          <Pressable
                            key={fit}
                            onPress={() =>
                              mutateSelectedHtmlElement("Image fit", {
                                type: "set-style",
                                style: { objectFit: fit },
                              })
                            }
                            className="flex-1 py-1.5 rounded-lg bg-[#121212] border border-[#262626] items-center"
                          >
                            <Text className="text-[10px] font-bold text-white uppercase">
                              {fit}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </>
                  )}
                </View>
              )}

            {/* Typography Controls */}
            {(activeSection === "all" || activeSection === "text") && (
              <View className="gap-2">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Typography &amp; Effects
                </Text>

                <View className="flex-row flex-wrap gap-1.5">
                  {FONT_FAMILIES.map((f) => (
                    <Pressable
                      key={f.label}
                      onPress={() =>
                        mutateSelectedHtmlElement("Font family", {
                          type: "set-style",
                          style: { fontFamily: f.value },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                    >
                      <Text className="text-[10px] font-bold text-white">{f.label}</Text>
                    </Pressable>
                  ))}
                </View>

                <StepperRow
                  label="Font Size"
                  valueText={`${fontSizePx}px`}
                  onDec={() =>
                    mutateSelectedHtmlElement("Font size", {
                      type: "set-style",
                      style: { fontSize: `${Math.max(10, fontSizePx - 2)}px` },
                    })
                  }
                  onInc={() =>
                    mutateSelectedHtmlElement("Font size", {
                      type: "set-style",
                      style: { fontSize: `${Math.min(140, fontSizePx + 2)}px` },
                    })
                  }
                />

                <StepperRow
                  label="Letter Spacing"
                  valueText={`${letterSpacingPx}px`}
                  onDec={() =>
                    mutateSelectedHtmlElement("Letter spacing", {
                      type: "set-style",
                      style: { letterSpacing: `${Math.max(-4, letterSpacingPx - 1)}px` },
                    })
                  }
                  onInc={() =>
                    mutateSelectedHtmlElement("Letter spacing", {
                      type: "set-style",
                      style: { letterSpacing: `${Math.min(20, letterSpacingPx + 1)}px` },
                    })
                  }
                />

                <View className="flex-row flex-wrap gap-1.5">
                  {FONT_WEIGHTS.map((w) => {
                    const active = activeWeight === w;
                    return (
                      <Pressable
                        key={w}
                        onPress={() =>
                          mutateSelectedHtmlElement("Font weight", {
                            type: "set-style",
                            style: { fontWeight: w },
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-lg border ${
                          active
                            ? "bg-[#FFFFFF] border-[#FFFFFF]"
                            : "bg-[#121212] border-[#262626]"
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-extrabold ${
                            active ? "text-[#000000]" : "text-[#FFFFFF]"
                          }`}
                        >
                          {w}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View className="flex-row gap-1.5">
                  {(["left", "center", "right", "justify"] as const).map((align) => {
                    const active = activeAlign === align;
                    return (
                      <Pressable
                        key={align}
                        onPress={() =>
                          mutateSelectedHtmlElement("Text align", {
                            type: "set-style",
                            style: { textAlign: align },
                          })
                        }
                        className={`flex-1 py-1.5 rounded-lg border items-center ${
                          active
                            ? "bg-[#FFFFFF] border-[#FFFFFF]"
                            : "bg-[#121212] border-[#262626]"
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-extrabold uppercase ${
                            active ? "text-[#000000]" : "text-[#FFFFFF]"
                          }`}
                        >
                          {align}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View className="flex-row flex-wrap gap-1.5">
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Toggle italic", {
                        type: "set-style",
                        style: {
                          fontStyle:
                            selected.inlineStyle.fontStyle === "italic"
                              ? "normal"
                              : "italic",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Italic</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Toggle underline", {
                        type: "set-style",
                        style: {
                          textDecoration:
                            selected.inlineStyle.textDecoration === "underline"
                              ? "none"
                              : "underline",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Underline</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Toggle uppercase", {
                        type: "set-style",
                        style: {
                          textTransform:
                            selected.inlineStyle.textTransform === "uppercase"
                              ? "none"
                              : "uppercase",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">UPPER</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Toggle text shadow", {
                        type: "set-style",
                        style: {
                          textShadow: selected.inlineStyle.textShadow
                            ? ""
                            : "0 4px 16px rgba(0,0,0,0.65)",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Text Shadow</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Toggle text outline", {
                        type: "set-style",
                        style: {
                          webkitTextStroke: selected.inlineStyle.webkitTextStroke
                            ? ""
                            : "1px #38BDF8",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Outline</Text>
                  </Pressable>
                </View>

                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] mt-1">
                  Gradient Text
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {TEXT_GRADIENTS.map((g) => (
                    <Pressable
                      key={g.label}
                      onPress={() =>
                        mutateSelectedHtmlElement("Gradient text", {
                          type: "set-style",
                          style: {
                            backgroundImage: g.bg,
                            webkitBackgroundClip: g.clip,
                            webkitTextFillColor: g.fill,
                          },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                    >
                      <Text className="text-[10px] font-bold text-white">{g.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Colors */}
            {(activeSection === "all" || activeSection === "color") && (
              <View className="gap-2">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Text Colour ({activeColor})
                </Text>
                <View className="flex-row flex-wrap gap-2 items-center">
                  {COLOR_SWATCHES.filter((c) => c !== "transparent").map((hex) => (
                    <Pressable
                      key={`fg-${hex}`}
                      onPress={() =>
                        mutateSelectedHtmlElement("Text color", {
                          type: "set-style",
                          style: { color: hex, webkitTextFillColor: "" },
                        })
                      }
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 999,
                        backgroundColor: hex,
                        borderWidth: activeColor.toLowerCase() === hex ? 2.5 : 1,
                        borderColor:
                          activeColor.toLowerCase() === hex ? "#38BDF8" : "#3F3F46",
                      }}
                    />
                  ))}
                  <TextInput
                    value={activeColor}
                    onChangeText={(val) =>
                      mutateSelectedHtmlElement(
                        "Text color",
                        { type: "set-style", style: { color: val, webkitTextFillColor: "" } },
                        `html-fg-${selected.eid}`
                      )
                    }
                    placeholder="#ffffff"
                    placeholderTextColor="#64748B"
                    style={{
                      width: 82,
                      height: 28,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      paddingHorizontal: 8,
                      fontSize: 11,
                    }}
                  />
                </View>

                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] mt-1">
                  Background ({activeBg})
                </Text>
                <View className="flex-row flex-wrap gap-2 items-center">
                  {COLOR_SWATCHES.map((hex) => (
                    <Pressable
                      key={`bg-${hex}`}
                      onPress={() =>
                        mutateSelectedHtmlElement("Background color", {
                          type: "set-style",
                          style: { backgroundColor: hex },
                        })
                      }
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 999,
                        backgroundColor: hex === "transparent" ? "#121212" : hex,
                        borderWidth: activeBg.toLowerCase() === hex ? 2.5 : 1,
                        borderColor:
                          activeBg.toLowerCase() === hex ? "#38BDF8" : "#3F3F46",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {hex === "transparent" && (
                        <Text style={{ fontSize: 10, color: "#FCA5A5", fontWeight: "900" }}>
                          /
                        </Text>
                      )}
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Lightroom Adjustments */}
            {activeSection === "adjust" && (
              <View className="gap-2.5">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Lightroom Adjustments &amp; Blur
                </Text>
                <StepperRow
                  label="Brightness"
                  valueText={`${filterNums.brightness}%`}
                  onDec={() =>
                    applyFilterValues({ brightness: Math.max(40, filterNums.brightness - 10) })
                  }
                  onInc={() =>
                    applyFilterValues({ brightness: Math.min(200, filterNums.brightness + 10) })
                  }
                />
                <StepperRow
                  label="Contrast"
                  valueText={`${filterNums.contrast}%`}
                  onDec={() =>
                    applyFilterValues({ contrast: Math.max(40, filterNums.contrast - 10) })
                  }
                  onInc={() =>
                    applyFilterValues({ contrast: Math.min(200, filterNums.contrast + 10) })
                  }
                />
                <StepperRow
                  label="Saturation"
                  valueText={`${filterNums.saturate}%`}
                  onDec={() =>
                    applyFilterValues({ saturate: Math.max(0, filterNums.saturate - 15) })
                  }
                  onInc={() =>
                    applyFilterValues({ saturate: Math.min(240, filterNums.saturate + 15) })
                  }
                />
                <StepperRow
                  label="Warmth"
                  valueText={`${filterNums.sepia}%`}
                  onDec={() =>
                    applyFilterValues({ sepia: Math.max(0, filterNums.sepia - 10) })
                  }
                  onInc={() =>
                    applyFilterValues({ sepia: Math.min(100, filterNums.sepia + 10) })
                  }
                />
                <StepperRow
                  label="Blur"
                  valueText={`${filterNums.blur}px`}
                  onDec={() =>
                    applyFilterValues({ blur: Math.max(0, filterNums.blur - 1) })
                  }
                  onInc={() =>
                    applyFilterValues({ blur: Math.min(24, filterNums.blur + 1) })
                  }
                />
                <StepperRow
                  label="Glass Backdrop Blur"
                  valueText={`${backdropBlurPx}px`}
                  onDec={() => {
                    const next = Math.max(0, backdropBlurPx - 2);
                    mutateSelectedHtmlElement("Backdrop blur", {
                      type: "set-style",
                      style: { backdropFilter: next > 0 ? `blur(${next}px)` : "" },
                    });
                  }}
                  onInc={() => {
                    const next = Math.min(32, backdropBlurPx + 2);
                    mutateSelectedHtmlElement("Backdrop blur", {
                      type: "set-style",
                      style: { backdropFilter: `blur(${next}px)` },
                    });
                  }}
                />
                <Pressable
                  onPress={() =>
                    mutateSelectedHtmlElement("Reset filters", {
                      type: "set-style",
                      style: { filter: "", backdropFilter: "", opacity: "" },
                    })
                  }
                  className="py-2 rounded-xl bg-[#18181B] border border-[#333333] items-center"
                >
                  <Text className="text-[11px] font-bold text-[#A1A1AA]">
                    Reset Adjustments
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Blend Mode, Border, Shadow, Transform */}
            {activeSection === "blend" && (
              <View className="gap-2.5">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Blend Mode ({activeBlend})
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {BLEND_MODES.map((m) => (
                    <Pressable
                      key={m}
                      onPress={() =>
                        mutateSelectedHtmlElement("Blend mode", {
                          type: "set-style",
                          style: { mixBlendMode: m },
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        activeBlend === m
                          ? "bg-[#FFFFFF] border-[#FFFFFF]"
                          : "bg-[#121212] border-[#262626]"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          activeBlend === m ? "text-[#000000]" : "text-[#FFFFFF]"
                        }`}
                      >
                        {m}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <StepperRow
                  label="Border Width"
                  valueText={`${borderWidthPx}px`}
                  onDec={() => {
                    const next = Math.max(0, borderWidthPx - 1);
                    mutateSelectedHtmlElement("Border width", {
                      type: "set-style",
                      style: {
                        borderWidth: `${next}px`,
                        borderStyle: next > 0 ? "solid" : "",
                        borderColor:
                          next > 0
                            ? selected.inlineStyle.borderColor || "rgba(255,255,255,0.35)"
                            : "",
                      },
                    });
                  }}
                  onInc={() => {
                    const next = Math.min(16, borderWidthPx + 1);
                    mutateSelectedHtmlElement("Border width", {
                      type: "set-style",
                      style: {
                        borderWidth: `${next}px`,
                        borderStyle: "solid",
                        borderColor:
                          selected.inlineStyle.borderColor || "rgba(255,255,255,0.35)",
                      },
                    });
                  }}
                />

                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Shadow &amp; Transform
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {SHADOW_PRESETS.map((sh) => (
                    <Pressable
                      key={sh.label}
                      onPress={() =>
                        mutateSelectedHtmlElement("Box shadow", {
                          type: "set-style",
                          style: { boxShadow: sh.val },
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                    >
                      <Text className="text-[10px] font-bold text-white">{sh.label}</Text>
                    </Pressable>
                  ))}
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Flip horizontal", {
                        type: "set-style",
                        style: {
                          transform:
                            selected.inlineStyle.transform === "scaleX(-1)"
                              ? ""
                              : "scaleX(-1)",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Flip H</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      mutateSelectedHtmlElement("Rotate 15deg", {
                        type: "set-style",
                        style: {
                          transform:
                            selected.inlineStyle.transform === "rotate(15deg)"
                              ? ""
                              : "rotate(15deg)",
                        },
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-[#121212] border border-[#262626]"
                  >
                    <Text className="text-[10px] font-bold text-white">Tilt 15°</Text>
                  </Pressable>
                </View>
              </View>
            )}

            {/* Box, Radius & Opacity */}
            {(activeSection === "all" || activeSection === "box" || activeSection === "blend") && (
              <View className="gap-2">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Box, Radius &amp; Opacity
                </Text>

                <StepperRow
                  label="Border Radius"
                  valueText={`${borderRadiusPx}px`}
                  onDec={() =>
                    mutateSelectedHtmlElement("Border radius", {
                      type: "set-style",
                      style: { borderRadius: `${Math.max(0, borderRadiusPx - 4)}px` },
                    })
                  }
                  onInc={() =>
                    mutateSelectedHtmlElement("Border radius", {
                      type: "set-style",
                      style: { borderRadius: `${Math.min(64, borderRadiusPx + 4)}px` },
                    })
                  }
                />

                <StepperRow
                  label="Padding"
                  valueText={`${paddingPx}px`}
                  onDec={() =>
                    mutateSelectedHtmlElement("Padding", {
                      type: "set-style",
                      style: { padding: `${Math.max(0, paddingPx - 4)}px` },
                    })
                  }
                  onInc={() =>
                    mutateSelectedHtmlElement("Padding", {
                      type: "set-style",
                      style: { padding: `${Math.min(80, paddingPx + 4)}px` },
                    })
                  }
                />

                <StepperRow
                  label="Opacity"
                  valueText={`${opacityPct}%`}
                  onDec={() =>
                    mutateSelectedHtmlElement("Opacity", {
                      type: "set-style",
                      style: {
                        opacity: `${Math.max(0.1, (opacityPct - 10) / 100).toFixed(2)}`,
                      },
                    })
                  }
                  onInc={() =>
                    mutateSelectedHtmlElement("Opacity", {
                      type: "set-style",
                      style: {
                        opacity: `${Math.min(1, (opacityPct + 10) / 100).toFixed(2)}`,
                      },
                    })
                  }
                />

                <Pressable
                  onPress={() =>
                    mutateSelectedHtmlElement("Reset element style", {
                      type: "set-style",
                      style: {
                        color: "",
                        backgroundColor: "",
                        backgroundImage: "",
                        fontFamily: "",
                        fontSize: "",
                        fontWeight: "",
                        fontStyle: "",
                        textDecoration: "",
                        textTransform: "",
                        textAlign: "",
                        borderRadius: "",
                        borderWidth: "",
                        borderColor: "",
                        borderStyle: "",
                        padding: "",
                        opacity: "",
                        letterSpacing: "",
                        lineHeight: "",
                        boxShadow: "",
                        textShadow: "",
                        webkitTextStroke: "",
                        webkitBackgroundClip: "",
                        webkitTextFillColor: "",
                        filter: "",
                        backdropFilter: "",
                        mixBlendMode: "",
                        transform: "",
                        width: "",
                        height: "",
                      },
                    })
                  }
                  className="mt-1 py-2 rounded-xl bg-[#18181B] border border-[#333333] items-center"
                >
                  <Text className="text-[11px] font-bold text-[#A1A1AA]">
                    Reset Inline Styles
                  </Text>
                </Pressable>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
