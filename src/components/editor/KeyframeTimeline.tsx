import React, { useEffect, useMemo, useRef, useState } from "react";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  CLIP_PATH_PRESETS,
  KEYFRAME_EASING_LIBRARY,
  KEYFRAME_PROPERTY_META,
  TRANSFORM_ORIGIN_PRESETS,
  createDefaultKeyframeTimeline,
  evaluateTimelineAtProgress,
  parseKeyframeTimeline,
  serializeKeyframeTimeline,
  type KeyframeEasingId,
  type KeyframePoint,
  type KeyframePropertyKey,
  type KeyframeProps,
  type KeyframeTimelineConfig,
  type KeyframeTrigger,
} from "@/lib/siteEditor/keyframeEngine";

function BezierCurveEditor({
  bezier,
  onChange,
}: {
  bezier: [number, number, number, number];
  onChange: (next: [number, number, number, number]) => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState<1 | 2 | null>(null);
  const [x1, y1, x2, y2] = bezier;

  const pad = 16;
  const w = 132;
  const h = 92;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const toSvg = (nx: number, ny: number) => ({
    x: pad + nx * innerW,
    y: pad + (1 - ny) * innerH,
  });

  const p0 = toSvg(0, 0);
  const p1 = toSvg(x1, y1);
  const p2 = toSvg(x2, y2);
  const p3 = toSvg(1, 1);

  const updateFromClient = (clientX: number, clientY: number, which: 1 | 2) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const rx = (clientX - rect.left) * (w / Math.max(1, rect.width));
    const ry = (clientY - rect.top) * (h / Math.max(1, rect.height));
    const nx = Math.max(0, Math.min(1, Number(((rx - pad) / innerW).toFixed(2))));
    const ny = Math.max(-0.4, Math.min(1.4, Number((1 - (ry - pad) / innerH).toFixed(2))));
    if (which === 1) onChange([nx, ny, x2, y2]);
    else onChange([x1, y1, nx, ny]);
  };

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        style={{
          width: 132,
          height: 92,
          backgroundColor: "#07090F",
          border: "1px solid #242B3D",
          borderRadius: 8,
          touchAction: "none",
          flexShrink: 0,
          userSelect: "none",
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClient(e.clientX, e.clientY, dragging);
        }}
        onPointerUp={() => setDragging(null)}
        onPointerLeave={() => setDragging(null)}
      >
        <rect x={pad} y={pad} width={innerW} height={innerH} stroke="#1E293B" strokeDasharray="3 2" fill="none" />
        <line x1={p0.x} y1={p0.y} x2={p3.x} y2={p3.y} stroke="#1E293B" strokeWidth={1} />
        <line x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} stroke="#F59E0B" strokeWidth={1.3} strokeDasharray="2 2" />
        <line x1={p3.x} y1={p3.y} x2={p2.x} y2={p2.y} stroke="#22D3EE" strokeWidth={1.3} strokeDasharray="2 2" />
        <path
          d={`M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`}
          stroke="#38BDF8"
          strokeWidth={2.2}
          fill="none"
        />
        <circle
          cx={p1.x}
          cy={p1.y}
          r={6}
          fill="#F59E0B"
          stroke="#090D16"
          strokeWidth={1.5}
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDragging(1);
          }}
        />
        <circle
          cx={p2.x}
          cy={p2.y}
          r={6}
          fill="#22D3EE"
          stroke="#090D16"
          strokeWidth={1.5}
          style={{ cursor: "grab" }}
          onPointerDown={(e) => {
            e.stopPropagation();
            (e.target as Element).setPointerCapture?.(e.pointerId);
            setDragging(2);
          }}
        />
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 9.5, color: "#94A3B8" }}>
        <div style={{ color: "#E2E8F0", fontWeight: 800 }}>Cubic-Bézier Curve</div>
        <div style={{ fontFamily: "monospace", color: "#38BDF8" }}>
          ({x1.toFixed(2)}, {y1.toFixed(2)}, {x2.toFixed(2)}, {y2.toFixed(2)})
        </div>
        <div>Drag amber &amp; cyan handles to sculpt custom easing velocity.</div>
      </div>
    </div>
  );
}

