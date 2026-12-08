import React, { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { DrawerProps } from "../registry";
import type { ElementIconConfig, ProStyleConfig, SiteElement } from "@/lib/siteEditor/types";
import {
  ELEMENT_ICONS,
  HARMONIOUS_COLOR_PALETTES,
  getContextualIconAndColor,
  makeDefaultProStyle,
  type ElementIconDef,
} from "@/lib/siteEditor/elementIcons";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
  TouchSlider,
} from "./DrawerPrimitives";

const POSITIONS: { id: ElementIconConfig["position"]; label: string }[] = [
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
  { id: "top", label: "Top" },
  { id: "center", label: "Center" },
];

const CATEGORIES: ("All" | ElementIconDef["category"])[] = [
  "All",
  "Awards",
  "Navigation",
  "Festival",
  "Media",
  "Decor",
];

function applyNativeColorSync(
  cur: SiteElement,
  nextBg?: string,
  nextBorder?: string,
  nextBorderWidth?: number
): Record<string, unknown> {
  const nextProps: Record<string, unknown> = { ...(cur.props ?? {}) };

  if (nextBg !== undefined) {
    if (cur.kind === "shape") {
      nextProps.fill = nextBg;
      nextProps.fillColor = nextBg;
    } else if (cur.kind === "smart") {
      nextProps.bgColor = nextBg;
    } else if (cur.kind === "sticker") {
      nextProps.color = nextBg;
      nextProps.fillColor = nextBg;
    } else if (cur.kind === "text") {
      nextProps.background = nextBg;
    }
  }

  if (nextBorder !== undefined) {
    if (cur.kind === "shape") {
      nextProps.stroke = nextBorder;
    } else if (cur.kind === "smart") {
      nextProps.borderColor = nextBorder;
    }
  }

  if (nextBorderWidth !== undefined && cur.kind === "shape") {
    nextProps.strokeWidth = nextBorderWidth;
  }

  return nextProps;
}

/**
 * Inspector drawer for attaching vector icons and harmonious colors to any element.
 */
