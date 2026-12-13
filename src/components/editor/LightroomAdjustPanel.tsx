import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  buildCurveLut,
  createDefaultLightroomSettings,
  HSL_BANDS,
  LIGHTROOM_PRESETS,
  parseLightroomJson,
  serializeLightroomJson,
  type CurveChannelKey,
  type CurvePoint,
  type HslColorKey,
  type LightroomSettings,
} from "@/lib/siteEditor/lightroomEngine";
import { Eye, Plus, RotateCcw, X } from "@/components/editor/icons";

export type LightroomSubTab =
  | "light"
  | "color"
  | "curve"
  | "effects"
  | "detail"
  | "split"
  | "adj";

const SUB_TABS: Array<{ id: LightroomSubTab; label: string }> = [
  { id: "light", label: "Light" },
  { id: "color", label: "Color" },
  { id: "curve", label: "Curve" },
  { id: "effects", label: "Effects" },
  { id: "detail", label: "Detail" },
  { id: "split", label: "Split Tone" },
  { id: "adj", label: "Adj Layer" },
];

const RAINBOW_GRADIENT =
  "linear-gradient(90deg, #ef4444 0%, #eab308 17%, #22c55e 33%, #06b6d4 50%, #3b82f6 67%, #a855f7 83%, #ef4444 100%)";