export function KeyframeTimeline({
  onShowToast,
}: {
  onShowToast?: (msg: string) => void;
}) {
  const selected = useEditorStore((s) => s.selectedHtmlElement);
  const mutateSelectedHtmlElement = useEditorStore((s) => s.mutateSelectedHtmlElement);
  const requestHtmlKeyframeScrub = useEditorStore((s) => s.requestHtmlKeyframeScrub);
  const requestHtmlKeyframePlay = useEditorStore((s) => s.requestHtmlKeyframePlay);
  const kfPlayheadPct = useEditorStore((s) => s.kfPlayheadPct);
  const setKfPlayheadPct = useEditorStore((s) => s.setKfPlayheadPct);
  const kfAutoKey = useEditorStore((s) => s.kfAutoKey);
  const setKfAutoKey = useEditorStore((s) => s.setKfAutoKey);

  const parsedConfig = useMemo(
    () => parseKeyframeTimeline(selected?.keyframesRaw),
    [selected?.keyframesRaw]
  );

  const [selectedKfId, setSelectedKfId] = useState<string | null>(null);
  const [activeProp, setActiveProp] = useState<KeyframePropertyKey>("y");
  const [isPlaying, setIsPlaying] = useState(false);
  const [showBezier, setShowBezier] = useState(false);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const [draggingPlayhead, setDraggingPlayhead] = useState(false);
  const [draggingKfId, setDraggingKfId] = useState<string | null>(null);

  const config: KeyframeTimelineConfig = useMemo(
    () => parsedConfig || createDefaultKeyframeTimeline(),
    [parsedConfig]
  );

  useEffect(() => {
    if (!selectedKfId && config.keyframes.length > 0) {
      setSelectedKfId(config.keyframes[0].id);
    }
  }, [config.keyframes, selectedKfId]);

  const commitTimeline = (next: KeyframeTimelineConfig | null, label: string, coalesceKey?: string) => {
    if (!selected) {
      onShowToast?.("Tap any element on the page first");
      return;
    }
    const raw = serializeKeyframeTimeline(next);
    mutateSelectedHtmlElement(
      label,
      { type: "set-keyframes", keyframesRaw: raw },
      coalesceKey
    );
  };

  const ensureActiveTimeline = (): KeyframeTimelineConfig => {
    return parsedConfig ? { ...parsedConfig, keyframes: [...parsedConfig.keyframes] } : createDefaultKeyframeTimeline();
  };

  const selectedKf: KeyframePoint | undefined =
    config.keyframes.find((k) => k.id === selectedKfId) ||
    config.keyframes.find((k) => Math.abs(k.timePct - kfPlayheadPct) <= 2) ||
    config.keyframes[0];

  const interpolatedNow = useMemo(
    () => evaluateTimelineAtProgress(config, kfPlayheadPct / 100),
    [config, kfPlayheadPct]
  );

  const handleScrubToPct = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setKfPlayheadPct(clamped);
    if (selected) {
      requestHtmlKeyframeScrub(selected.eid, clamped / 100, serializeKeyframeTimeline(config));
    }
  };

  const pctFromPointer = (clientX: number) => {
    const el = rulerRef.current;
    if (!el) return kfPlayheadPct;
    const rect = el.getBoundingClientRect();
    return ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
  };

  const handleAddOrUpdateKeyframeAtPlayhead = (patchProps?: KeyframeProps) => {
    if (!selected) {
      onShowToast?.("Tap any element on the page first");
      return;
    }
    const base = ensureActiveTimeline();
    const exactIdx = base.keyframes.findIndex((k) => Math.abs(k.timePct - kfPlayheadPct) <= 1.5);
    const snapshot = patchProps ? { ...interpolatedNow, ...patchProps } : { ...interpolatedNow };

    if (exactIdx >= 0) {
      const existing = base.keyframes[exactIdx];
      base.keyframes[exactIdx] = {
        ...existing,
        props: { ...existing.props, ...snapshot },
      };
      setSelectedKfId(existing.id);
    } else {
      const newId = `kf-${Date.now().toString(36)}`;
      base.keyframes.push({
        id: newId,
        timePct: Math.round(kfPlayheadPct),
        easing: "ease-out",
        bezier: [0.22, 1, 0.36, 1],
        props: snapshot,
      });
      base.keyframes.sort((a, b) => a.timePct - b.timePct);
      setSelectedKfId(newId);
    }
    commitTimeline(base, "Add/update keyframe");
    requestHtmlKeyframeScrub(selected.eid, kfPlayheadPct / 100, serializeKeyframeTimeline(base));
  };

  const handleDeleteKeyframe = () => {
    if (!parsedConfig) return;
    const targetId = selectedKf?.id;
    if (!targetId) return;
    if (parsedConfig.keyframes.length <= 1) {
      commitTimeline(null, "Clear keyframe timeline");
      onShowToast?.("Keyframe timeline cleared");
      return;
    }
    const next: KeyframeTimelineConfig = {
      ...parsedConfig,
      keyframes: parsedConfig.keyframes.filter((k) => k.id !== targetId),
    };
    setSelectedKfId(next.keyframes[0]?.id ?? null);
    commitTimeline(next, "Delete keyframe");
  };

  const updatePropAtPlayhead = (propKey: KeyframePropertyKey, value: number | string) => {
    if (!selected) {
      onShowToast?.("Tap any element on the page first");
      return;
    }
    const base = ensureActiveTimeline();
    const exactIdx = base.keyframes.findIndex((k) => Math.abs(k.timePct - kfPlayheadPct) <= 1.8);
    if (exactIdx >= 0) {
      base.keyframes[exactIdx] = {
        ...base.keyframes[exactIdx],
        props: { ...base.keyframes[exactIdx].props, [propKey]: value },
      };
      setSelectedKfId(base.keyframes[exactIdx].id);
    } else if (kfAutoKey) {
      const newId = `kf-${Date.now().toString(36)}`;
      base.keyframes.push({
        id: newId,
        timePct: Math.round(kfPlayheadPct),
        easing: "ease-out",
        bezier: [0.22, 1, 0.36, 1],
        props: { ...interpolatedNow, [propKey]: value },
      });
      base.keyframes.sort((a, b) => a.timePct - b.timePct);
      setSelectedKfId(newId);
    } else {
      const fallbackIdx = base.keyframes.reduce(
        (best, k, i, arr) =>
          Math.abs(k.timePct - kfPlayheadPct) < Math.abs(arr[best].timePct - kfPlayheadPct) ? i : best,
        0
      );
      base.keyframes[fallbackIdx] = {
        ...base.keyframes[fallbackIdx],
        props: { ...base.keyframes[fallbackIdx].props, [propKey]: value },
      };
    }
    const raw = serializeKeyframeTimeline(base);
    commitTimeline(base, `Keyframe ${propKey}`, `kf-${selected.eid}-${propKey}`);
    requestHtmlKeyframeScrub(selected.eid, kfPlayheadPct / 100, raw);
  };

  const activeMeta = KEYFRAME_PROPERTY_META.find((m) => m.key === activeProp) || KEYFRAME_PROPERTY_META[0];
  const currentTimeSec = (kfPlayheadPct / 100) * config.duration;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: "8px 10px 10px", overflowY: "auto" }}>
      {!selected && (
        <div
          style={{
            padding: "7px 10px",
            borderRadius: 8,
            backgroundColor: "rgba(56,189,248,0.09)",
            border: "1px solid rgba(56,189,248,0.28)",
            fontSize: 10,
            fontWeight: 700,
            color: "#7DD3FC",
          }}
        >
          Tap any Text, Image, Card, Button, or Logo on the canvas to animate with diamond keyframes.
        </div>
      )}

      {/* Playback & Keyframe Action Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 5, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            onClick={() => {
              if (!selected) {
                onShowToast?.("Tap an element first");
                return;
              }
              const nextPlay = !isPlaying;
              setIsPlaying(nextPlay);
              if (nextPlay && !parsedConfig) {
                commitTimeline(config, "Create keyframe timeline");
              }
              requestHtmlKeyframePlay(selected.eid, nextPlay ? "play" : "pause", {
                keyframesRaw: serializeKeyframeTimeline(config),
              });
            }}
            style={{
              height: 28,
              padding: "0 10px",
              borderRadius: 7,
              border: "1px solid #22D3EE",
              backgroundColor: isPlaying ? "#22D3EE" : "rgba(34,211,238,0.14)",
              color: isPlaying ? "#061018" : "#22D3EE",
              fontSize: 10,
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            {isPlaying ? "⏸ Pause" : "▶ Play"}
          </button>

          <button
            type="button"
            onClick={() => handleAddOrUpdateKeyframeAtPlayhead()}
            style={{
              height: 28,
              padding: "0 9px",
              borderRadius: 7,
              border: "1px solid rgba(245,158,11,0.55)",
              backgroundColor: "rgba(245,158,11,0.15)",
              color: "#FBBF24",
              fontSize: 10,
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            + ◆ Add Keyframe
          </button>

          <button
            type="button"
            disabled={!parsedConfig}
            onClick={handleDeleteKeyframe}
            style={{
              height: 28,
              padding: "0 8px",
              borderRadius: 7,
              border: "1px solid #3B222A",
              backgroundColor: parsedConfig ? "#26131A" : "#141720",
              color: parsedConfig ? "#FCA5A5" : "#64748B",
              fontSize: 10,
              fontWeight: 800,
              cursor: parsedConfig ? "pointer" : "not-allowed",
            }}
          >
            - ◆
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button
            type="button"
            onClick={() => setKfAutoKey(!kfAutoKey)}
            style={{
              height: 26,
              padding: "0 7px",
              borderRadius: 6,
              border: `1px solid ${kfAutoKey ? "#22D3EE" : "#262C3D"}`,
              backgroundColor: kfAutoKey ? "rgba(34,211,238,0.18)" : "#141720",
              color: kfAutoKey ? "#22D3EE" : "#94A3B8",
              fontSize: 9.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Auto-Key {kfAutoKey ? "ON" : "OFF"}
          </button>

          <button
            type="button"
            onClick={() => commitTimeline({ ...ensureActiveTimeline(), loop: !config.loop }, "Toggle loop")}
            style={{
              height: 26,
              padding: "0 7px",
              borderRadius: 6,
              border: `1px solid ${config.loop ? "#22D3EE" : "#262C3D"}`,
              backgroundColor: config.loop ? "rgba(34,211,238,0.18)" : "#141720",
              color: config.loop ? "#22D3EE" : "#94A3B8",
              fontSize: 9.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ↺ Loop
          </button>

          <button
            type="button"
            onClick={() => commitTimeline({ ...ensureActiveTimeline(), yoyo: !config.yoyo }, "Toggle yoyo")}
            style={{
              height: 26,
              padding: "0 7px",
              borderRadius: 6,
              border: `1px solid ${config.yoyo ? "#F59E0B" : "#262C3D"}`,
              backgroundColor: config.yoyo ? "rgba(245,158,11,0.18)" : "#141720",
              color: config.yoyo ? "#FBBF24" : "#94A3B8",
              fontSize: 9.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ⇄ Yoyo
          </button>
        </div>
      </div>

      {/* Scrubbable CapCut Horizontal Timeline Ruler + Diamond Track */}
      <div
        style={{
          backgroundColor: "#07090F",
          border: "1px solid #202638",
          borderRadius: 10,
          padding: "7px 10px 10px",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 10, fontWeight: 800 }}>
          <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
            {currentTimeSec.toFixed(2)}s / {config.duration.toFixed(2)}s ({Math.round(kfPlayheadPct)}%)
          </span>
          <span style={{ color: "#94A3B8" }}>{config.keyframes.length} ◆ Keyframes</span>
        </div>

        <div
          ref={rulerRef}
          style={{
            position: "relative",
            height: 46,
            borderRadius: 7,
            backgroundColor: "#111623",
            border: "1px solid #1E2536",
            touchAction: "none",
            cursor: "ew-resize",
            userSelect: "none",
          }}
          onPointerDown={(e) => {
            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
            setDraggingPlayhead(true);
            handleScrubToPct(pctFromPointer(e.clientX));
          }}
          onPointerMove={(e) => {
            if (draggingKfId && parsedConfig) {
              const newPct = Math.max(0, Math.min(100, Math.round(pctFromPointer(e.clientX))));
              const next: KeyframeTimelineConfig = {
                ...parsedConfig,
                keyframes: parsedConfig.keyframes
                  .map((k) => (k.id === draggingKfId ? { ...k, timePct: newPct } : k))
                  .sort((a, b) => a.timePct - b.timePct),
              };
              commitTimeline(next, "Retime keyframe", `retime-${draggingKfId}`);
              handleScrubToPct(newPct);
              return;
            }
            if (draggingPlayhead) {
              handleScrubToPct(pctFromPointer(e.clientX));
            }
          }}
          onPointerUp={() => {
            setDraggingPlayhead(false);
            setDraggingKfId(null);
          }}
        >
          {/* Ruler Tick Marks */}
          {[0, 25, 50, 75, 100].map((tick) => (
            <div
              key={tick}
              style={{
                position: "absolute",
                left: `${tick}%`,
                top: 2,
                transform: "translateX(-50%)",
                fontSize: 8.5,
                color: "#64748B",
                pointerEvents: "none",
              }}
            >
              {tick}%
            </div>
          ))}

          {/* Track Horizontal Baseline */}
          <div
            style={{
              position: "absolute",
              left: 6,
              right: 6,
              top: 28,
              height: 3,
              borderRadius: 99,
              backgroundColor: "#1F2937",
              pointerEvents: "none",
            }}
          />

          {/* Diamond Keyframe Markers */}
          {config.keyframes.map((kf) => {
            const isSel = selectedKf?.id === kf.id;
            const atPlayhead = Math.abs(kf.timePct - kfPlayheadPct) <= 2;
            return (
              <div
                key={kf.id}
                title={`Keyframe @ ${kf.timePct}%`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                  setSelectedKfId(kf.id);
                  setDraggingKfId(kf.id);
                  handleScrubToPct(kf.timePct);
                }}
                style={{
                  position: "absolute",
                  left: `${kf.timePct}%`,
                  top: 21,
                  width: 15,
                  height: 15,
                  transform: "translateX(-50%) rotate(45deg)",
                  backgroundColor: isSel ? "#F59E0B" : atPlayhead ? "#22D3EE" : "#38BDF8",
                  border: "2px solid #090D16",
                  boxShadow: isSel ? "0 0 10px rgba(245,158,11,0.8)" : "0 0 6px rgba(34,211,238,0.5)",
                  cursor: "pointer",
                  zIndex: isSel ? 4 : 3,
                }}
              />
            );
          })}

          {/* Vertical Playhead Needle */}
          <div
            style={{
              position: "absolute",
              left: `${kfPlayheadPct}%`,
              top: 0,
              bottom: 0,
              width: 2,
              backgroundColor: "#FFFFFF",
              boxShadow: "0 0 8px #22D3EE",
              transform: "translateX(-50%)",
              pointerEvents: "none",
              zIndex: 5,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                backgroundColor: "#22D3EE",
                marginLeft: -4,
                marginTop: -2,
              }}
            />
          </div>
        </div>
      </div>

      {/* Property Track Selector Pills */}
      <div style={{ display: "flex", gap: 4, overflowX: "auto", scrollbarWidth: "none" }}>
        {KEYFRAME_PROPERTY_META.map((m) => {
          const active = activeProp === m.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setActiveProp(m.key)}
              style={{
                height: 24,
                padding: "0 8px",
                borderRadius: 999,
                border: `1px solid ${active ? "#22D3EE" : "#252B3B"}`,
                backgroundColor: active ? "#22D3EE" : "#141824",
                color: active ? "#061018" : "#CBD5E1",
                fontSize: 9.5,
                fontWeight: 800,
                whiteSpace: "nowrap",
                cursor: "pointer",
              }}
            >
              {m.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Active Property Slider + Color / Clip-Path / Transform-Origin */}
      <div
        style={{
          backgroundColor: "#111520",
          border: "1px solid #1E2434",
          borderRadius: 9,
          padding: 8,
          display: "flex",
          flexDirection: "column",
          gap: 7,
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, fontWeight: 700 }}>
            <span style={{ color: "#CBD5E1" }}>{activeMeta.label} @ {Math.round(kfPlayheadPct)}%</span>
            <span style={{ color: "#22D3EE", fontVariantNumeric: "tabular-nums" }}>
              {Number(interpolatedNow[activeProp] ?? activeMeta.defaultValue).toFixed(activeMeta.step < 1 ? 2 : 0)}
              {activeMeta.unit}
            </span>
          </div>
          <input
            type="range"
            min={activeMeta.min}
            max={activeMeta.max}
            step={activeMeta.step}
            value={Number(interpolatedNow[activeProp] ?? activeMeta.defaultValue)}
            onChange={(e) => updatePropAtPlayhead(activeProp, Number(e.target.value))}
            style={{ width: "100%", accentColor: "#22D3EE", cursor: "pointer" }}
          />
        </label>

        {/* Quick Color, Clip-Path & Transform Origin */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 5 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#94A3B8" }}>
            <span>Color</span>
            <input
              type="color"
              value={interpolatedNow.color || "#ffffff"}
              onChange={(e) => updatePropAtPlayhead("color", e.target.value)}
              style={{ width: 28, height: 22, border: "none", background: "none", cursor: "pointer" }}
            />
          </label>

          <select
            value={String(interpolatedNow.clipPath || "none")}
            onChange={(e) => updatePropAtPlayhead("clipPath", e.target.value)}
            style={{
              height: 24,
              borderRadius: 6,
              border: "1px solid #2A3142",
              backgroundColor: "#0B0D14",
              color: "#F8FAFC",
              fontSize: 9.5,
              fontWeight: 700,
              padding: "0 4px",
            }}
          >
            {CLIP_PATH_PRESETS.map((cp) => (
              <option key={cp.id} value={cp.id}>
                Clip: {cp.label}
              </option>
            ))}
          </select>

          <select
            value={String(interpolatedNow.transformOrigin || "50% 50%")}
            onChange={(e) => updatePropAtPlayhead("transformOrigin", e.target.value)}
            style={{
              height: 24,
              borderRadius: 6,
              border: "1px solid #2A3142",
              backgroundColor: "#0B0D14",
              color: "#F8FAFC",
              fontSize: 9.5,
              fontWeight: 700,
              padding: "0 4px",
            }}
          >
            {TRANSFORM_ORIGIN_PRESETS.map((o) => (
              <option key={o} value={o}>
                Origin: {o}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Duration, Speed, Trigger, Scroll-Scrub, Pin, Stagger & Easing */}
      <div
        style={{
          backgroundColor: "#111520",
          border: "1px solid #1E2434",
          borderRadius: 9,
          padding: 8,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 6,
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: "#94A3B8" }}>
            <span>Duration</span>
            <span style={{ color: "#22D3EE" }}>{config.duration.toFixed(1)}s</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={10}
            step={0.1}
            value={config.duration}
            onChange={(e) =>
              commitTimeline(
                { ...ensureActiveTimeline(), duration: Number(e.target.value) },
                "Timeline duration",
                "kf-dur"
              )
            }
            style={{ width: "100%", accentColor: "#22D3EE" }}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9.5, color: "#94A3B8" }}>
            <span>Speed</span>
            <span style={{ color: "#F59E0B" }}>{config.speed.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.25}
            max={3}
            step={0.05}
            value={config.speed}
            onChange={(e) =>
              commitTimeline(
                { ...ensureActiveTimeline(), speed: Number(e.target.value) },
                "Timeline speed",
                "kf-spd"
              )
            }
            style={{ width: "100%", accentColor: "#F59E0B" }}
          />
        </label>

        <select
          value={config.trigger}
          onChange={(e) =>
            commitTimeline(
              { ...ensureActiveTimeline(), trigger: e.target.value as KeyframeTrigger },
              "Timeline trigger"
            )
          }
          style={{
            height: 25,
            borderRadius: 6,
            border: "1px solid #2A3142",
            backgroundColor: "#0B0D14",
            color: "#F8FAFC",
            fontSize: 9.5,
            fontWeight: 700,
            padding: "0 5px",
          }}
        >
          <option value="load">Trigger: On Load</option>
          <option value="scroll">Trigger: On Scroll View</option>
          <option value="scroll-scrub">Trigger: Scroll-Scrub (0–100%)</option>
          <option value="hover">Trigger: On Hover</option>
          <option value="click">Trigger: On Click</option>
        </select>

        <select
          value={selectedKf?.easing || "ease-out"}
          onChange={(e) => {
            const nextEase = e.target.value as KeyframeEasingId;
            const base = ensureActiveTimeline();
            const preset = KEYFRAME_EASING_LIBRARY.find((l) => l.id === nextEase);
            base.keyframes = base.keyframes.map((k) =>
              k.id === selectedKf?.id
                ? { ...k, easing: nextEase, bezier: preset?.bezier ?? k.bezier }
                : k
            );
            commitTimeline(base, "Keyframe easing");
          }}
          style={{
            height: 25,
            borderRadius: 6,
            border: "1px solid #2A3142",
            backgroundColor: "#0B0D14",
            color: "#F8FAFC",
            fontSize: 9.5,
            fontWeight: 700,
            padding: "0 5px",
          }}
        >
          {KEYFRAME_EASING_LIBRARY.map((e) => (
            <option key={e.id} value={e.id}>
              Ease: {e.label}
            </option>
          ))}
        </select>

        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
          <button
            type="button"
            onClick={() => setShowBezier((v) => !v)}
            style={{
              height: 24,
              padding: "0 8px",
              borderRadius: 6,
              border: `1px solid ${showBezier ? "#38BDF8" : "#262C3D"}`,
              backgroundColor: showBezier ? "rgba(56,189,248,0.16)" : "#141824",
              color: showBezier ? "#38BDF8" : "#CBD5E1",
              fontSize: 9.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {showBezier ? "Hide Bézier Graph" : "Edit Cubic-Bézier Curve"}
          </button>

          <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#CBD5E1" }}>
            <input
              type="checkbox"
              checked={Boolean(config.pinElement)}
              onChange={(e) =>
                commitTimeline({ ...ensureActiveTimeline(), pinElement: e.target.checked }, "Pin element")
              }
            />
            <span>Pin</span>
          </label>

          <label style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9.5, color: "#CBD5E1" }}>
            <span>Stagger</span>
            <input
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={config.stagger ?? 0}
              onChange={(e) =>
                commitTimeline(
                  { ...ensureActiveTimeline(), stagger: Number(e.target.value) || 0 },
                  "Stagger delay"
                )
              }
              style={{
                width: 44,
                height: 22,
                borderRadius: 5,
                border: "1px solid #2A3142",
                backgroundColor: "#0B0D14",
                color: "#22D3EE",
                fontSize: 9.5,
                padding: "0 4px",
              }}
            />
          </label>
        </div>

        {showBezier && (
          <div style={{ gridColumn: "1 / -1", paddingTop: 4 }}>
            <BezierCurveEditor
              bezier={selectedKf?.bezier || [0.22, 1, 0.36, 1]}
              onChange={(nextBez) => {
                const base = ensureActiveTimeline();
                base.keyframes = base.keyframes.map((k) =>
                  k.id === selectedKf?.id
                    ? { ...k, easing: "custom-bezier", bezier: nextBez }
                    : k
                );
                commitTimeline(base, "Custom cubic-bezier", "kf-bezier");
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