export function IconColorDrawer({ ctx }: DrawerProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<"All" | ElementIconDef["category"]>("All");

  const filteredIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ELEMENT_ICONS.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (!q) return true;
      return (
        (item.label ?? "").toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const ps = makeDefaultProStyle(el.proStyle);
  const currentIcon: ElementIconConfig = ps.icon ?? {
    name: "none",
    position: "left",
    size: 16,
    color: "#FFFFFF",
  };

  const commitStyle = (
    label: string,
    producer: (cur: SiteElement, curPs: ProStyleConfig) => {
      proStyle: ProStyleConfig;
      props?: Record<string, unknown>;
    },
    coalesceKey?: string
  ) => {
    ctx.commit(
      label,
      (doc) =>
        updateElementInDoc(doc, sec.id, ctx.breakpoint, el.id, (cur) => {
          const curPs = makeDefaultProStyle(cur.proStyle);
          const next = producer(cur, curPs);
          return {
            ...cur,
            proStyle: next.proStyle,
            ...(next.props ? { props: next.props } : {}),
          };
        }),
      coalesceKey
    );
  };

  const previewStyle = (
    producer: (cur: SiteElement, curPs: ProStyleConfig) => ProStyleConfig
  ) => {
    ctx.preview((doc) =>
      updateElementInDoc(doc, sec.id, ctx.breakpoint, el.id, (cur) => {
        const curPs = makeDefaultProStyle(cur.proStyle);
        return { ...cur, proStyle: producer(cur, curPs) };
      })
    );
  };

  const updateIcon = (
    patch: Partial<ElementIconConfig>,
    label = "Update Icon",
    coalesceKey?: string
  ) => {
    commitStyle(
      label,
      (_cur, curPs) => {
        const base: ElementIconConfig = curPs.icon ?? {
          name: "sparkles",
          position: "left",
          size: 16,
          color: "#FFFFFF",
        };
        return {
          proStyle: {
            ...curPs,
            icon: { ...base, ...patch },
          },
        };
      },
      coalesceKey
    );
  };

  const applySmartAuto = () => {
    const labelStr = String(el.props?.label ?? el.props?.text ?? el.name ?? "");
    const hrefStr = String(el.props?.href ?? ps.link?.url ?? "");
    const suggested = getContextualIconAndColor(labelStr, hrefStr);
    commitStyle("Smart Icon & Color", (cur, curPs) => ({
      proStyle: {
        ...curPs,
        bgColor: suggested.bgColor,
        borderColor: suggested.borderColor,
        borderWidth: curPs.borderWidth && curPs.borderWidth > 0 ? curPs.borderWidth : 1,
        icon: {
          name: suggested.iconName,
          position: curPs.icon?.position ?? "left",
          size: curPs.icon?.size ?? 16,
          color: suggested.color,
          badgeBg: curPs.icon?.badgeBg,
        },
      },
      props: applyNativeColorSync(cur, suggested.bgColor, suggested.borderColor, 1),
    }));
    ctx.onShowToast("Applied contextual icon & color");
  };

  const resolvedBg =
    ps.bgColor ??
    (typeof el.props?.bgColor === "string"
      ? el.props.bgColor
      : typeof el.props?.fill === "string"
      ? el.props.fill
      : typeof el.props?.fillColor === "string"
      ? el.props.fillColor
      : "#0038FF");

  const resolvedBorder =
    ps.borderColor ??
    (typeof el.props?.borderColor === "string"
      ? el.props.borderColor
      : typeof el.props?.stroke === "string"
      ? el.props.stroke
      : "#3B82F6");

  return (
    <View className="gap-4">
      <View className="flex-row items-center justify-between gap-2">
        <DrawerSectionLabel>Harmonious Palettes</DrawerSectionLabel>
        <DrawerPillButton label="Auto Match" onPress={applySmartAuto} />
      </View>

      <View className="flex-row flex-wrap gap-2">
        {HARMONIOUS_COLOR_PALETTES.map((pal) => {
          const active =
            ps.bgColor?.toLowerCase() === pal.bgColor.toLowerCase() &&
            currentIcon.color?.toLowerCase() === pal.iconColor.toLowerCase();
          return (
            <Pressable
              key={pal.id}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onPress={(e) => {
                e.stopPropagation();
                commitStyle(
                  `Palette ${pal.label}`,
                  (cur, curPs) => ({
                    proStyle: {
                      ...curPs,
                      bgColor: pal.bgColor,
                      borderColor: pal.borderColor,
                      borderWidth:
                        curPs.borderWidth && curPs.borderWidth > 0
                          ? curPs.borderWidth
                          : 1,
                      icon: curPs.icon
                        ? { ...curPs.icon, color: pal.iconColor }
                        : {
                            name: "sparkles",
                            position: "left",
                            size: 16,
                            color: pal.iconColor,
                          },
                    },
                    props: applyNativeColorSync(cur, pal.bgColor, pal.borderColor, 1),
                  }),
                  "el.palette"
                );
              }}
              className={`flex-row items-center gap-2 px-2.5 py-2 rounded-xl border ${
                active
                  ? "border-[#FFFFFF] bg-[#FFFFFF]"
                  : "border-[#262626] bg-[#121212]"
              }`}
            >
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 6,
                  backgroundColor: pal.bgColor,
                  borderWidth: 2,
                  borderColor: pal.borderColor,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: pal.iconColor,
                  }}
                />
              </View>
              <Text className={`text-xs font-bold ${active ? "text-[#000000]" : "text-[#FFFFFF]"}`}>
                {pal?.label ?? ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Icon Picker */}
      <DrawerSectionLabel>Vector Icon</DrawerSectionLabel>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search icons (trophy, calendar, medal, mic...)"
        placeholderTextColor="#64748B"
        className="px-3 py-2 rounded-xl border border-[#262B36] bg-[#0F1115] text-xs font-semibold text-[#F8FAFC]"
      />

      <View className="flex-row flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <DrawerPillButton
            key={cat}
            label={cat}
            active={category === cat}
            onPress={() => setCategory(cat)}
          />
        ))}
      </View>

      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="None"
          active={!currentIcon.name || currentIcon.name === "none"}
          onPress={() =>
            commitStyle("Remove Icon", (_cur, curPs) => ({
              proStyle: { ...curPs, icon: undefined },
            }))
          }
        />
        {filteredIcons.map((item) => {
          const IconComp = item.Component;
          const active = currentIcon.name === item.id;
          return (
            <Pressable
              key={item.id}
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onPress={(e) => {
                e.stopPropagation();
                updateIcon(
                  {
                    name: item.id,
                    position: currentIcon.position ?? "left",
                    size: currentIcon.size ?? 16,
                    color: currentIcon.color ?? "#FFFFFF",
                  },
                  `Icon: ${item.label}`,
                  "el.iconPick"
                );
              }}
              className={`min-w-[68px] px-2.5 py-2 rounded-xl border items-center justify-center gap-1 ${
                active
                  ? "border-[#FFFFFF] bg-[#FFFFFF]"
                  : "border-[#262626] bg-[#121212]"
              }`}
            >
              <IconComp size={16} color={active ? "#000000" : "#FFFFFF"} />
              <Text
                className={`text-[10px] font-bold ${
                  active ? "text-[#000000]" : "text-[#A1A1AA]"
                }`}
                numberOfLines={1}
              >
                {item?.label ?? ""}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Icon Placement & Size */}
      {currentIcon.name && currentIcon.name !== "none" && (
        <View className="gap-3 p-3 rounded-xl border border-[#262B36] bg-[#0F1115]">
          <DrawerSectionLabel>Icon Placement & Size</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-2">
            {POSITIONS.map((pos) => (
              <DrawerPillButton
                key={pos.id}
                label={pos.label}
                active={currentIcon.position === pos.id}
                onPress={() =>
                  updateIcon(
                    { position: pos.id },
                    `Icon Position: ${pos.label}`,
                    "el.iconPos"
                  )
                }
              />
            ))}
          </View>

          <TouchSlider
            label="Icon Size"
            value={currentIcon.size ?? 16}
            min={10}
            max={48}
            step={1}
            unit="px"
            defaultValue={16}
            onChange={(val) =>
              previewStyle((_cur, curPs) => ({
                ...curPs,
                icon: {
                  ...(curPs.icon ?? {
                    name: currentIcon.name,
                    position: "left",
                    color: "#FFFFFF",
                  }),
                  size: val,
                },
              }))
            }
            onChangeEnd={(val) =>
              updateIcon({ size: val }, "Resize Icon", "el.iconSize")
            }
          />

          <ColorPickerField
            label="Icon Color"
            value={currentIcon.color ?? "#FFFFFF"}
            onChange={(c) => updateIcon({ color: c }, "Icon Color", "el.iconColor")}
          />

          <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-extrabold uppercase text-[#9AA3B2]">
                Icon Halo Badge
              </Text>
              {currentIcon.badgeBg && (
                <Pressable
                  onPointerDown={(e) => e.stopPropagation()}
                  onPress={(e) => {
                    e.stopPropagation();
                    updateIcon(
                      { badgeBg: undefined },
                      "Clear Icon Badge",
                      "el.iconBadgeClear"
                    );
                  }}
                >
                  <Text className="text-[10px] font-bold text-[#EF4444]">Clear</Text>
                </Pressable>
              )}
            </View>
            <ColorPickerField
              label="Icon Badge Background"
              value={currentIcon.badgeBg ?? "rgba(255,255,255,0.16)"}
              onChange={(c) =>
                updateIcon({ badgeBg: c }, "Icon Badge Fill", "el.iconBadge")
              }
            />
          </View>
        </View>
      )}

      {/* Element Fill & Border */}
      <View className="gap-3 p-3 rounded-xl border border-[#262B36] bg-[#0F1115]">
        <View className="flex-row items-center justify-between">
          <DrawerSectionLabel>Container Fill & Border</DrawerSectionLabel>
          {(ps.bgColor || ps.borderColor || (ps.borderWidth ?? 0) > 0) && (
            <Pressable
              onPointerDown={(e) => e.stopPropagation()}
              onPress={(e) => {
                e.stopPropagation();
                commitStyle("Reset Fill & Border", (_cur, curPs) => ({
                  proStyle: {
                    ...curPs,
                    bgColor: undefined,
                    borderColor: undefined,
                    borderWidth: undefined,
                  },
                }));
              }}
            >
              <Text className="text-[11px] font-bold text-[#EF4444]">Reset Colors</Text>
            </Pressable>
          )}
        </View>

        <ColorPickerField
          label="Background Fill"
          value={resolvedBg}
          onChange={(c) =>
            commitStyle(
              "Background Fill",
              (cur, curPs) => ({
                proStyle: { ...curPs, bgColor: c },
                props: applyNativeColorSync(cur, c, undefined, undefined),
              }),
              "el.bgFill"
            )
          }
        />

        <ColorPickerField
          label="Border Color"
          value={resolvedBorder}
          onChange={(c) =>
            commitStyle(
              "Border Color",
              (cur, curPs) => ({
                proStyle: {
                  ...curPs,
                  borderColor: c,
                  borderWidth:
                    curPs.borderWidth && curPs.borderWidth > 0 ? curPs.borderWidth : 1,
                },
                props: applyNativeColorSync(
                  cur,
                  undefined,
                  c,
                  curPs.borderWidth && curPs.borderWidth > 0 ? curPs.borderWidth : 1
                ),
              }),
              "el.borderColor"
            )
          }
        />

        <DrawerStepper
          label="Border Width"
          value={ps.borderWidth ?? 0}
          min={0}
          max={12}
          step={1}
          unit="px"
          defaultValue={0}
          onChange={(w) =>
            previewStyle((_cur, curPs) => ({
              ...curPs,
              borderWidth: w,
            }))
          }
          onChangeEnd={(w) =>
            commitStyle(
              "Border Width",
              (cur, curPs) => ({
                proStyle: { ...curPs, borderWidth: w },
                props: applyNativeColorSync(cur, undefined, undefined, w),
              }),
              "el.borderWidth"
            )
          }
        />
      </View>
    </View>
  );
}
