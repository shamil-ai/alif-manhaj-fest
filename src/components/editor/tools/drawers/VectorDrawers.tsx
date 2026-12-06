import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { makeEditorId, useEditorStore } from "@/components/editor/useEditorStore";
import type { TextOnPathConfig } from "@/components/site/TextOnPathRenderer";
import { FONT_ALLOW_LIST } from "@/lib/siteEditor/fonts";
import { STICKER_REGISTRY } from "@/lib/siteEditor/stickers";
import type { SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function StickersDrawer({ ctx }: DrawerProps) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<string>("Glass & Bubbles");
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;
  if (!sec || !ab) return null;

  const filtered = STICKER_REGISTRY.filter((s) => {
    const matchQuery =
      !query.trim() ||
      s.label.toLowerCase().includes(query.toLowerCase()) ||
      s.category.toLowerCase().includes(query.toLowerCase());
    if (query.trim()) return matchQuery;
    return cat === "All" || s.category === cat;
  }).slice(0, 32);

  const insertSticker = (stickerId: string, label: string) => {
    const def = STICKER_REGISTRY.find((s) => s.id === stickerId);
    const maxZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const el: SiteElement = {
      id: makeEditorId("el"),
      kind: "sticker",
      name: label,
      x: Math.round((ab.width - 120) / 2),
      y: Math.round((ab.height - 120) / 2),
      w: 120,
      h: 120,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: { stickerId, color: "#3B82F6" },
      ...(def?.glassPresetId ? { fx: { preset3dId: def.glassPresetId } } : {}),
    };
    ctx.commit(`Add sticker: ${label}`, (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, el],
      }))
    );
    ctx.selectElement(sec.id, el.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-1.5">
        {["Glass & Bubbles", "All", "Shapes", "Stars", "Badges", "Frames"].map((c) => (
          <DrawerPillButton
            key={c}
            label={c}
            active={cat === c && !query.trim()}
            onPress={() => {
              setQuery("");
              setCat(c);
            }}
          />
        ))}
      </View>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search 60+ stickers..."
        placeholderTextColor="#9AA3B2"
        className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
      />
      <View className="flex-row flex-wrap gap-2">
        {filtered.map((stk) => (
          <Pressable
            key={stk.id}
            onPress={() => insertSticker(stk.id, stk.label)}
            accessibilityLabel={stk.label}
            className="w-[56px] h-[56px] rounded-xl border border-[#262B36] bg-[#0F1115] items-center justify-center p-2"
          >
            <svg width="28" height="28" viewBox="0 0 100 100">
              <path d={stk.d} fill="#E6E9EF" />
            </svg>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function ArrowDrawer({ ctx }: DrawerProps) {
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;
  const [color, setColor] = useState("#3B82F6");
  const [thickness, setThickness] = useState(4);
  const [endHead, setEndHead] = useState<"triangle" | "open" | "circle" | "diamond" | "bar">("triangle");

  if (!sec || !ab) return null;

  const insertArrow = () => {
    const maxZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const el: SiteElement = {
      id: makeEditorId("el"),
      kind: "path",
      name: "Arrow",
      x: Math.round((ab.width - 180) / 2),
      y: Math.round((ab.height - 40) / 2),
      w: 180,
      h: 40,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: { variant: "arrow", color, thickness, startHead: "none", endHead },
    };
    ctx.commit("Add arrow", (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, el],
      }))
    );
    ctx.selectElement(sec.id, el.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>End Head</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {(["triangle", "open", "circle", "diamond", "bar"] as const).map((h) => (
          <DrawerPillButton key={h} label={h} active={endHead === h} onPress={() => setEndHead(h)} />
        ))}
      </View>
      <DrawerStepper label="Thickness" value={thickness} min={1} max={100} step={2} unit="px" onChange={setThickness} />
      <ColorPickerField label="Color" value={color} onChange={setColor} />
      <DrawerPillButton label="Insert Arrow" active onPress={insertArrow} />
    </View>
  );
}

export function DrawDrawer({ ctx }: DrawerProps) {
  const setInteractiveTool = useEditorStore((s) => s.setInteractiveTool);
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;

  if (!sec || !ab) return null;

  const startLiveDraw = () => {
    setInteractiveTool({
      mode: "draw",
      sectionId: sec.id,
      elementId:
        ctx.selectedElement?.kind === "draw" ? ctx.selectedElement.id : undefined,
    });
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Freehand Draw Tool</DrawerSectionLabel>
      <Text className="text-[11px] text-[#9AA3B2]">
        Draw smooth vector strokes directly on the canvas with adjustable brush size, opacity, neon glow, and stroke eraser.
      </Text>
      <DrawerPillButton
        label={
          ctx.selectedElement?.kind === "draw"
            ? "Continue Drawing on Layer"
            : "Start Drawing on Canvas"
        }
        active
        onPress={startLiveDraw}
      />
    </View>
  );
}

export function BezierDrawer({ ctx }: DrawerProps) {
  const setInteractiveTool = useEditorStore((s) => s.setInteractiveTool);
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;
  if (!sec || !ab) return null;

  const startBezierTool = () => {
    setInteractiveTool({
      mode: "bezier",
      sectionId: sec.id,
      elementId:
        ctx.selectedElement?.kind === "path" &&
        ctx.selectedElement.props.variant === "bezier"
          ? ctx.selectedElement.id
          : undefined,
    });
    ctx.closeDrawer(true);
  };

  const insertCurvedPreset = (preset: "arc" | "wave" | "loop") => {
    const maxZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const anchors =
      preset === "arc"
        ? [
            { x: 20, y: 120, cp2: { x: 80, y: 15 } },
            { x: 240, y: 120, cp1: { x: 180, y: 15 } },
          ]
        : preset === "wave"
        ? [
            { x: 16, y: 80, cp2: { x: 66, y: 10 } },
            { x: 130, y: 80, cp1: { x: 86, y: 150 }, cp2: { x: 174, y: 10 } },
            { x: 244, y: 80, cp1: { x: 194, y: 150 } },
          ]
        : [
            { x: 130, y: 20, cp1: { x: 60, y: 20 }, cp2: { x: 200, y: 20 } },
            { x: 220, y: 90, cp1: { x: 220, y: 50 }, cp2: { x: 220, y: 130 } },
            { x: 130, y: 160, cp1: { x: 200, y: 160 }, cp2: { x: 60, y: 160 } },
            { x: 40, y: 90, cp1: { x: 40, y: 130 }, cp2: { x: 40, y: 50 } },
          ];

    const el: SiteElement = {
      id: makeEditorId("el"),
      kind: "path",
      name: preset === "arc" ? "Arc Curve" : preset === "wave" ? "Wave Curve" : "Loop Path",
      x: Math.round((ab.width - 260) / 2),
      y: Math.round((ab.height - 180) / 2),
      w: 260,
      h: 180,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("path", {
        variant: "bezier",
        closed: preset === "loop",
        stroke: "#3B82F6",
        strokeWidth: 3,
        pathVisible: true,
        anchors,
      }),
    };
    ctx.commit("Add bezier curve", (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, el],
      }))
    );
    ctx.selectElement(sec.id, el.id);
    setInteractiveTool({
      mode: "bezier",
      sectionId: sec.id,
      elementId: el.id,
    });
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Interactive Bezier Pen</DrawerSectionLabel>
      <Text className="text-[11px] text-[#9AA3B2]">
        Tap to place points, pull handles for cubic curves, or start from an arc/wave for curved Text on Path.
      </Text>
      <DrawerPillButton label="Draw Free Bezier Path" active onPress={startBezierTool} />
      <DrawerSectionLabel>Quick Curve Templates</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton label="Arc Curve" onPress={() => insertCurvedPreset("arc")} />
        <DrawerPillButton label="Wave Curve" onPress={() => insertCurvedPreset("wave")} />
        <DrawerPillButton label="Badge Loop" onPress={() => insertCurvedPreset("loop")} />
      </View>
    </View>
  );
}