function LrSlider({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  bipolar = true,
  gradient,
  formatValue,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  bipolar?: boolean;
  gradient?: string;
  formatValue?: (v: number) => string;
  onChange: (next: number) => void;
}) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const lastTapRef = useRef<number>(0);

  const clampStep = useCallback(
    (raw: number) => {
      const clamped = Math.max(min, Math.min(max, raw));
      const snapped = Math.round(clamped / step) * step;
      return Number(snapped.toFixed(2));
    },
    [min, max, step]
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = railRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 1) return;
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const raw = min + pct * (max - min);
      onChange(clampStep(raw));
    },
    [min, max, clampStep, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      lastTapRef.current = 0;
      onChange(defaultValue);
      return;
    }
    lastTapRef.current = now;
    updateFromClientX(e.clientX);

    const onMove = (ev: PointerEvent) => {
      updateFromClientX(ev.clientX);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const pct = Math.max(0, Math.min(1, (value - min) / (max - min || 1))) * 100;
  const zeroPct = bipolar
    ? Math.max(0, Math.min(100, ((0 - min) / (max - min || 1)) * 100))
    : 0;
  const fillLeft = bipolar ? Math.min(pct, zeroPct) : 0;
  const fillWidth = bipolar ? Math.abs(pct - zeroPct) : pct;

  const displayStr = formatValue
    ? formatValue(value)
    : step < 1
    ? `${value > 0 ? "+" : ""}${value.toFixed(2)}`
    : `${value > 0 && bipolar ? "+" : ""}${Math.round(value)}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <div
        onDoubleClick={() => onChange(defaultValue)}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          userSelect: "none",
          cursor: "pointer",
        }}
      >
        <span style={{ fontSize: 11, fontWeight: 600, color: "#E2E8F0" }}>
          {label}
        </span>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: Math.abs(value - defaultValue) > 0.001 ? "#38BDF8" : "#94A3B8",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {displayStr}
        </span>
      </div>

      <div
        ref={railRef}
        onPointerDown={handlePointerDown}
        style={{
          position: "relative",
          height: 24,
          display: "flex",
          alignItems: "center",
          touchAction: "none",
          cursor: "pointer",
        }}
      >
        {/* Rail */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 3,
            borderRadius: 999,
            background: gradient || "#2A2E39",
            overflow: "hidden",
          }}
        >
          {!gradient && (
            <div
              style={{
                position: "absolute",
                left: `${fillLeft}%`,
                width: `${fillWidth}%`,
                top: 0,
                bottom: 0,
                backgroundColor: "#E2E8F0",
              }}
            />
          )}
        </div>

        {/* Center Zero Tick for bipolar sliders */}
        {bipolar && (
          <div
            style={{
              position: "absolute",
              left: `${zeroPct}%`,
              width: 1.5,
              height: 8,
              backgroundColor: "rgba(255,255,255,0.45)",
              transform: "translateX(-50%)",
              pointerEvents: "none",
            }}
          />
        )}

        {/* Hollow Circular Lightroom Thumb */}
        <div
          style={{
            position: "absolute",
            left: `${pct}%`,
            width: 18,
            height: 18,
            borderRadius: 999,
            border: "2px solid #FFFFFF",
            backgroundColor: "rgba(18, 19, 24, 0.65)",
            boxShadow: "0 2px 6px rgba(0,0,0,0.65)",
            transform: "translate(-50%, 0)",
            pointerEvents: "none",
          }}
        />
      </div>
    </div>
  );
}

function ToneCurveGraph({
  channel,
  points,
  onChangePoints,
}: {
  channel: CurveChannelKey;
  points: CurvePoint[];
  onChangePoints: (next: CurvePoint[]) => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const lastTapPointRef = useRef<{ idx: number; ts: number }>({ idx: -1, ts: 0 });

  const sorted = useMemo(
    () => [...points].sort((a, b) => a[0] - b[0]),
    [points]
  );

  const svgPath = useMemo(() => {
    const lut = buildCurveLut(sorted);
    const cmds: string[] = [];
    for (let x = 0; x < 256; x += 4) {
      const sx = (x / 255) * 220;
      const sy = 220 - (lut[x] / 255) * 220;
      cmds.push(`${x === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    const endY = 220 - (lut[255] / 255) * 220;
    cmds.push(`L220,${endY.toFixed(1)}`);
    return cmds.join(" ");
  }, [sorted]);

  const strokeColor =
    channel === "red"
      ? "#ef4444"
      : channel === "green"
      ? "#22c55e"
      : channel === "blue"
      ? "#3b82f6"
      : "#ffffff";

  const toCurveXY = (clientX: number, clientY: number): CurvePoint => {
    const el = boxRef.current;
    if (!el) return [128, 128];
    const r = el.getBoundingClientRect();
    const x = Math.round(Math.max(0, Math.min(255, ((clientX - r.left) / r.width) * 255)));
    const y = Math.round(Math.max(0, Math.min(255, (1 - (clientY - r.top) / r.height) * 255)));
    return [x, y];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const [cx, cy] = toCurveXY(e.clientX, e.clientY);

    // Find closest existing point within 20px
    let hitIdx = -1;
    let bestDist = 22;
    sorted.forEach((p, idx) => {
      const d = Math.hypot(((p[0] - cx) / 255) * 220, ((p[1] - cy) / 255) * 220);
      if (d < bestDist) {
        bestDist = d;
        hitIdx = idx;
      }
    });

    const now = Date.now();
    if (
      hitIdx > 0 &&
      hitIdx < sorted.length - 1 &&
      lastTapPointRef.current.idx === hitIdx &&
      now - lastTapPointRef.current.ts < 300
    ) {
      lastTapPointRef.current = { idx: -1, ts: 0 };
      onChangePoints(sorted.filter((_, i) => i !== hitIdx));
      return;
    }

    let working = [...sorted];
    let activeIdx = hitIdx;
    if (activeIdx === -1) {
      working.push([cx, cy]);
      working.sort((a, b) => a[0] - b[0]);
      activeIdx = working.findIndex((p) => p[0] === cx && p[1] === cy);
      onChangePoints(working);
    }
    lastTapPointRef.current = { idx: activeIdx, ts: now };

    const isStart = activeIdx === 0;
    const isEnd = activeIdx === working.length - 1;

    const onMove = (ev: PointerEvent) => {
      const [nx, ny] = toCurveXY(ev.clientX, ev.clientY);
      const next = [...working];
      if (isStart) {
        next[0] = [0, ny];
      } else if (isEnd) {
        next[next.length - 1] = [255, ny];
      } else {
        const minX = next[activeIdx - 1][0] + 4;
        const maxX = next[activeIdx + 1][0] - 4;
        next[activeIdx] = [Math.max(minX, Math.min(maxX, nx)), ny];
      }
      working = next;
      onChangePoints(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
      <div
        ref={boxRef}
        onPointerDown={handlePointerDown}
        style={{
          width: 220,
          height: 220,
          position: "relative",
          backgroundColor: "#0B0D12",
          border: "1px solid #2A2E39",
          borderRadius: 10,
          touchAction: "none",
          cursor: "crosshair",
          overflow: "hidden",
        }}
      >
        <svg width={220} height={220} style={{ display: "block" }}>
          {/* 4x4 Grid */}
          {[55, 110, 165].map((pos) => (
            <React.Fragment key={pos}>
              <line x1={pos} y1={0} x2={pos} y2={220} stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
              <line x1={0} y1={pos} x2={220} y2={pos} stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
            </React.Fragment>
          ))}
          {/* Diagonal Baseline */}
          <line x1={0} y1={220} x2={220} y2={0} stroke="rgba(255,255,255,0.2)" strokeDasharray="4 4" strokeWidth={1} />
          {/* Spline Curve */}
          <path d={svgPath} fill="none" stroke={strokeColor} strokeWidth={2.2} />
          {/* Control Points */}
          {sorted.map((pt, idx) => (
            <circle
              key={`${idx}-${pt[0]}`}
              cx={(pt[0] / 255) * 220}
              cy={220 - (pt[1] / 255) * 220}
              r={5.5}
              fill="#121318"
              stroke={strokeColor}
              strokeWidth={2}
            />
          ))}
        </svg>
      </div>
      <Text className="text-[10px] text-[#94A3B8]">
        Tap to add point • Drag to curve • Double-tap point to remove
      </Text>
    </div>
  );
}

export function LightroomAdjustPanel({
  initialSubTab = "light",
  onClose,
}: {
  initialSubTab?: LightroomSubTab;
  onClose: () => void;
}) {
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const selected = useEditorStore((s) => s.selectedHtmlElement);
  const mutateHtmlElementByEid = useEditorStore((s) => s.mutateHtmlElementByEid);
  const selectHtmlElement = useEditorStore((s) => s.selectHtmlElement);
  const setLrBypassCompare = useEditorStore((s) => s.setLrBypassCompare);
  const lrBypassCompare = useEditorStore((s) => s.lrBypassCompare);

  const [subTab, setSubTab] = useState<LightroomSubTab>(initialSubTab);
  const [activeHslBand, setActiveHslBand] = useState<HslColorKey>("red");
  const [activeCurveCh, setActiveCurveCh] = useState<CurveChannelKey>("rgb");
  const [targetScope, setTargetScope] = useState<"selected" | "page">(
    selected ? "selected" : "page"
  );

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (selected) setTargetScope("selected");
  }, [selected?.eid]);

  // Resolve target eid: either selected element, or first background/adj layer when targetScope === "page"
  const effectiveTarget = useMemo(() => {
    if (targetScope === "selected" && selected) {
      return {
        eid: selected.eid,
        label: selected.label,
        lrRaw: selected.lrRaw || "",
      };
    }
    // Look for an existing .alif-adj-layer or #portrait-bg / #scene-canvas in HTML
    if (typeof DOMParser !== "undefined" && htmlContent) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlContent, "text/html");
      const all = Array.from(doc.body.querySelectorAll("*")).filter(
        (n) => !["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE"].includes(n.tagName.toUpperCase())
      );
      const adjIdx = all.findIndex((el) => el.classList.contains("alif-adj-layer"));
      if (adjIdx >= 0) {
        return {
          eid: `e${adjIdx}`,
          label: "Adjustment Layer • LR",
          lrRaw: all[adjIdx].getAttribute("data-alif-lr") || "",
        };
      }
      const bgIdx = all.findIndex((el) => el.id === "portrait-bg" || el.id === "scene-canvas");
      if (bgIdx >= 0) {
        return {
          eid: `e${bgIdx}`,
          label: "Background Scene",
          lrRaw: all[bgIdx].getAttribute("data-alif-lr") || "",
        };
      }
    }
    return null;
  }, [targetScope, selected, htmlContent]);

  const [draftLr, setDraftLr] = useState<LightroomSettings>(() =>
    parseLightroomJson(effectiveTarget?.lrRaw)
  );

  useEffect(() => {
    setDraftLr(parseLightroomJson(effectiveTarget?.lrRaw));
  }, [effectiveTarget?.eid, effectiveTarget?.lrRaw]);

  const commitLr = useCallback(
    (next: LightroomSettings, label = "Lightroom Adjust", coalesceKey?: string) => {
      setDraftLr(next);
      const raw = serializeLightroomJson(next);
      if (effectiveTarget) {
        mutateHtmlElementByEid(
          effectiveTarget.eid,
          label,
          { type: "set-lr", lrRaw: raw },
          coalesceKey || `lr-${effectiveTarget.eid}-${subTab}`
        );
      } else {
        mutateHtmlElementByEid(
          "",
          "Add Adjustment Layer",
          { type: "add-adj-layer", lrRaw: raw || JSON.stringify({ scope: "page" }), scope: "page" }
        );
      }
    },
    [effectiveTarget, mutateHtmlElementByEid, subTab]
  );

  const resetCurrentTab = () => {
    const def = createDefaultLightroomSettings();
    const next: LightroomSettings = { ...draftLr };
    if (subTab === "light") next.light = def.light;
    else if (subTab === "color") {
      next.color = def.color;
      next.hsl = def.hsl;
    } else if (subTab === "curve") next.curve = def.curve;
    else if (subTab === "effects") next.effects = def.effects;
    else if (subTab === "detail") next.detail = def.detail;
    else if (subTab === "split") next.splitTone = def.splitTone;
    commitLr(next, `Reset ${subTab}`);
  };

  const resetAll = () => {
    commitLr(createDefaultLightroomSettings(), "Reset all adjustments");
  };

  const handleAddAdjLayer = () => {
    const res = mutateHtmlElementByEid(selected?.eid || "", "Add Adjustment Layer", {
      type: "add-adj-layer",
      scope: targetScope === "page" ? "page" : "layer",
    });
    if (res.nextEid) {
      setTargetScope("selected");
      selectHtmlElement(null);
    }
  };

  const activeBandMeta = HSL_BANDS.find((b) => b.key === activeHslBand) ?? HSL_BANDS[0];
  const activeHsl = draftLr.hsl[activeHslBand];

  return (
    <View
      style={{
        backgroundColor: "#121318",
        borderTopWidth: 1,
        borderTopColor: "#242733",
        maxHeight: 410,
      }}
    >
      {/* Header Bar */}
      <View className="flex-row items-center justify-between px-3 py-2 border-b border-[#242733] gap-2">
        <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
          <View className="px-2 py-0.5 rounded bg-[#1B1E28] border border-[#2D3244] max-w-[175px]">
            <Text numberOfLines={1} className="text-[10px] font-bold text-[#38BDF8]">
              {effectiveTarget ? effectiveTarget.label : "Whole Page Grade"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          {/* Hold-to-Compare Before/After */}
          <div
            onPointerDown={(e) => {
              e.preventDefault();
              setLrBypassCompare(true);
            }}
            onPointerUp={() => setLrBypassCompare(false)}
            onPointerLeave={() => setLrBypassCompare(false)}
            onPointerCancel={() => setLrBypassCompare(false)}
            title="Hold to compare Before / After"
            style={{
              height: 28,
              padding: "0 8px",
              borderRadius: 8,
              border: `1px solid ${lrBypassCompare ? "#FACC15" : "#2D3244"}`,
              backgroundColor: lrBypassCompare ? "rgba(250,204,21,0.18)" : "#1B1E28",
              display: "flex",
              alignItems: "center",
              gap: 4,
              cursor: "pointer",
              userSelect: "none",
              touchAction: "none",
            }}
          >
            <Eye size={12} color={lrBypassCompare ? "#FACC15" : "#E2E8F0"} />
            <span style={{ fontSize: 10, fontWeight: 700, color: lrBypassCompare ? "#FACC15" : "#E2E8F0" }}>
              {lrBypassCompare ? "Before" : "Compare"}
            </span>
          </div>

          <Pressable
            onPress={resetCurrentTab}
            className="h-7 px-2 rounded-lg bg-[#1B1E28] border border-[#2D3244] items-center justify-center"
          >
            <Text className="text-[10px] font-bold text-[#CBD5E1]">Reset Tab</Text>
          </Pressable>
          <Pressable
            onPress={resetAll}
            className="h-7 px-2 rounded-lg bg-[#1B1E28] border border-[#2D3244] flex-row items-center gap-1 justify-center"
          >
            <RotateCcw size={11} color="#FCA5A5" />
            <Text className="text-[10px] font-bold text-[#FCA5A5]">All</Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            className="h-7 px-2.5 rounded-lg bg-[#FFFFFF] flex-row items-center gap-1 justify-center"
          >
            <X size={12} color="#000000" />
            <Text className="text-[10px] font-extrabold text-[#000000]">Done</Text>
          </Pressable>
        </View>
      </View>

      {/* Sub-Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ borderBottomWidth: 1, borderBottomColor: "#1E222E", maxHeight: 38 }}
        contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 5, gap: 6 }}
      >
        {SUB_TABS.map((t) => {
          const active = subTab === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={{
                paddingHorizontal: 11,
                height: 26,
                borderRadius: 999,
                backgroundColor: active ? "#FFFFFF" : "#1B1E28",
                borderWidth: 1,
                borderColor: active ? "#FFFFFF" : "#2A2E39",
              }}
              className="items-center justify-center"
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "800",
                  color: active ? "#000000" : "#CBD5E1",
                }}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Scrollable Adjustment Body */}
      <ScrollView
        style={{ maxHeight: 315 }}
        contentContainerStyle={{ padding: 12, gap: 10 }}
        keyboardShouldPersistTaps="handled"
      >
        {subTab === "light" && (
          <>
            <LrSlider
              label="Exposure"
              value={draftLr.light.exposure}
              min={-5}
              max={5}
              step={0.05}
              formatValue={(v) => `${v > 0 ? "+" : ""}${v.toFixed(2)} EV`}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, exposure: v } }, "Exposure", "lr-exp")
              }
            />
            <LrSlider
              label="Contrast"
              value={draftLr.light.contrast}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, contrast: v } }, "Contrast", "lr-con")
              }
            />
            <LrSlider
              label="Highlights"
              value={draftLr.light.highlights}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, highlights: v } }, "Highlights", "lr-hi")
              }
            />
            <LrSlider
              label="Shadows"
              value={draftLr.light.shadows}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, shadows: v } }, "Shadows", "lr-sh")
              }
            />
            <LrSlider
              label="Whites"
              value={draftLr.light.whites}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, whites: v } }, "Whites", "lr-wh")
              }
            />
            <LrSlider
              label="Blacks"
              value={draftLr.light.blacks}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, light: { ...draftLr.light, blacks: v } }, "Blacks", "lr-bl")
              }
            />
          </>
        )}

        {subTab === "color" && (
          <>
            <LrSlider
              label="Temp"
              value={draftLr.color.temp}
              min={-100}
              max={100}
              gradient="linear-gradient(90deg, #38bdf8 0%, #94a3b8 50%, #facc15 100%)"
              formatValue={(v) => `${Math.round(5400 + v * 35)}K`}
              onChange={(v) =>
                commitLr({ ...draftLr, color: { ...draftLr.color, temp: v } }, "Temp", "lr-temp")
              }
            />
            <LrSlider
              label="Tint"
              value={draftLr.color.tint}
              min={-100}
              max={100}
              gradient="linear-gradient(90deg, #22c55e 0%, #94a3b8 50%, #ec4899 100%)"
              onChange={(v) =>
                commitLr({ ...draftLr, color: { ...draftLr.color, tint: v } }, "Tint", "lr-tint")
              }
            />
            <LrSlider
              label="Vibrance"
              value={draftLr.color.vibrance}
              min={-100}
              max={100}
              gradient="linear-gradient(90deg, #64748b 0%, #3b82f6 55%, #ec4899 100%)"
              onChange={(v) =>
                commitLr({ ...draftLr, color: { ...draftLr.color, vibrance: v } }, "Vibrance", "lr-vib")
              }
            />
            <LrSlider
              label="Saturation"
              value={draftLr.color.saturation}
              min={-100}
              max={100}
              gradient="linear-gradient(90deg, #475569 0%, #eab308 55%, #ef4444 100%)"
              onChange={(v) =>
                commitLr({ ...draftLr, color: { ...draftLr.color, saturation: v } }, "Saturation", "lr-sat")
              }
            />

            {/* 8-Channel HSL Color Mixer */}
            <View className="mt-1 pt-2.5 border-t border-[#242733] gap-2.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                  Color Mix (HSL) • {activeBandMeta.label}
                </Text>
                <Pressable
                  onPress={() =>
                    commitLr(
                      {
                        ...draftLr,
                        hsl: { ...draftLr.hsl, [activeHslBand]: { h: 0, s: 0, l: 0 } },
                      },
                      `Reset ${activeBandMeta.label}`
                    )
                  }
                >
                  <Text className="text-[10px] font-bold text-[#38BDF8]">Reset Dot</Text>
                </Pressable>
              </View>

              <View className="flex-row items-center justify-between gap-1">
                {HSL_BANDS.map((band) => {
                  const selectedDot = activeHslBand === band.key;
                  const chVal = draftLr.hsl[band.key];
                  const modified = chVal.h !== 0 || chVal.s !== 0 || chVal.l !== 0;
                  return (
                    <Pressable
                      key={band.key}
                      onPress={() => setActiveHslBand(band.key)}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 999,
                        backgroundColor: band.hex,
                        borderWidth: selectedDot ? 2.5 : modified ? 1.5 : 0,
                        borderColor: selectedDot ? "#FFFFFF" : "#38BDF8",
                        boxShadow: selectedDot ? `0 0 0 2px #121318, 0 0 0 4px ${band.hex}` : undefined,
                      }}
                      accessibilityLabel={`${band.label} HSL channel`}
                    />
                  );
                })}
              </View>

              <LrSlider
                label="Hue"
                value={activeHsl.h}
                min={-100}
                max={100}
                gradient={`linear-gradient(90deg, #94a3b8 0%, ${activeBandMeta.hex} 50%, #f8fafc 100%)`}
                onChange={(v) =>
                  commitLr(
                    {
                      ...draftLr,
                      hsl: { ...draftLr.hsl, [activeHslBand]: { ...activeHsl, h: v } },
                    },
                    `${activeBandMeta.label} Hue`,
                    `lr-hsl-h-${activeHslBand}`
                  )
                }
              />
              <LrSlider
                label="Saturation"
                value={activeHsl.s}
                min={-100}
                max={100}
                gradient={`linear-gradient(90deg, #475569 0%, ${activeBandMeta.hex} 100%)`}
                onChange={(v) =>
                  commitLr(
                    {
                      ...draftLr,
                      hsl: { ...draftLr.hsl, [activeHslBand]: { ...activeHsl, s: v } },
                    },
                    `${activeBandMeta.label} Sat`,
                    `lr-hsl-s-${activeHslBand}`
                  )
                }
              />
              <LrSlider
                label="Luminance"
                value={activeHsl.l}
                min={-100}
                max={100}
                gradient={`linear-gradient(90deg, #090d16 0%, ${activeBandMeta.hex} 50%, #ffffff 100%)`}
                onChange={(v) =>
                  commitLr(
                    {
                      ...draftLr,
                      hsl: { ...draftLr.hsl, [activeHslBand]: { ...activeHsl, l: v } },
                    },
                    `${activeBandMeta.label} Lum`,
                    `lr-hsl-l-${activeHslBand}`
                  )
                }
              />
            </View>
          </>
        )}

        {subTab === "curve" && (
          <View className="gap-2.5">
            <View className="flex-row items-center justify-between gap-1.5">
              {(
                [
                  { id: "rgb", label: "RGB", col: "#ffffff" },
                  { id: "red", label: "Red", col: "#ef4444" },
                  { id: "green", label: "Green", col: "#22c55e" },
                  { id: "blue", label: "Blue", col: "#3b82f6" },
                ] as const
              ).map((c) => {
                const active = activeCurveCh === c.id;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setActiveCurveCh(c.id)}
                    style={{
                      flex: 1,
                      height: 28,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: active ? c.col : "#2A2E39",
                      backgroundColor: active ? "rgba(255,255,255,0.1)" : "#1B1E28",
                    }}
                    className="items-center justify-center"
                  >
                    <Text style={{ fontSize: 10, fontWeight: "800", color: c.col }}>
                      {c.label}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() =>
                  commitLr(
                    {
                      ...draftLr,
                      curve: { ...draftLr.curve, [activeCurveCh]: [[0, 0], [255, 255]] },
                    },
                    "Reset Curve"
                  )
                }
                className="h-7 px-2.5 rounded-lg bg-[#1B1E28] border border-[#2D3244] items-center justify-center"
              >
                <Text className="text-[10px] font-bold text-[#94A3B8]">Reset Curve</Text>
              </Pressable>
            </View>

            <ToneCurveGraph
              channel={activeCurveCh}
              points={draftLr.curve[activeCurveCh]}
              onChangePoints={(nextPts) =>
                commitLr(
                  { ...draftLr, curve: { ...draftLr.curve, [activeCurveCh]: nextPts } },
                  "Tone Curve",
                  `lr-curve-${activeCurveCh}`
                )
              }
            />
          </View>
        )}

        {subTab === "effects" && (
          <>
            <LrSlider
              label="Texture"
              value={draftLr.effects.texture}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, texture: v } }, "Texture", "lr-tex")
              }
            />
            <LrSlider
              label="Clarity"
              value={draftLr.effects.clarity}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, clarity: v } }, "Clarity", "lr-cla")
              }
            />
            <LrSlider
              label="Dehaze"
              value={draftLr.effects.dehaze}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, dehaze: v } }, "Dehaze", "lr-deh")
              }
            />
            <LrSlider
              label="Vignette"
              value={draftLr.effects.vignette}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, vignette: v } }, "Vignette", "lr-vig")
              }
            />
            <LrSlider
              label="Grain"
              value={draftLr.effects.grain}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, grain: v } }, "Grain", "lr-grn")
              }
            />
            <LrSlider
              label="Blur"
              value={draftLr.effects.blur}
              min={0}
              max={40}
              step={0.5}
              bipolar={false}
              formatValue={(v) => `${v.toFixed(1)}px`}
              onChange={(v) =>
                commitLr({ ...draftLr, effects: { ...draftLr.effects, blur: v } }, "Blur", "lr-blr")
              }
            />
            <LrSlider
              label="Glass Backdrop Blur"
              value={draftLr.effects.backdropBlur}
              min={0}
              max={40}
              step={0.5}
              bipolar={false}
              formatValue={(v) => `${v.toFixed(1)}px`}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, effects: { ...draftLr.effects, backdropBlur: v } },
                  "Backdrop Blur",
                  "lr-bdblr"
                )
              }
            />
          </>
        )}

        {subTab === "detail" && (
          <>
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
              Sharpening
            </Text>
            <LrSlider
              label="Amount"
              value={draftLr.detail.sharpening}
              min={0}
              max={150}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, sharpening: v } }, "Sharpening", "lr-shp")
              }
            />
            <LrSlider
              label="Radius"
              value={draftLr.detail.sharpRadius}
              min={0.5}
              max={3.0}
              step={0.1}
              defaultValue={1.0}
              bipolar={false}
              formatValue={(v) => v.toFixed(1)}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, sharpRadius: v } }, "Sharp Radius", "lr-shpr")
              }
            />
            <LrSlider
              label="Detail"
              value={draftLr.detail.sharpDetail}
              min={0}
              max={100}
              defaultValue={25}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, sharpDetail: v } }, "Sharp Detail", "lr-shpd")
              }
            />
            <LrSlider
              label="Masking"
              value={draftLr.detail.sharpMasking}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, sharpMasking: v } }, "Sharp Masking", "lr-shpm")
              }
            />

            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] mt-1 pt-2 border-t border-[#242733]">
              Noise Reduction
            </Text>
            <LrSlider
              label="Noise Reduction"
              value={draftLr.detail.noiseReduction}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, noiseReduction: v } }, "Noise Reduction", "lr-nr")
              }
            />
            <LrSlider
              label="NR Detail"
              value={draftLr.detail.nrDetail}
              min={0}
              max={100}
              defaultValue={50}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, nrDetail: v } }, "NR Detail", "lr-nrd")
              }
            />
            <LrSlider
              label="NR Contrast"
              value={draftLr.detail.nrContrast}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, nrContrast: v } }, "NR Contrast", "lr-nrc")
              }
            />

            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] mt-1 pt-2 border-t border-[#242733]">
              Color Noise Reduction
            </Text>
            <LrSlider
              label="Color Noise Reduction"
              value={draftLr.detail.colorNr}
              min={0}
              max={100}
              defaultValue={25}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, colorNr: v } }, "Color NR", "lr-cnr")
              }
            />
            <LrSlider
              label="CNR Detail"
              value={draftLr.detail.cnrDetail}
              min={0}
              max={100}
              defaultValue={50}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, cnrDetail: v } }, "CNR Detail", "lr-cnrd")
              }
            />
            <LrSlider
              label="CNR Smoothness"
              value={draftLr.detail.cnrSmoothness}
              min={0}
              max={100}
              defaultValue={50}
              bipolar={false}
              onChange={(v) =>
                commitLr({ ...draftLr, detail: { ...draftLr.detail, cnrSmoothness: v } }, "CNR Smoothness", "lr-cnrs")
              }
            />
          </>
        )}

        {subTab === "split" && (
          <>
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
              Highlights Split Tone
            </Text>
            <LrSlider
              label="Highlights Hue"
              value={draftLr.splitTone.highlightsHue}
              min={0}
              max={360}
              defaultValue={45}
              bipolar={false}
              gradient={RAINBOW_GRADIENT}
              formatValue={(v) => `${Math.round(v)}°`}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, splitTone: { ...draftLr.splitTone, highlightsHue: v } },
                  "Highlights Hue",
                  "lr-st-hh"
                )
              }
            />
            <LrSlider
              label="Highlights Saturation"
              value={draftLr.splitTone.highlightsSat}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, splitTone: { ...draftLr.splitTone, highlightsSat: v } },
                  "Highlights Sat",
                  "lr-st-hs"
                )
              }
            />

            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8] mt-1 pt-2 border-t border-[#242733]">
              Shadows Split Tone
            </Text>
            <LrSlider
              label="Shadows Hue"
              value={draftLr.splitTone.shadowsHue}
              min={0}
              max={360}
              defaultValue={215}
              bipolar={false}
              gradient={RAINBOW_GRADIENT}
              formatValue={(v) => `${Math.round(v)}°`}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, splitTone: { ...draftLr.splitTone, shadowsHue: v } },
                  "Shadows Hue",
                  "lr-st-sh"
                )
              }
            />
            <LrSlider
              label="Shadows Saturation"
              value={draftLr.splitTone.shadowsSat}
              min={0}
              max={100}
              bipolar={false}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, splitTone: { ...draftLr.splitTone, shadowsSat: v } },
                  "Shadows Sat",
                  "lr-st-ss"
                )
              }
            />
            <LrSlider
              label="Balance"
              value={draftLr.splitTone.balance}
              min={-100}
              max={100}
              onChange={(v) =>
                commitLr(
                  { ...draftLr, splitTone: { ...draftLr.splitTone, balance: v } },
                  "Split Tone Balance",
                  "lr-st-bal"
                )
              }
            />
          </>
        )}

        {subTab === "adj" && (
          <View className="gap-3">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                Target Scope
              </Text>
              <View className="flex-row gap-1.5">
                {(
                  [
                    { id: "selected", label: "Selected Layer" },
                    { id: "page", label: "Whole Page / BG" },
                  ] as const
                ).map((s) => {
                  const active = targetScope === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setTargetScope(s.id)}
                      className={`px-2.5 py-1.5 rounded-lg border ${
                        active
                          ? "bg-[#FFFFFF] border-[#FFFFFF]"
                          : "bg-[#1B1E28] border-[#2A2E39]"
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold ${
                          active ? "text-[#000000]" : "text-[#CBD5E1]"
                        }`}
                      >
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleAddAdjLayer}
              className="min-h-[38px] rounded-xl bg-[#0038FF] flex-row items-center justify-center gap-1.5"
            >
              <Plus size={14} color="#FFFFFF" />
              <Text className="text-xs font-extrabold text-white">
                Add Adjustment Layer
              </Text>
            </Pressable>

            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
              Quick Lightroom Presets
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {LIGHTROOM_PRESETS.map((preset) => (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    const base = createDefaultLightroomSettings();
                    const merged: LightroomSettings = {
                      ...base,
                      ...preset.patch,
                      light: { ...base.light, ...(preset.patch.light ?? {}) },
                      color: { ...base.color, ...(preset.patch.color ?? {}) },
                      effects: { ...base.effects, ...(preset.patch.effects ?? {}) },
                      detail: { ...base.detail, ...(preset.patch.detail ?? {}) },
                      splitTone: { ...base.splitTone, ...(preset.patch.splitTone ?? {}) },
                      scope: targetScope === "page" ? "page" : "layer",
                    };
                    commitLr(merged, `Preset: ${preset.name}`);
                  }}
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: "#2D3244",
                    backgroundColor: "#1B1E28",
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 999,
                      background: `linear-gradient(135deg, ${preset.swatch[0]}, ${preset.swatch[1]})`,
                    } as never}
                  />
                  <Text className="text-[11px] font-bold text-white">{preset.name}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
