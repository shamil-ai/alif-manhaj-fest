import React, { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  PanelBottom,
  PanelTop,
  Plus,
  Split,
  Trash2,
  Unlock,
} from "@/components/ui/Icons";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { makeEditorId, useEditorStore } from "@/components/editor/useEditorStore";
import {
  buildDefaultChromeConfig,
  resolveChromeConfig,
  splitChromeLayerItem,
} from "@/lib/siteEditor/chromeDefaults";
import type { ChromeBarConfig, ChromeLayerItem, ChromeRegion } from "@/lib/siteEditor/types";

export function ChromePanel({
  selectedRegion = "navbar",
  selectedItemId,
  onSelectRegion,
  onSelectItem,
}: {
  selectedRegion?: ChromeRegion;
  selectedItemId?: string | null;
  onSelectRegion?: (region: ChromeRegion) => void;
  onSelectItem?: (region: ChromeRegion, itemId: string | null) => void;
}) {
  const doc = useEditorStore((s) => s.doc);
  const commit = useEditorStore((s) => s.commit);
  const [localRegion, setLocalRegion] = useState<ChromeRegion>(selectedRegion);

  const region = selectedRegion ?? localRegion;
  const chrome = resolveChromeConfig(doc);
  const bar = chrome[region];
  const orderedItems = [...bar.items].sort((a, b) => a.order - b.order);
  const activeItem = orderedItems.find((it) => it.id === selectedItemId) ?? null;

  const updateBar = (
    label: string,
    updater: (curBar: ChromeBarConfig) => ChromeBarConfig,
    coalesceKey?: string
  ) => {
    commit(
      label,
      (prev) => {
        const curChrome = resolveChromeConfig(prev);
        return {
          ...prev,
          chrome: {
            ...curChrome,
            [region]: updater(curChrome[region]),
          },
        };
      },
      coalesceKey
    );
  };

  const updateItem = (
    itemId: string,
    label: string,
    updater: (cur: ChromeLayerItem) => ChromeLayerItem,
    coalesceKey?: string
  ) => {
    updateBar(
      label,
      (curBar) => ({
        ...curBar,
        items: curBar.items.map((it) => (it.id === itemId ? updater(it) : it)),
      }),
      coalesceKey
    );
  };

  const moveItem = (itemId: string, dir: -1 | 1) => {
    updateBar("Reorder navigation layer", (curBar) => {
      const sorted = [...curBar.items].sort((a, b) => a.order - b.order);
      const idx = sorted.findIndex((i) => i.id === itemId);
      const nextIdx = idx + dir;
      if (idx < 0 || nextIdx < 0 || nextIdx >= sorted.length) return curBar;
      const next = [...sorted];
      const [moved] = next.splice(idx, 1);
      next.splice(nextIdx, 0, moved);
      return {
        ...curBar,
        items: next.map((it, i) => ({ ...it, order: i + 1 })),
      };
    });
  };

  const handleAddLink = () => {
    const newId = `chr_${makeEditorId("el")}`;
    const newItem: ChromeLayerItem = {
      id: newId,
      kind: "link",
      label: region === "navbar" ? "New Link" : "Quick Link",
      href: "/",
      visible: true,
      color: "#1E293B",
      fontSize: region === "navbar" ? 14 : 12,
      order: orderedItems.length + 1,
    };
    updateBar("Add link layer", (curBar) => ({
      ...curBar,
      items: [...curBar.items, newItem],
    }));
    onSelectItem?.(region, newId);
  };

  const handleAddCustomText = () => {
    const newId = `chr_${makeEditorId("el")}`;
    const newItem: ChromeLayerItem = {
      id: newId,
      kind: "custom-text",
      label: "Custom Label",
      visible: true,
      color: "#475569",
      fontSize: 12,
      order: orderedItems.length + 1,
    };
    updateBar("Add text layer", (curBar) => ({
      ...curBar,
      items: [...curBar.items, newItem],
    }));
    onSelectItem?.(region, newId);
  };

  const handleResetChrome = () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Reset ${region} layers to default?`)
    ) {
      return;
    }
    const defaults = buildDefaultChromeConfig();
    commit(`Reset ${region}`, (prev) => {
      const cur = resolveChromeConfig(prev);
      return {
        ...prev,
        chrome: {
          ...cur,
          [region]: defaults[region],
        },
      };
    });
    onSelectItem?.(region, null);
  };

  return (
    <ScrollView className="flex-1 p-3">
      <View className="gap-3.5 pb-10">
        {/* Region Switcher */}
        <View className="flex-row gap-1.5 rounded-xl bg-[#121212] border border-[#262626] p-1">
          <Pressable
            onPress={() => {
              setLocalRegion("navbar");
              onSelectRegion?.("navbar");
              onSelectItem?.("navbar", null);
            }}
            className={`flex-1 min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-lg ${
              region === "navbar" ? "bg-[#FFFFFF]" : ""
            }`}
          >
            <PanelTop size={14} color={region === "navbar" ? "#000000" : "#FFFFFF"} />
            <Text
              className={`text-xs font-extrabold ${
                region === "navbar" ? "text-[#000000]" : "text-[#A1A1AA]"
              }`}
            >
              Navbar
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setLocalRegion("footer");
              onSelectRegion?.("footer");
              onSelectItem?.("footer", null);
            }}
            className={`flex-1 min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-lg ${
              region === "footer" ? "bg-[#FFFFFF]" : ""
            }`}
          >
            <PanelBottom size={14} color={region === "footer" ? "#000000" : "#FFFFFF"} />
            <Text
              className={`text-xs font-extrabold ${
                region === "footer" ? "text-[#000000]" : "text-[#A1A1AA]"
              }`}
            >
              Footer
            </Text>
          </Pressable>
        </View>

        {/* Bar Level Surface & Frosted Glass */}
        <View className="rounded-2xl border border-[#262626] bg-[#121212] p-3 gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[11px] font-black uppercase tracking-wider text-[#A1A1AA]">
              {region === "navbar" ? "Header Container" : "Footer Container"}
            </Text>
            <Pressable
              onPress={() =>
                updateBar("Toggle chrome visibility", (b) => ({
                  ...b,
                  visible: !b.visible,
                }))
              }
              className={`flex-row items-center gap-1 rounded-xl px-2.5 py-1.5 border ${
                bar.visible
                  ? "bg-[#FFFFFF] border-[#FFFFFF]"
                  : "bg-[#0A0A0A] border-[#333333]"
              }`}
            >
              {bar.visible ? (
                <Eye size={13} color="#000000" />
              ) : (
                <EyeOff size={13} color="#FFFFFF" />
              )}
              <Text
                className={`text-[10px] font-extrabold ${
                  bar.visible ? "text-[#000000]" : "text-[#A1A1AA]"
                }`}
              >
                {bar.visible ? "Visible" : "Hidden"}
              </Text>
            </Pressable>
          </View>

          <ColorPickerField
            label="Surface Background Color"
            value={bar.backgroundColor ?? "#FFFFFF"}
            onChange={(backgroundColor) =>
              updateBar(
                "Chrome background color",
                (b) => ({ ...b, backgroundColor }),
                `chr-bg-${region}`
              )
            }
          />

          <View className="flex-row items-center gap-2">
            <Pressable
              onPress={() =>
                updateBar("Toggle frosted glass", (b) => ({
                  ...b,
                  frosted: b.frosted === false,
                }))
              }
              className={`flex-1 min-h-[40px] items-center justify-center rounded-xl border ${
                bar.frosted !== false
                  ? "border-[#FFFFFF] bg-[#FFFFFF]"
                  : "border-[#262626] bg-[#0A0A0A]"
              }`}
            >
              <Text
                className={`text-[11px] font-extrabold ${
                  bar.frosted !== false ? "text-[#000000]" : "text-[#A1A1AA]"
                }`}
              >
                {bar.frosted !== false ? "Frosted Glass: ON" : "Frosted Glass: OFF"}
              </Text>
            </Pressable>

            <View className="min-h-[40px] px-2.5 flex-row items-center gap-1.5 rounded-xl border border-[#262626] bg-[#0A0A0A]">
              <Pressable
                onPress={() =>
                  updateBar("Adjust frosted opacity", (b) => {
                    const cur = Math.round((b.opacity ?? 0.88) * 100);
                    const next = cur >= 95 ? 70 : cur + 10;
                    return { ...b, opacity: next / 100 };
                  })
                }
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 4 }}
              >
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Alpha
                </Text>
              </Pressable>
              <EditableNumberValue
                value={Math.round((bar.opacity ?? 0.88) * 100)}
                min={0}
                max={100}
                step={1}
                unit="%"
                ariaLabel="Chrome surface opacity"
                onChange={(pct) =>
                  updateBar("Adjust frosted opacity", (b) => ({
                    ...b,
                    opacity: pct / 100,
                  }))
                }
              />
            </View>
          </View>

          {bar.frosted !== false && (
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Blur
                </Text>
                <EditableNumberValue
                  value={Math.round(bar.blurPx ?? 18)}
                  min={0}
                  max={64}
                  step={1}
                  unit="px"
                  ariaLabel="Chrome blur strength"
                  onChange={(blurPx) =>
                    updateBar("Change blur", (b) => ({ ...b, blurPx }))
                  }
                />
              </View>
              <View className="flex-row items-center gap-1">
                {[8, 16, 24, 32].map((px) => (
                  <Pressable
                    key={px}
                    onPress={() =>
                      updateBar("Change blur", (b) => ({ ...b, blurPx: px }))
                    }
                    className={`rounded-lg px-2.5 py-1 border ${
                      Math.round(bar.blurPx ?? 18) === px
                        ? "border-[#FFFFFF] bg-[#FFFFFF]"
                        : "border-[#262626] bg-[#0A0A0A]"
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-extrabold ${
                        Math.round(bar.blurPx ?? 18) === px ? "text-[#000000]" : "text-[#FFFFFF]"
                      }`}
                    >
                      {px}px
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {/* Brand Logo URL + Size + Gradient + Layout Alignment */}
          <View className="gap-2 pt-2 border-t border-[#262626]">
            <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
              Brand Logo Image URL (optional)
            </Text>
            <TextInput
              value={bar.logoUrl ?? ""}
              onChangeText={(logoUrl) =>
                updateBar(
                  "Logo URL",
                  (b) => ({ ...b, logoUrl: logoUrl || undefined }),
                  `chr-logo-${region}`
                )
              }
              placeholder="https://... (uses default Crest if empty)"
              placeholderTextColor="#71717A"
              className="min-h-[38px] rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 text-xs font-semibold text-[#FFFFFF]"
            />
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-1">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Logo Size
                </Text>
                <EditableNumberValue
                  value={bar.logoSize ?? 42}
                  min={16}
                  max={160}
                  step={1}
                  unit="px"
                  ariaLabel="Chrome logo size"
                  onChange={(sz) => updateBar("Logo size", (b) => ({ ...b, logoSize: sz }))}
                />
              </View>
              <View className="flex-row gap-1">
                {[32, 42, 56, 72].map((sz) => (
                  <Pressable
                    key={sz}
                    onPress={() => updateBar("Logo size", (b) => ({ ...b, logoSize: sz }))}
                    className={`rounded-lg px-2 py-1 border ${
                      (bar.logoSize ?? 42) === sz
                        ? "border-[#FFFFFF] bg-[#FFFFFF]"
                        : "border-[#262626] bg-[#0A0A0A]"
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-extrabold ${
                        (bar.logoSize ?? 42) === sz ? "text-[#000000]" : "text-[#FFFFFF]"
                      }`}
                    >
                      {sz}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {region === "footer" && (
            <View className="gap-2.5 pt-2 border-t border-[#262626]">
              <View className="flex-row items-center justify-between">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Footer Alignment
                </Text>
                <View className="flex-row gap-1">
                  {(["split", "left", "center"] as const).map((al) => (
                    <Pressable
                      key={al}
                      onPress={() =>
                        updateBar("Footer align", (b) => ({ ...b, alignment: al }))
                      }
                      className={`rounded-lg px-2.5 py-1 border ${
                        (bar.alignment ?? "split") === al
                          ? "border-[#FFFFFF] bg-[#FFFFFF]"
                          : "border-[#262626] bg-[#0A0A0A]"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold uppercase ${
                          (bar.alignment ?? "split") === al ? "text-[#000000]" : "text-[#FFFFFF]"
                        }`}
                      >
                        {al}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1">
                  <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                    Footer Padding
                  </Text>
                  <EditableNumberValue
                    value={bar.paddingY ?? 32}
                    min={0}
                    max={160}
                    step={1}
                    unit="px"
                    ariaLabel="Footer vertical padding"
                    onChange={(py) => updateBar("Footer padding", (b) => ({ ...b, paddingY: py }))}
                  />
                </View>
                <View className="flex-row gap-1">
                  {[16, 28, 40, 56].map((py) => (
                    <Pressable
                      key={py}
                      onPress={() =>
                        updateBar("Footer padding", (b) => ({ ...b, paddingY: py }))
                      }
                      className={`rounded-lg px-2 py-1 border ${
                        (bar.paddingY ?? 32) === py
                          ? "border-[#FFFFFF] bg-[#FFFFFF]"
                          : "border-[#262626] bg-[#0A0A0A]"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold ${
                          (bar.paddingY ?? 32) === py ? "text-[#000000]" : "text-[#FFFFFF]"
                        }`}
                      >
                        {py}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View className="flex-row items-center justify-between">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Gradient Background
                </Text>
                <View className="flex-row flex-wrap gap-1">
                  {[
                    { label: "Solid", val: undefined },
                    { label: "Sky", val: "linear-gradient(135deg, #EFF6FF 0%, #E0F2FE 100%)" },
                    { label: "Rose", val: "linear-gradient(135deg, #FDF2F8 0%, #FFF1F2 100%)" },
                    { label: "Dark", val: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)" },
                  ].map((g) => (
                    <Pressable
                      key={g.label}
                      onPress={() =>
                        updateBar("Footer gradient", (b) => ({ ...b, gradientBg: g.val }))
                      }
                      className={`rounded-lg px-2 py-1 border ${
                        (bar.gradientBg ?? undefined) === g.val
                          ? "border-[#FFFFFF] bg-[#FFFFFF]"
                          : "border-[#262626] bg-[#0A0A0A]"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold ${
                          (bar.gradientBg ?? undefined) === g.val ? "text-[#000000]" : "text-[#FFFFFF]"
                        }`}
                      >
                        {g?.label ?? ""}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <Pressable
                onPress={() =>
                  updateBar("Toggle Back to Top", (b) => ({
                    ...b,
                    backToTopVisible: b.backToTopVisible === false ? true : false,
                  }))
                }
                className={`min-h-[38px] rounded-xl border items-center justify-center ${
                  bar.backToTopVisible !== false
                    ? "border-[#FFFFFF] bg-[#FFFFFF]"
                    : "border-[#262626] bg-[#0A0A0A]"
                }`}
              >
                <Text
                  className={`text-[11px] font-extrabold ${
                    bar.backToTopVisible !== false ? "text-[#000000]" : "text-[#A1A1AA]"
                  }`}
                >
                  {bar.backToTopVisible !== false
                    ? "Back to Top Button: VISIBLE"
                    : "Back to Top Button: HIDDEN"}
                </Text>
              </Pressable>

              <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                Add Social Action Button
              </Text>
              <View className="flex-row flex-wrap gap-1.5">
                {(
                  [
                    { key: "instagram", label: "Instagram", bg: "#E1306C", href: "https://instagram.com/" },
                    { key: "youtube", label: "YouTube", bg: "#FF0000", href: "https://youtube.com/" },
                    { key: "whatsapp", label: "WhatsApp", bg: "#00A878", href: "https://wa.me/" },
                    { key: "mail", label: "Email", bg: "#0038FF", href: "mailto:hello@example.com" },
                    { key: "phone", label: "Phone", bg: "#FF5500", href: "tel:+910000000000" },
                  ] as const
                ).map((soc) => (
                  <Pressable
                    key={soc.key}
                    onPress={() => {
                      const newId = `chr_${makeEditorId("el")}`;
                      updateBar(`Add ${soc.label}`, (b) => ({
                        ...b,
                        items: [
                          ...b.items,
                          {
                            id: newId,
                            kind: "social",
                            socialKey: soc.key,
                            label: soc.label,
                            href: soc.href,
                            bgColor: soc.bg,
                            color: "#FFFFFF",
                            visible: true,
                            order: b.items.length + 1,
                          },
                        ],
                      }));
                      onSelectItem?.("footer", newId);
                    }}
                    className="rounded-xl px-2.5 py-1.5 border border-[#262626] bg-[#0A0A0A]"
                  >
                    <Text className="text-[10px] font-extrabold text-[#FFFFFF]">
                      + {soc.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View className="flex-row gap-2">
          <Pressable
            onPress={handleAddLink}
            className="flex-1 min-h-[40px] flex-row items-center justify-center gap-1 rounded-xl border border-[#FFFFFF] bg-[#FFFFFF] px-2.5"
          >
            <Plus size={13} color="#000000" />
            <Text className="text-[11px] font-extrabold text-[#000000]">
              Add Link
            </Text>
          </Pressable>
          <Pressable
            onPress={handleAddCustomText}
            className="flex-1 min-h-[40px] flex-row items-center justify-center gap-1 rounded-xl border border-[#262626] bg-[#121212] px-2.5"
          >
            <Plus size={13} color="#FFFFFF" />
            <Text className="text-[11px] font-extrabold text-[#FFFFFF]">
              Add Text
            </Text>
          </Pressable>
        </View>

        {/* Active Selected Item Inspector */}
        {activeItem && (
          <View className="rounded-2xl border border-[#FFFFFF] bg-[#121212] p-3 gap-2.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-black uppercase tracking-wider text-[#FFFFFF]">
                Editing: {activeItem.kind}
              </Text>
              <Pressable
                onPress={() =>
                  updateBar("Split chrome item", (b) => ({
                    ...b,
                    items: splitChromeLayerItem(b.items, activeItem.id),
                  }))
                }
                className="flex-row items-center gap-1 rounded-lg bg-[#0A0A0A] border border-[#333333] px-2.5 py-1"
              >
                <Split size={12} color="#FFFFFF" />
                <Text className="text-[10px] font-extrabold text-[#FFFFFF]">
                  Split / Ungroup
                </Text>
              </Pressable>
            </View>

            <View className="gap-1">
              <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                Label / Text
              </Text>
              <TextInput
                value={activeItem?.label ?? ""}
                onChangeText={(txt) =>
                  updateItem(
                    activeItem.id,
                    "Edit chrome text",
                    (cur) => ({ ...cur, label: txt }),
                    `chr-lbl-${activeItem.id}`
                  )
                }
                className="min-h-[40px] rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 text-xs font-bold text-[#FFFFFF]"
              />
            </View>

            {(activeItem.sublabel !== undefined ||
              activeItem.kind === "organizer" ||
              activeItem.kind === "subtitle") && (
              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Sub-label / Prefix
                </Text>
                <TextInput
                  value={activeItem.sublabel ?? ""}
                  onChangeText={(txt) =>
                    updateItem(
                      activeItem.id,
                      "Edit chrome sublabel",
                      (cur) => ({ ...cur, sublabel: txt }),
                      `chr-sub-${activeItem.id}`
                    )
                  }
                  className="min-h-[40px] rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 text-xs font-bold text-[#FFFFFF]"
                />
              </View>
            )}

            {(activeItem.kind === "link" ||
              activeItem.kind === "title" ||
              activeItem.kind === "find-me" ||
              activeItem.kind === "social") && (
              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                  Link URL / Route
                </Text>
                <TextInput
                  value={activeItem.href ?? ""}
                  placeholder="/results or https://..."
                  placeholderTextColor="#71717A"
                  onChangeText={(txt) =>
                    updateItem(
                      activeItem.id,
                      "Edit chrome URL",
                      (cur) => ({ ...cur, href: txt }),
                      `chr-href-${activeItem.id}`
                    )
                  }
                  className="min-h-[40px] rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 text-xs font-semibold text-[#FFFFFF]"
                />
              </View>
            )}

            <ColorPickerField
              label="Text / Icon Color"
              value={activeItem.color ?? "#0F172A"}
              onChange={(color) =>
                updateItem(
                  activeItem.id,
                  "Chrome item color",
                  (cur) => ({ ...cur, color }),
                  `chr-col-${activeItem.id}`
                )
              }
            />

            {(activeItem.bgColor ||
              activeItem.kind === "badge" ||
              activeItem.kind === "portal-cta" ||
              activeItem.kind === "find-me" ||
              activeItem.kind === "social") && (
              <ColorPickerField
                label="Pill / Button Background"
                value={activeItem.bgColor ?? "#0038FF"}
                onChange={(bgColor) =>
                  updateItem(
                    activeItem.id,
                    "Chrome item background",
                    (cur) => ({ ...cur, bgColor }),
                    `chr-bgcol-${activeItem.id}`
                  )
                }
              />
            )}

            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
                Font Size
              </Text>
              <View className="flex-row items-center gap-1.5">
                <Pressable
                  onPress={() =>
                    updateItem(activeItem.id, "Font size", (cur) => ({
                      ...cur,
                      fontSize: Math.max(9, (cur.fontSize ?? 14) - 1),
                    }))
                  }
                  className="h-8 w-8 items-center justify-center rounded-lg border border-[#262626] bg-[#0A0A0A]"
                >
                  <Text className="text-xs font-black text-white">-</Text>
                </Pressable>
                <View className="min-w-[56px] items-center justify-center">
                  <EditableNumberValue
                    value={activeItem.fontSize ?? 14}
                    min={9}
                    max={72}
                    step={1}
                    unit="px"
                    ariaLabel="Chrome item font size"
                    onChange={(fontSize) =>
                      updateItem(activeItem.id, "Font size", (cur) => ({
                        ...cur,
                        fontSize,
                      }))
                    }
                  />
                </View>
                <Pressable
                  onPress={() =>
                    updateItem(activeItem.id, "Font size", (cur) => ({
                      ...cur,
                      fontSize: Math.min(72, (cur.fontSize ?? 14) + 1),
                    }))
                  }
                  className="h-8 w-8 items-center justify-center rounded-lg border border-[#262626] bg-[#0A0A0A]"
                >
                  <Text className="text-xs font-black text-white">+</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}

        {/* Independent Layer Stack */}
        <View className="gap-1.5">
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
            Independent {region} Layers ({orderedItems.length})
          </Text>
          {orderedItems.map((item, idx) => {
            const selected = item.id === selectedItemId;
            return (
              <View
                key={item.id}
                className={`rounded-2xl border p-2 gap-1 ${
                  selected
                    ? "border-[#FFFFFF] bg-[#1A1A1A]"
                    : "border-[#262626] bg-[#121212]"
                }`}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <Pressable
                    onPress={() => onSelectItem?.(region, selected ? null : item.id)}
                    className="flex-1 min-h-[38px] justify-center"
                  >
                    <View className="flex-row items-center gap-1.5">
                      <View className="rounded-md bg-[#262626] px-1.5 py-0.5">
                        <Text className="text-[9px] font-black uppercase text-[#FFFFFF]">
                          {item.kind}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={1}
                        className={`text-xs font-bold flex-1 ${
                          item.visible ? "text-[#FFFFFF]" : "text-[#A1A1AA] line-through"
                        }`}
                      >
                        {item?.label ?? ""}
                      </Text>
                    </View>
                  </Pressable>
                </View>

                <View className="flex-row items-center gap-1">
                  <Pressable
                    onPress={() =>
                      updateItem(item.id, "Toggle chrome layer", (cur) => ({
                        ...cur,
                        visible: !cur.visible,
                      }))
                    }
                    className="h-8 w-8 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    {item.visible ? (
                      <Eye size={13} color="#FFFFFF" />
                    ) : (
                      <EyeOff size={13} color="#A1A1AA" />
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      updateItem(item.id, "Lock chrome layer", (cur) => ({
                        ...cur,
                        locked: !cur.locked,
                      }))
                    }
                    className="h-8 w-8 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    {item.locked ? (
                      <Lock size={13} color="#FFFFFF" />
                    ) : (
                      <Unlock size={13} color="#A1A1AA" />
                    )}
                  </Pressable>
                  <Pressable
                    disabled={idx === 0}
                    onPress={() => moveItem(item.id, -1)}
                    className="h-8 w-8 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    <ChevronUp size={13} color={idx === 0 ? "#52525B" : "#FFFFFF"} />
                  </Pressable>
                  <Pressable
                    disabled={idx === orderedItems.length - 1}
                    onPress={() => moveItem(item.id, 1)}
                    className="h-8 w-8 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    <ChevronDown
                      size={13}
                      color={idx === orderedItems.length - 1 ? "#52525B" : "#FFFFFF"}
                    />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      updateBar("Split chrome item", (b) => ({
                        ...b,
                        items: splitChromeLayerItem(b.items, item.id),
                      }))
                    }
                    accessibilityLabel="Split layer"
                    className="h-8 px-2 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    <Split size={12} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    disabled={Boolean(item.locked)}
                    onPress={() => {
                      updateBar("Delete chrome layer", (b) => ({
                        ...b,
                        items: b.items.filter((x) => x.id !== item.id),
                      }));
                      if (selectedItemId === item.id) onSelectItem?.(region, null);
                    }}
                    className="h-8 w-8 items-center justify-center rounded-lg bg-[#0A0A0A] border border-[#262626]"
                  >
                    <Trash2 size={13} color={item.locked ? "#52525B" : "#FFFFFF"} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>

        <Pressable
          onPress={handleResetChrome}
          className="min-h-[40px] items-center justify-center rounded-xl border border-[#262626] bg-[#121212]"
        >
          <Text className="text-[11px] font-extrabold text-[#A1A1AA]">
            Reset {region} layers to default
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