export function BezierPathPropsDrawer({ ctx }: DrawerProps) {
  const setInteractiveTool = useEditorStore((s) => s.setInteractiveTool);
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "path") return null;

  const variant = el.props.variant === "bezier" ? "bezier" : "arrow";
  if (variant !== "bezier") return null;

  const pathVisible = el.props.pathVisible !== false;
  const closed = Boolean(el.props.closed);
  const strokeWidth = Number(el.props.strokeWidth ?? 3);
  const strokeColor = String(el.props.stroke ?? "#3B82F6");
  const strokeOpacity =
    typeof el.props.strokeOpacity === "number" ? el.props.strokeOpacity : 1;
  const fill = typeof el.props.fill === "string" ? el.props.fill : "transparent";

  const updatePathProps = (patch: Record<string, unknown>, key?: string) => {
    ctx.commit(
      "Edit bezier path",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          props: sanitizeElementProps("path", { ...cur.props, ...patch }),
        })),
      key
    );
  };

  return (
    <View className="gap-3">
      <DrawerPillButton
        label="Edit Curve Nodes & Handles"
        active
        onPress={() => {
          setInteractiveTool({
            mode: "bezier",
            sectionId: sec.id,
            elementId: el.id,
          });
          ctx.closeDrawer(true);
        }}
      />
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label={pathVisible ? "Hide Path (Text Only)" : "Show Path Stroke"}
          active={!pathVisible}
          onPress={() => updatePathProps({ pathVisible: !pathVisible })}
        />
        <DrawerPillButton
          label={closed ? "Closed Loop" : "Open Path"}
          active={closed}
          onPress={() => updatePathProps({ closed: !closed })}
        />
      </View>
      <DrawerStepper
        label="Stroke Width"
        value={strokeWidth}
        min={0}
        max={30}
        step={1}
        unit="px"
        onChange={(v) => updatePathProps({ strokeWidth: v }, `path-sw-${el.id}`)}
      />
      <DrawerStepper
        label="Stroke Opacity"
        value={Math.round(strokeOpacity * 100)}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(v) =>
          updatePathProps({ strokeOpacity: v / 100 }, `path-op-${el.id}`)
        }
      />
      <ColorPickerField
        label="Stroke Color"
        value={strokeColor}
        onChange={(c) => updatePathProps({ stroke: c }, `path-col-${el.id}`)}
      />
      <ColorPickerField
        label="Fill Color"
        value={fill === "transparent" ? "#000000" : fill}
        onChange={(c) => updatePathProps({ fill: c }, `path-fill-${el.id}`)}
      />
      {fill !== "transparent" && (
        <DrawerPillButton
          label="Remove Fill (Transparent)"
          onPress={() => updatePathProps({ fill: "transparent" })}
        />
      )}
    </View>
  );
}

