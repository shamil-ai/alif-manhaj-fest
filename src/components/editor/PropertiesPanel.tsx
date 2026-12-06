import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  cloneElementWithOffset,
  getActiveArtboard,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { measureTextAutoHeight } from "@/components/editor/InlineTextEditor";
import { canSplitTextElement, splitTextElement } from "@/components/editor/textSplitHelper";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { FONT_ALLOW_LIST, resolveFontEntry } from "@/lib/siteEditor/fonts";
import { sanitizeElementProps, sanitizeLink } from "@/lib/siteEditor/validate";

function NumberStepper({
  label,
  value,
  onChange,
  step = 1,
  min = -10000,
  max = 10000,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const [textVal, setTextVal] = useState(String(value));
  const focusedRef = useRef(false);

  useEffect(() => {
    if (!focusedRef.current) {
      setTextVal(String(value));
    }
  }, [value]);

  return (
    <View className="flex-1 min-w-[115px] gap-1">
      <Text className="text-[10px] font-extrabold uppercase text-slate-500">
        {label}
      </Text>
      <View className="flex-row items-center rounded-xl border border-slate-200 bg-white overflow-hidden min-h-[44px]">
        <Pressable
          onPress={() => onChange(clamp(value - step))}
          accessibilityLabel={`Decrease ${label}`}
          className="min-h-[44px] min-w-[38px] items-center justify-center bg-slate-50 border-r border-slate-200"
        >
          <Text className="text-sm font-black text-slate-700">-</Text>
        </Pressable>
        <TextInput
          value={textVal}
          keyboardType="numeric"
          inputMode="decimal"
          onFocus={() => {
            focusedRef.current = true;
          }}
          onChangeText={(txt) => {
            setTextVal(txt);
            if (txt.trim() === "" || txt === "-" || txt.endsWith(".")) return;
            const parsed = Number(txt);
            if (Number.isFinite(parsed)) onChange(clamp(parsed));
          }}
          onBlur={() => {
            focusedRef.current = false;
            const parsed = Number(textVal);
            if (Number.isFinite(parsed) && textVal.trim() !== "") {
              const clamped = clamp(parsed);
              onChange(clamped);
              setTextVal(String(clamped));
            } else {
              setTextVal(String(value));
            }
          }}
          className="flex-1 text-center text-xs font-bold text-[#0F172A] px-1"
        />
        <Pressable
          onPress={() => onChange(clamp(value + step))}
          accessibilityLabel={`Increase ${label}`}
          className="min-h-[44px] min-w-[38px] items-center justify-center bg-slate-50 border-l border-slate-200"
        >
          <Text className="text-sm font-black text-slate-700">+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function PropertiesPanel({
  keepRatio,
  onToggleKeepRatio,
  onOpenAssetPicker,
  onStartCrop,
}: {
  keepRatio: boolean;
  onToggleKeepRatio: () => void;
  onOpenAssetPicker?: (mode: "replace-image" | "artboard-bg") => void;
  onStartCrop?: (elementId: string) => void;
}) {
  const doc = useEditorStore((s) => s.doc);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const selectElement = useEditorStore((s) => s.selectElement);
  const commit = useEditorStore((s) => s.commit);

  const [linkDraft, setLinkDraft] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [nudgeStep, setNudgeStep] = useState<1 | 10>(1);
  const repeatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopNudgeRepeat = () => {
    if (repeatTimer.current) {
      clearTimeout(repeatTimer.current);
      repeatTimer.current = null;
    }
    if (repeatInterval.current) {
      clearInterval(repeatInterval.current);
      repeatInterval.current = null;
    }
  };

  useEffect(() => {
    setLinkDraft(null);
    setLinkError(null);
    stopNudgeRepeat();
  }, [selectedElementId]);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    window.addEventListener("pointerup", stopNudgeRepeat);
    window.addEventListener("pointercancel", stopNudgeRepeat);
    return () => {
      stopNudgeRepeat();
      window.removeEventListener("pointerup", stopNudgeRepeat);
      window.removeEventListener("pointercancel", stopNudgeRepeat);
    };
  }, []);

  const section = doc.sections.find((s) => s.id === selectedSectionId);
  const artboard = getActiveArtboard(section, breakpoint);
  const element = artboard?.elements.find((e) => e.id === selectedElementId);

  if (!section) {
    return (
      <View className="p-4">
        <Text className="text-xs font-semibold text-slate-500">
          Select a section or element to edit its properties.
        </Text>
      </View>
    );
  }

  if (section.kind === "builtin") {
    return (
      <View className="p-4 gap-3">
        <Text className="text-xs font-extrabold uppercase text-[#0038FF]">
          Built-in Section
        </Text>
        <Text className="text-xs text-slate-600">
          Section type: {section.builtinType}. Use the Sections panel to reorder,
          hide, or delete this section.
        </Text>
      </View>
    );
  }

  if (!artboard) return null;

  const missingDesktop =
    breakpoint === "desktop" && !section.artboards?.desktop;

  // Artboard properties when no element is selected
  if (!element) {
    const bg = artboard.background ?? {};
    return (
      <ScrollView className="flex-1 p-3.5">
        <View className="gap-4 pb-8">
          {missingDesktop && (
            <View className="rounded-2xl border border-amber-300 bg-amber-50 p-3 gap-2">
              <Text className="text-xs font-bold text-amber-900">
                Desktop uses the mobile layout scaled up
              </Text>
              <Pressable
                onPress={() =>
                  commit("Create desktop layout", (prev) => ({
                    ...prev,
                    sections: prev.sections.map((s) => {
                      if (s.id !== section.id || !s.artboards) return s;
                      return {
                        ...s,
                        artboards: {
                          ...s.artboards,
                          desktop: {
                            ...s.artboards.mobile,
                            width: 1280,
                            elements: s.artboards.mobile.elements.map((e) => ({
                              ...e,
                              props: { ...e.props },
                            })),
                          },
                        },
                      };
                    }),
                  }))
                }
                className="min-h-[44px] items-center justify-center rounded-xl bg-[#0038FF] px-3"
              >
                <Text className="text-xs font-extrabold text-white">
                  Create desktop layout
                </Text>
              </Pressable>
            </View>
          )}

          <View className="gap-1">
            <Text className="text-[10px] font-extrabold uppercase text-slate-500">
              Section Name
            </Text>
            <TextInput
              value={section.name}
              onChangeText={(txt) =>
                commit(
                  "Rename section",
                  (prev) => ({
                    ...prev,
                    sections: prev.sections.map((s) =>
                      s.id === section.id ? { ...s, name: txt } : s
                    ),
                  }),
                  `sec-name-${section.id}`
                )
              }
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#0F172A]"
            />
          </View>

          <NumberStepper
            label="Artboard Height (px)"
            value={artboard.height}
            min={100}
            max={6000}
            step={10}
            onChange={(h) =>
              commit(
                "Resize artboard height",
                (prev) =>
                  updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                    ...ab,
                    height: Math.round(h),
                  })),
                `ab-height-${section.id}`
              )
            }
          />

          <ColorPickerField
            label="Background Color"
            value={bg.color ?? "#FFFFFF"}
            onChange={(color) =>
              commit(
                "Artboard background color",
                (prev) =>
                  updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                    ...ab,
                    background: { ...ab.background, color },
                  })),
                `ab-bg-${section.id}`
              )
            }
          />

          <View className="gap-2 border-t border-slate-200 pt-3">
            <Text className="text-[10px] font-extrabold uppercase text-[#0038FF]">
              Background Image
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => onOpenAssetPicker?.("artboard-bg")}
                className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-[#0038FF]/30 bg-[#0038FF]/10 px-3"
              >
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  {bg.path ? "Change Image" : "Choose Image"}
                </Text>
              </Pressable>
              {bg.path && (
                <Pressable
                  onPress={() =>
                    commit("Clear background image", (prev) =>
                      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                        ...ab,
                        background: { ...ab.background, path: undefined, assetId: undefined },
                      }))
                    )
                  }
                  className="min-h-[44px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3"
                >
                  <Text className="text-xs font-extrabold text-rose-600">
                    Clear
                  </Text>
                </Pressable>
              )}
            </View>

            {bg.path && (
              <>
                <View className="flex-row gap-2">
                  {(["cover", "contain"] as const).map((fit) => (
                    <Pressable
                      key={fit}
                      onPress={() =>
                        commit("Background fit", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            background: { ...ab.background, fit },
                          }))
                        )
                      }
                      className={`flex-1 min-h-[44px] items-center justify-center rounded-xl border ${
                        (bg.fit ?? "cover") === fit
                          ? "border-[#0038FF] bg-[#0038FF] text-white"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold capitalize ${
                          (bg.fit ?? "cover") === fit
                            ? "text-white"
                            : "text-slate-700"
                        }`}
                      >
                        {fit}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <ColorPickerField
                  label="Overlay Tint Color"
                  value={bg.overlay?.color ?? "#000000"}
                  onChange={(color) =>
                    commit(
                      "Background overlay color",
                      (prev) =>
                        updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                          ...ab,
                          background: {
                            ...ab.background,
                            overlay: {
                              color,
                              opacity: ab.background?.overlay?.opacity ?? 0.25,
                            },
                          },
                        })),
                      `ab-ov-col-${section.id}`
                    )
                  }
                />

                <NumberStepper
                  label="Overlay Opacity (%)"
                  value={Math.round((bg.overlay?.opacity ?? 0) * 100)}
                  min={0}
                  max={100}
                  step={5}
                  onChange={(pct) =>
                    commit(
                      "Background overlay opacity",
                      (prev) =>
                        updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                          ...ab,
                          background: {
                            ...ab.background,
                            overlay: {
                              color: ab.background?.overlay?.color ?? "#000000",
                              opacity: Math.min(1, Math.max(0, pct / 100)),
                            },
                          },
                        })),
                      `ab-ov-op-${section.id}`
                    )
                  }
                />
              </>
            )}
          </View>
        </View>
      </ScrollView>
    );
  }

  const updateProps = (
    patch: Record<string, unknown>,
    label: string,
    coalesceKey?: string
  ) => {
    commit(
      label,
      (prev) =>
        updateElementInDoc(prev, section.id, breakpoint, element.id, (cur) => {
          const nextProps = sanitizeElementProps(cur.kind, {
            ...cur.props,
            ...patch,
          });
          let nextH = cur.h;
          if (cur.kind === "text" && nextProps.autoHeight) {
            nextH = measureTextAutoHeight(nextProps, cur.w);
          }
          return { ...cur, h: nextH, props: nextProps };
        }),
      coalesceKey
    );
  };

  const alignToArtboard = (
    pos: "left" | "center" | "right" | "top" | "middle" | "bottom"
  ) => {
    commit(`Align ${pos}`, (prev) =>
      updateElementInDoc(prev, section.id, breakpoint, element.id, (cur) => {
        if (pos === "left") return { ...cur, x: 0 };
        if (pos === "center")
          return { ...cur, x: Math.round((artboard.width - cur.w) / 2) };
        if (pos === "right") return { ...cur, x: Math.round(artboard.width - cur.w) };
        if (pos === "top") return { ...cur, y: 0 };
        if (pos === "middle")
          return { ...cur, y: Math.round((artboard.height - cur.h) / 2) };
        return { ...cur, y: Math.round(artboard.height - cur.h) };
      })
    );
  };

  const reorderZ = (dir: "front" | "forward" | "backward" | "back") => {
    commit(`Z-order: ${dir}`, (prev) =>
      updateArtboardInDoc(prev, section.id, breakpoint, (ab) => {
        const sorted = [...ab.elements].sort((a, b) => a.z - b.z);
        const idx = sorted.findIndex((e) => e.id === element.id);
        if (idx < 0) return ab;
        const next = [...sorted];
        const [item] = next.splice(idx, 1);
        if (dir === "front") next.push(item);
        else if (dir === "back") next.unshift(item);
        else if (dir === "forward")
          next.splice(Math.min(next.length, idx + 1), 0, item);
        else next.splice(Math.max(0, idx - 1), 0, item);
        return {
          ...ab,
          elements: next.map((e, i) => ({ ...e, z: i + 1 })),
        };
      })
    );
  };

  const fontEntry = resolveFontEntry(element.props.fontFamily);
  const currentLink = element.props.link as
    | { href: string; newTab?: boolean }
    | undefined;
  const displayLink = linkDraft ?? currentLink?.href ?? "";

  return (
    <ScrollView className="flex-1 p-3.5">
      <View className="gap-3.5 pb-8">
        <View className="flex-row flex-wrap gap-2">
          <NumberStepper
            label="X"
            value={Math.round(element.x)}
            onChange={(x) =>
              commit(
                "Move X",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => ({
                    ...c,
                    x: Math.round(x),
                  })),
                `el-x-${element.id}`
              )
            }
          />
          <NumberStepper
            label="Y"
            value={Math.round(element.y)}
            onChange={(y) =>
              commit(
                "Move Y",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => ({
                    ...c,
                    y: Math.round(y),
                  })),
                `el-y-${element.id}`
              )
            }
          />
        </View>

        <View className="flex-row flex-wrap gap-2">
          <NumberStepper
            label="Width"
            value={Math.round(element.w)}
            min={4}
            onChange={(w) =>
              commit(
                "Resize width",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => {
                    const nextW = Math.round(w);
                    let nextH = keepRatio
                      ? Math.max(4, Math.round((c.h * nextW) / c.w))
                      : c.h;
                    if (c.kind === "text" && c.props.autoHeight) {
                      nextH = measureTextAutoHeight(c.props, nextW);
                    }
                    return { ...c, w: nextW, h: nextH };
                  }),
                `el-w-${element.id}`
              )
            }
          />
          <NumberStepper
            label="Height"
            value={Math.round(element.h)}
            min={4}
            onChange={(h) =>
              commit(
                "Resize height",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => ({
                    ...c,
                    h: Math.round(h),
                    w: keepRatio ? Math.max(4, Math.round((c.w * h) / c.h)) : c.w,
                  })),
                `el-h-${element.id}`
              )
            }
          />
        </View>

        <View className="flex-row flex-wrap gap-2">
          <NumberStepper
            label="Rotation (°)"
            value={Math.round(element.rotation * 10) / 10}
            min={-360}
            max={360}
            step={5}
            onChange={(rotation) =>
              commit(
                "Rotate",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => ({
                    ...c,
                    rotation: Math.round(rotation * 10) / 10,
                  })),
                `el-rot-${element.id}`
              )
            }
          />
          <NumberStepper
            label="Opacity (%)"
            value={Math.round(element.opacity * 100)}
            min={0}
            max={100}
            step={5}
            onChange={(pct) =>
              commit(
                "Change opacity",
                (prev) =>
                  updateElementInDoc(prev, section.id, breakpoint, element.id, (c) => ({
                    ...c,
                    opacity: Math.min(1, Math.max(0, pct / 100)),
                  })),
                `el-op-${element.id}`
              )
            }
          />
        </View>

        <Pressable
          onPress={onToggleKeepRatio}
          className={`min-h-[44px] flex-row items-center justify-center rounded-xl border px-3 ${
            keepRatio
              ? "border-[#0038FF] bg-[#0038FF]/10"
              : "border-slate-200 bg-white"
          }`}
        >
          <Text
            className={`text-xs font-extrabold ${
              keepRatio ? "text-[#0038FF]" : "text-slate-600"
            }`}
          >
            {keepRatio ? "Aspect Ratio Locked" : "Lock Aspect Ratio"}
          </Text>
        </Pressable>

        {/* Align to artboard */}
        <View className="gap-1.5">
          <Text className="text-[10px] font-extrabold uppercase text-slate-500">
            Align to Artboard
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {(["left", "center", "right", "top", "middle", "bottom"] as const).map(
              (pos) => (
                <Pressable
                  key={pos}
                  onPress={() => alignToArtboard(pos)}
                  className="min-h-[44px] px-3 items-center justify-center rounded-xl border border-slate-200 bg-white"
                >
                  <Text className="text-[11px] font-bold capitalize text-slate-700">
                    {pos}
                  </Text>
                </Pressable>
              )
            )}
          </View>
        </View>

        {/* Z-order */}
        <View className="gap-1.5">
          <Text className="text-[10px] font-extrabold uppercase text-slate-500">
            Arrange Layer
          </Text>
          <View className="flex-row flex-wrap gap-1.5">
            {(["front", "forward", "backward", "back"] as const).map((zdir) => (
              <Pressable
                key={zdir}
                onPress={() => reorderZ(zdir)}
                className="min-h-[44px] px-3 items-center justify-center rounded-xl border border-slate-200 bg-white"
              >
                <Text className="text-[11px] font-bold capitalize text-slate-700">
                  {zdir}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Text Properties */}
        {element.kind === "text" && (
          <View className="gap-2.5 border-t border-slate-200 pt-3">
            <Text className="text-[10px] font-extrabold uppercase text-[#0038FF]">
              Text Properties
            </Text>
            <TextInput
              value={String(element.props.text ?? "")}
              multiline
              numberOfLines={3}
              onChangeText={(txt) =>
                updateProps({ text: txt }, "Edit text", `txt-${element.id}`)
              }
              className="min-h-[80px] rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-medium text-[#0F172A]"
            />

            {Platform.OS === "web" && (
              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase text-slate-500">
                  Font Family
                </Text>
                <select
                  value={fontEntry.id}
                  onChange={(e) =>
                    updateProps(
                      { fontFamily: e.target.value },
                      "Font family",
                      `ff-${element.id}`
                    )
                  }
                  style={{
                    height: 44,
                    borderRadius: 12,
                    border: "1px solid #E2E8F0",
                    padding: "0 10px",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {FONT_ALLOW_LIST.map((f) => (
                    <option
                      key={f.id}
                      value={f.id}
                      style={{ fontFamily: f.cssFamily }}
                    >
                      {f.label}
                    </option>
                  ))}
                </select>
              </View>
            )}

            <View className="flex-row gap-2">
              <NumberStepper
                label="Font Size"
                value={Number(element.props.fontSize ?? 18)}
                min={6}
                max={400}
                onChange={(fontSize) =>
                  updateProps({ fontSize }, "Font size", `fs-${element.id}`)
                }
              />
              <NumberStepper
                label="Line Height"
                value={Number(element.props.lineHeight ?? 1.3)}
                min={0.8}
                max={3}
                step={0.1}
                onChange={(lineHeight) =>
                  updateProps(
                    { lineHeight: Math.round(lineHeight * 10) / 10 },
                    "Line height",
                    `lh-${element.id}`
                  )
                }
              />
            </View>

            <View className="flex-row flex-wrap gap-1.5">
              {fontEntry.weights.map((w) => (
                <Pressable
                  key={w}
                  onPress={() =>
                    updateProps({ fontWeight: w }, "Font weight")
                  }
                  className={`min-h-[44px] px-3 items-center justify-center rounded-lg border ${
                    String(element.props.fontWeight ?? "700") === w
                      ? "border-[#0038FF] bg-[#0038FF]"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      String(element.props.fontWeight ?? "700") === w
                        ? "text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {w}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row flex-wrap gap-1.5">
              {(["left", "center", "right"] as const).map((al) => (
                <Pressable
                  key={al}
                  onPress={() => updateProps({ align: al }, "Text align")}
                  className={`flex-1 min-h-[44px] items-center justify-center rounded-xl border ${
                    (element.props.align ?? "left") === al
                      ? "border-[#0038FF] bg-[#0038FF]/10"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text className="text-[11px] font-bold capitalize text-slate-700">
                    {al}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() =>
                  updateProps({ italic: !element.props.italic }, "Toggle italic")
                }
                className={`min-h-[44px] min-w-[44px] px-3 items-center justify-center rounded-xl border ${
                  element.props.italic
                    ? "border-[#0038FF] bg-[#0038FF]/10"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text className="text-[11px] font-bold italic">I</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  updateProps(
                    { uppercase: !element.props.uppercase },
                    "Toggle uppercase"
                  )
                }
                className={`min-h-[44px] min-w-[44px] px-3 items-center justify-center rounded-xl border ${
                  element.props.uppercase
                    ? "border-[#0038FF] bg-[#0038FF]/10"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text className="text-[11px] font-bold">AA</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() =>
                updateProps(
                  { autoHeight: !element.props.autoHeight },
                  "Toggle auto height"
                )
              }
              className={`min-h-[44px] items-center justify-center rounded-xl border ${
                element.props.autoHeight
                  ? "border-[#00A878] bg-[#00A878]/10"
                  : "border-slate-200 bg-white"
              }`}
            >
              <Text className="text-xs font-extrabold text-slate-700">
                {element.props.autoHeight ? "Auto Height: ON" : "Auto Height: OFF"}
              </Text>
            </Pressable>

            <ColorPickerField
              label="Text Color"
              value={String(element.props.color ?? "#0F172A")}
              onChange={(color) =>
                updateProps({ color }, "Text color", `col-${element.id}`)
              }
            />

            {canSplitTextElement(element) && (
              <View className="gap-1.5 rounded-2xl border border-[#E6007E]/25 bg-[#E6007E]/5 p-2.5">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#E6007E]">
                  Ungroup / Split Text Block
                </Text>
                <View className="flex-row gap-2">
                  {canSplitTextElement(element, "lines") && (
                    <Pressable
                      onPress={() => {
                        const maxZ =
                          artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
                        const children = splitTextElement(
                          element,
                          "lines",
                          maxZ,
                          artboard.width
                        );
                        if (children.length <= 1) return;
                        commit("Split text into lines", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: [
                              ...ab.elements.filter((x) => x.id !== element.id),
                              ...children,
                            ],
                          }))
                        );
                        selectElement(section.id, children[0].id);
                      }}
                      className="flex-1 min-h-[40px] items-center justify-center rounded-xl border border-[#E6007E]/30 bg-white px-2.5"
                    >
                      <Text className="text-[11px] font-extrabold text-[#E6007E]">
                        Split Lines
                      </Text>
                    </Pressable>
                  )}
                  {canSplitTextElement(element, "words") && (
                    <Pressable
                      onPress={() => {
                        const maxZ =
                          artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
                        const children = splitTextElement(
                          element,
                          "words",
                          maxZ,
                          artboard.width
                        );
                        if (children.length <= 1) return;
                        commit("Split text into words", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: [
                              ...ab.elements.filter((x) => x.id !== element.id),
                              ...children,
                            ],
                          }))
                        );
                        selectElement(section.id, children[0].id);
                      }}
                      className="flex-1 min-h-[40px] items-center justify-center rounded-xl border border-[#0038FF]/30 bg-white px-2.5"
                    >
                      <Text className="text-[11px] font-extrabold text-[#0038FF]">
                        Split Words
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}
          </View>
        )}

        {/* Image Properties */}
        {element.kind === "image" && (
          <View className="gap-2.5 border-t border-slate-200 pt-3">
            <Text className="text-[10px] font-extrabold uppercase text-[#0038FF]">
              Image Properties
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => onOpenAssetPicker?.("replace-image")}
                className="flex-1 min-h-[44px] items-center justify-center rounded-xl bg-[#0038FF]/10 border border-[#0038FF]/25"
              >
                <Text className="text-xs font-extrabold text-[#0038FF]">
                  Replace Image
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onStartCrop?.(element.id)}
                className="flex-1 min-h-[44px] items-center justify-center rounded-xl bg-[#E6007E]/10 border border-[#E6007E]/25"
              >
                <Text className="text-xs font-extrabold text-[#E6007E]">
                  Crop Image
                </Text>
              </Pressable>
            </View>

            <View className="flex-row gap-2">
              {(["cover", "contain"] as const).map((fit) => (
                <Pressable
                  key={fit}
                  onPress={() => updateProps({ fit }, "Image fit")}
                  className={`flex-1 min-h-[44px] items-center justify-center rounded-xl border ${
                    (element.props.fit ?? "cover") === fit
                      ? "border-[#0038FF] bg-[#0038FF]"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold capitalize ${
                      (element.props.fit ?? "cover") === fit
                        ? "text-white"
                        : "text-slate-700"
                    }`}
                  >
                    {fit}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View className="flex-row gap-2">
              <Pressable
                onPress={() =>
                  updateProps({ flipX: !element.props.flipX }, "Flip X")
                }
                className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white"
              >
                <Text className="text-xs font-bold text-slate-700">Flip H</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  updateProps({ flipY: !element.props.flipY }, "Flip Y")
                }
                className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white"
              >
                <Text className="text-xs font-bold text-slate-700">Flip V</Text>
              </Pressable>
            </View>

            <NumberStepper
              label="Corner Radius"
              value={Number(element.props.radius ?? 0)}
              min={0}
              max={1000}
              step={4}
              onChange={(radius) =>
                updateProps({ radius }, "Corner radius", `rad-${element.id}`)
              }
            />

            <View className="gap-1">
              <Text className="text-[10px] font-extrabold uppercase text-slate-500">
                Alt Text
              </Text>
              <TextInput
                value={String(element.props.alt ?? "")}
                onChangeText={(alt) =>
                  updateProps({ alt }, "Image alt", `alt-${element.id}`)
                }
                placeholder="Describe this image..."
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs text-[#0F172A]"
              />
              {!element.props.decorative &&
                !String(element.props.alt ?? "").trim() && (
                  <Text className="text-[10px] font-bold text-amber-700">
                    Add alt text or mark as decorative.
                  </Text>
                )}
            </View>

            <Pressable
              onPress={() =>
                updateProps(
                  {
                    decorative: !element.props.decorative,
                    alt: !element.props.decorative ? "" : element.props.alt,
                  },
                  "Toggle decorative"
                )
              }
              className={`min-h-[44px] items-center justify-center rounded-xl border ${
                element.props.decorative
                  ? "border-[#0038FF] bg-[#0038FF]/10"
                  : "border-slate-200 bg-white"
              }`}
            >
              <Text className="text-xs font-bold text-slate-700">
                {element.props.decorative
                  ? "Decorative Image: YES"
                  : "Mark as Decorative Image"}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Shape Properties */}
        {element.kind === "shape" && (
          <View className="gap-2.5 border-t border-slate-200 pt-3">
            <Text className="text-[10px] font-extrabold uppercase text-[#0038FF]">
              Shape Properties
            </Text>
            <ColorPickerField
              label="Fill Color"
              value={
                typeof element.props.fill === "string"
                  ? element.props.fill
                  : "#0038FF"
              }
              onChange={(fill) =>
                updateProps({ fill }, "Shape fill", `fill-${element.id}`)
              }
            />
            {element.props.shape === "rect" && (
              <NumberStepper
                label="Corner Radius"
                value={Number(element.props.radius ?? 16)}
                min={0}
                max={1000}
                step={4}
                onChange={(radius) =>
                  updateProps({ radius }, "Shape radius", `srad-${element.id}`)
                }
              />
            )}
            <NumberStepper
              label="Stroke Width"
              value={Number(element.props.strokeWidth ?? 0)}
              min={0}
              max={100}
              onChange={(strokeWidth) =>
                updateProps(
                  { strokeWidth },
                  "Stroke width",
                  `sw-${element.id}`
                )
              }
            />
          </View>
        )}

        {/* Smart Properties */}
        {element.kind === "smart" && (
          <View className="gap-2.5 border-t border-slate-200 pt-3">
            <Text className="text-[10px] font-extrabold uppercase text-[#0038FF]">
              Smart Element ({String(element.props.type ?? "")})
            </Text>
            {element.props.type === "cta-button" && (
              <>
                <TextInput
                  value={String(element.props.label ?? "")}
                  onChangeText={(label) =>
                    updateProps({ label }, "Button label", `lbl-${element.id}`)
                  }
                  placeholder="Button label"
                  className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-[#0F172A]"
                />
                <ColorPickerField
                  label="Button Fill"
                  value={String(element.props.fillColor ?? "#0038FF")}
                  onChange={(fillColor) =>
                    updateProps({ fillColor }, "Button color", `bc-${element.id}`)
                  }
                />
              </>
            )}
            {(element.props.type === "stat-counter" ||
              element.props.type === "countdown-unit") && (
              <>
                <NumberStepper
                  label="Font Size"
                  value={Number(element.props.fontSize ?? 30)}
                  min={10}
                  max={120}
                  onChange={(fontSize) =>
                    updateProps({ fontSize }, "Smart font size", `sfs-${element.id}`)
                  }
                />
                <ColorPickerField
                  label="Accent Color"
                  value={String(element.props.color ?? "#00A878")}
                  onChange={(color) =>
                    updateProps({ color }, "Smart color", `sc-${element.id}`)
                  }
                />
              </>
            )}
          </View>
        )}

        {/* Link (all element kinds) */}
        <View className="gap-1.5 border-t border-slate-200 pt-3">
          <Text className="text-[10px] font-extrabold uppercase text-slate-500">
            Link (/, https:, mailto:, tel:)
          </Text>
          <TextInput
            value={displayLink}
            onChangeText={(txt) => {
              setLinkDraft(txt);
              const trimmed = txt.trim();
              if (!trimmed) {
                setLinkError(null);
                if (element.kind === "smart" && element.props.type === "cta-button") {
                  updateProps({ link: undefined, href: "/results" }, "Clear link");
                } else {
                  updateProps({ link: undefined }, "Clear link");
                }
                return;
              }
              const valid = sanitizeLink({
                href: trimmed,
                newTab: currentLink?.newTab,
              });
              if (!valid) {
                setLinkError(
                  "Invalid link. Use /path, https://, mailto:, or tel:."
                );
              } else {
                setLinkError(null);
                if (element.kind === "smart" && element.props.type === "cta-button") {
                  updateProps(
                    { link: valid, href: valid.href },
                    "Set link",
                    `lnk-${element.id}`
                  );
                } else {
                  updateProps({ link: valid }, "Set link", `lnk-${element.id}`);
                }
              }
            }}
            onBlur={() => setLinkDraft(null)}
            placeholder="/results or https://..."
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-[#0F172A]"
          />
          {linkError && (
            <Text className="text-[10px] font-bold text-rose-600">
              {linkError}
            </Text>
          )}
        </View>

        {/* 4-way Touch Nudge Pad */}
        <View className="gap-1.5 border-t border-slate-200 pt-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-[10px] font-extrabold uppercase text-slate-500">
              Nudge Pad
            </Text>
            <Pressable
              onPress={() => setNudgeStep((s) => (s === 1 ? 10 : 1))}
              className="min-h-[44px] px-3 items-center justify-center rounded-lg bg-slate-100"
            >
              <Text className="text-[10px] font-extrabold text-[#0038FF]">
                Step: {nudgeStep}px
              </Text>
            </Pressable>
          </View>
          <View className="flex-row gap-1.5">
            {(
              [
                { label: "←", dx: -1, dy: 0, aria: "Nudge left" },
                { label: "↑", dx: 0, dy: -1, aria: "Nudge up" },
                { label: "↓", dx: 0, dy: 1, aria: "Nudge down" },
                { label: "→", dx: 1, dy: 0, aria: "Nudge right" },
              ] as const
            ).map((btn) => {
              const fire = () => {
                commit(
                  "Nudge element",
                  (prev) =>
                    updateElementInDoc(
                      prev,
                      section.id,
                      breakpoint,
                      element.id,
                      (c) => ({
                        ...c,
                        x: c.x + btn.dx * nudgeStep,
                        y: c.y + btn.dy * nudgeStep,
                      })
                    ),
                  `nudge-${element.id}`
                );
              };
              return (
                <Pressable
                  key={btn.aria}
                  accessibilityLabel={btn.aria}
                  onPressIn={() => {
                    fire();
                    stopNudgeRepeat();
                    repeatTimer.current = setTimeout(() => {
                      repeatInterval.current = setInterval(fire, 60);
                    }, 400);
                  }}
                  onPressOut={stopNudgeRepeat}
                  className="flex-1 min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white"
                >
                  <Text className="text-sm font-black text-[#0F172A]">
                    {btn.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Duplicate & Delete */}
        <View className="flex-row gap-2 pt-2 border-t border-slate-200">
          <Pressable
            onPress={() => {
              const maxZ =
                artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
              const dup = cloneElementWithOffset(element, maxZ);
              commit("Duplicate element", (prev) =>
                updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                  ...ab,
                  elements: [...ab.elements, dup],
                }))
              );
              selectElement(section.id, dup.id);
            }}
            className="flex-1 min-h-[44px] items-center justify-center rounded-xl bg-[#0038FF]/10"
          >
            <Text className="text-xs font-extrabold text-[#0038FF]">
              Duplicate
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              commit("Delete element", (prev) =>
                updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                  ...ab,
                  elements: ab.elements.filter((x) => x.id !== element.id),
                }))
              );
              selectElement(section.id, null);
            }}
            className="flex-1 min-h-[44px] items-center justify-center rounded-xl bg-rose-50 border border-rose-200"
          >
            <Text className="text-xs font-extrabold text-rose-600">Delete</Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