export function TextOnPathDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "path") return null;

  const existing: TextOnPathConfig =
    el.props.textOnPath && typeof el.props.textOnPath === "object"
      ? (el.props.textOnPath as TextOnPathConfig)
      : {};
  const pathVisible = el.props.pathVisible !== false;

  const updateTextOnPath = (
    patch: Partial<TextOnPathConfig>,
    coalesceKey?: string,
    alsoPathVisible?: boolean
  ) => {
    const nextCfg: TextOnPathConfig = {
      text: existing.text ?? "CURVED TEXT",
      fontFamily: existing.fontFamily ?? "sans-serif",
      fontSize: existing.fontSize ?? 22,
      fontWeight: existing.fontWeight ?? "700",
      color: existing.color ?? "#FFFFFF",
      letterSpacing: existing.letterSpacing ?? 1,
      offset: existing.offset ?? 0,
      dy: existing.dy ?? -6,
      align: existing.align ?? "center",
      reverse: existing.reverse ?? false,
      ...patch,
    };
    ctx.commit(
      "Edit text on path",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          props: sanitizeElementProps("path", {
            ...cur.props,
            textOnPath: nextCfg,
            ...(alsoPathVisible !== undefined
              ? { pathVisible: alsoPathVisible }
              : {}),
          }),
        })),
      coalesceKey
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Text on Path (Photoshop-Style)</DrawerSectionLabel>
      <TextInput
        value={existing.text ?? ""}
        placeholder="Type text to wrap along curve..."
        placeholderTextColor="#64748B"
        onChangeText={(txt) =>
          updateTextOnPath({ text: txt }, `top-txt-${el.id}`)
        }
        className="min-h-[42px] rounded-xl border border-[#374151] bg-[#0B1120] px-3 text-sm font-bold text-[#F8FAFC]"
      />

      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label={pathVisible ? "Hide Curve Line" : "Path Hidden (Text Only)"}
          active={!pathVisible}
          onPress={() =>
            ctx.commit("Toggle path stroke visibility", (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                ...cur,
                props: sanitizeElementProps("path", {
                  ...cur.props,
                  pathVisible: !pathVisible,
                }),
              }))
            )
          }
        />
        <DrawerPillButton
          label={existing.reverse ? "Flip Side: ON" : "Flip Side"}
          active={Boolean(existing.reverse)}
          onPress={() =>
            updateTextOnPath({ reverse: !existing.reverse })
          }
        />
        <DrawerPillButton
          label={existing.fontWeight === "700" || existing.fontWeight === "800" ? "Bold: ON" : "Bold"}
          active={existing.fontWeight === "700" || existing.fontWeight === "800"}
          onPress={() =>
            updateTextOnPath({
              fontWeight: existing.fontWeight === "800" ? "400" : "800",
            })
          }
        />
      </View>

      <View className="flex-row gap-2">
        {(["left", "center", "right"] as const).map((a) => (
          <DrawerPillButton
            key={a}
            label={a.toUpperCase()}
            active={(existing.align ?? "center") === a}
            onPress={() => updateTextOnPath({ align: a })}
          />
        ))}
      </View>

      <DrawerStepper
        label="Font Size"
        value={existing.fontSize ?? 22}
        min={10}
        max={96}
        step={1}
        unit="px"
        onChange={(v) => updateTextOnPath({ fontSize: v }, `top-fs-${el.id}`)}
      />
      <DrawerStepper
        label="Letter Spacing"
        value={existing.letterSpacing ?? 1}
        min={-4}
        max={24}
        step={1}
        unit="px"
        onChange={(v) => updateTextOnPath({ letterSpacing: v }, `top-ls-${el.id}`)}
      />
      <DrawerStepper
        label="Path Offset X"
        value={existing.offset ?? 0}
        min={-50}
        max={100}
        step={2}
        unit="%"
        onChange={(v) => updateTextOnPath({ offset: v }, `top-ox-${el.id}`)}
      />
      <DrawerStepper
        label="Vertical Offset Y"
        value={existing.dy ?? -6}
        min={-60}
        max={60}
        step={2}
        unit="px"
        onChange={(v) => updateTextOnPath({ dy: v }, `top-dy-${el.id}`)}
      />

      <ColorPickerField
        label="Text Color"
        value={existing.color ?? "#FFFFFF"}
        onChange={(c) => updateTextOnPath({ color: c }, `top-col-${el.id}`)}
      />

      <DrawerSectionLabel>Font Family</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {FONT_ALLOW_LIST.slice(0, 8).map((f) => (
          <DrawerPillButton
            key={f.id}
            label={f.label}
            active={existing.fontFamily === f.id}
            onPress={() => updateTextOnPath({ fontFamily: f.id })}
          />
        ))}
      </View>

      {existing.text ? (
        <DrawerPillButton
          label="Remove Text from Path"
          onPress={() =>
            ctx.commit("Clear text on path", (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                ...cur,
                props: sanitizeElementProps("path", {
                  ...cur.props,
                  textOnPath: undefined,
                }),
              }))
            )
          }
        />
      ) : null}
    </View>
  );
}
