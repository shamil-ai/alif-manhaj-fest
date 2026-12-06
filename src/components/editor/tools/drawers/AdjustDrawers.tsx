import React, { useEffect, useMemo, useRef, useState } from "react";
import { Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { buildCurveSvgPath } from "@/lib/siteEditor/toneCurve";
import type { Adjust, Pt } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  TouchSlider,
} from "./DrawerPrimitives";

type AdjustTargetMode = "element" | "section-bg" | "page-bg";

function useAdjustTarget(ctx: DrawerProps["ctx"]) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const primaryImg = useMemo(
    () => ab?.elements.find((e) => e.kind === "image"),
    [ab]
  );

  // Smart default: selected element > section bg (if it has image/color) > primary image > section bg
  const hasSectionVisual = Boolean(
    ab?.background?.path ||
      ab?.background?.builtinId ||
      (ab?.background?.color && ab.background.color !== "transparent")
  );
  const fallbackEl = el ?? (!hasSectionVisual && primaryImg ? primaryImg : undefined);

  const [mode, setMode] = useState<AdjustTargetMode>(() => {
    if (el) return "element";
    if (!hasSectionVisual && primaryImg) return "element";
    if (sec && sec.kind === "artboard") return "section-bg";
    return "page-bg";
  });

  const activeEl = mode === "element" ? fallbackEl : undefined;
  const effectiveMode: AdjustTargetMode =
    mode === "element" && !activeEl
      ? sec?.kind === "artboard"
        ? "section-bg"
        : "page-bg"
      : mode === "section-bg" && (!sec || sec.kind !== "artboard")
      ? "page-bg"
      : mode;

  const adjust: Adjust =
    effectiveMode === "element" && activeEl
      ? activeEl.fx?.adjust ?? {}
      : effectiveMode === "section-bg"
      ? ab?.background?.fx?.adjust ?? {}
      : ctx.doc.pageBackground?.fx?.adjust ?? {};

  const targetId =
    effectiveMode === "element" && activeEl
      ? activeEl.id
      : effectiveMode === "section-bg"
      ? sec?.id ?? "secbg"
      : "pagebg";

  const buildAdjustProducer =
    (patch: Partial<Adjust>) => (d: typeof ctx.doc) => {
      if (effectiveMode === "element" && activeEl && sec) {
        return updateElementInDoc(d, sec.id, ctx.breakpoint, activeEl.id, (cur) => ({
          ...cur,
          fx: {
            ...(cur.fx ?? {}),
            adjust: { ...(cur.fx?.adjust ?? {}), ...patch },
          },
        }));
      }
      if (effectiveMode === "section-bg" && sec && sec.kind === "artboard") {
        return updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
          ...cur,
          background: {
            ...cur.background,
            fx: {
              ...(cur.background?.fx ?? {}),
              adjust: { ...(cur.background?.fx?.adjust ?? {}), ...patch },
            },
          },
        }));
      }
      return {
        ...d,
        pageBackground: {
          ...(d.pageBackground ?? {}),
          fx: {
            ...(d.pageBackground?.fx ?? {}),
            adjust: { ...(d.pageBackground?.fx?.adjust ?? {}), ...patch },
          },
        },
      };
    };

  const previewAdjust = (patch: Partial<Adjust>) => {
    ctx.preview(buildAdjustProducer(patch));
  };

  const patchAdjust = (patch: Partial<Adjust>, label: string, key?: string) => {
    ctx.commit(label, buildAdjustProducer(patch), key);
  };

  const resetAll = () => {
    if (effectiveMode === "element" && activeEl && sec) {
      ctx.commit("Reset adjustments", (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, activeEl.id, (cur) => ({
          ...cur,
          fx: { ...(cur.fx ?? {}), adjust: undefined },
        }))
      );
    } else if (effectiveMode === "section-bg" && sec && sec.kind === "artboard") {
      ctx.commit("Reset section background adjustments", (d) =>
        updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
          ...cur,
          background: {
            ...cur.background,
            fx: { ...(cur.background?.fx ?? {}), adjust: undefined },
          },
        }))
      );
    } else {
      ctx.commit("Reset page background adjustments", (d) => ({
        ...d,
        pageBackground: {
          ...(d.pageBackground ?? {}),
          fx: { ...(d.pageBackground?.fx ?? {}), adjust: undefined },
        },
      }));
    }
  };

  return {
    activeEl,
    sec,
    mode: effectiveMode,
    setMode,
    targetId,
    adjust,
    previewAdjust,
    patchAdjust,
    resetAll,
  };
}

function AdjustTargetBar({
  target,
  onReset,
  onHoldCompareStart,
  onHoldCompareEnd,
}: {
  target: ReturnType<typeof useAdjustTarget>;
  onReset: () => void;
  onHoldCompareStart?: () => void;
  onHoldCompareEnd?: () => void;
}) {
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-[#262B36]">
      <View className="flex-row flex-wrap gap-1.5">
        {target.activeEl || target.mode === "element" ? (
          <DrawerPillButton
            label={target.activeEl?.name || "Element"}
            active={target.mode === "element"}
            onPress={() => target.setMode("element")}
          />
        ) : null}
        {target.sec?.kind === "artboard" && (
          <DrawerPillButton
            label="Section BG"
            active={target.mode === "section-bg"}
            onPress={() => target.setMode("section-bg")}
          />
        )}
        <DrawerPillButton
          label="Page BG"
          active={target.mode === "page-bg"}
          onPress={() => target.setMode("page-bg")}
        />
      </View>
      <View className="flex-row gap-1.5 items-center">
        {onHoldCompareStart && onHoldCompareEnd && (
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              onHoldCompareStart();
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              onHoldCompareEnd();
            }}
            onPointerLeave={() => onHoldCompareEnd()}
            onPointerCancel={() => onHoldCompareEnd()}
            style={{
              padding: "6px 10px",
              borderRadius: 10,
              border: "1px solid #38BDF8",
              backgroundColor: "rgba(56,189,248,0.16)",
              color: "#38BDF8",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
              userSelect: "none",
            }}
          >
            Hold: Before
          </div>
        )}
        <DrawerPillButton label="Reset" danger onPress={onReset} />
      </View>
    </View>
  );
}

export function AdjustLightDrawer({ ctx }: DrawerProps) {
  const target = useAdjustTarget(ctx);
  const { targetId: id, adjust, previewAdjust, patchAdjust, resetAll } = target;

  return (
    <View className="gap-2.5">
      <AdjustTargetBar target={target} onReset={resetAll} />
      <TouchSlider
        label="Exposure"
        value={adjust.exposure ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(exposure) => previewAdjust({ exposure })}
        onChangeEnd={(exposure) => patchAdjust({ exposure }, "Exposure", `exp_${id}`)}
      />
      <TouchSlider
        label="Brightness"
        value={adjust.brightness ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(brightness) => previewAdjust({ brightness })}
        onChangeEnd={(brightness) =>
          patchAdjust({ brightness }, "Brightness", `bri_${id}`)
        }
      />
      <TouchSlider
        label="Contrast"
        value={adjust.contrast ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(contrast) => previewAdjust({ contrast })}
        onChangeEnd={(contrast) => patchAdjust({ contrast }, "Contrast", `con_${id}`)}
      />
      <TouchSlider
        label="Highlights"
        value={adjust.highlights ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(highlights) => previewAdjust({ highlights })}
        onChangeEnd={(highlights) =>
          patchAdjust({ highlights }, "Highlights", `hi_${id}`)
        }
      />
      <TouchSlider
        label="Shadows"
        value={adjust.shadows ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(shadows) => previewAdjust({ shadows })}
        onChangeEnd={(shadows) => patchAdjust({ shadows }, "Shadows", `shd_${id}`)}
      />
      <TouchSlider
        label="Whites"
        value={adjust.whites ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(whites) => previewAdjust({ whites })}
        onChangeEnd={(whites) => patchAdjust({ whites }, "Whites", `wh_${id}`)}
      />
      <TouchSlider
        label="Blacks"
        value={adjust.blacks ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(blacks) => previewAdjust({ blacks })}
        onChangeEnd={(blacks) => patchAdjust({ blacks }, "Blacks", `blk_${id}`)}
      />
    </View>
  );
}

export function AdjustColorDrawer({ ctx }: DrawerProps) {
  const target = useAdjustTarget(ctx);
  const { targetId: id, adjust, previewAdjust, patchAdjust, resetAll } = target;

  return (
    <View className="gap-2.5">
      <AdjustTargetBar target={target} onReset={resetAll} />
      <TouchSlider
        label="Temperature"
        value={adjust.temperature ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        gradientTrack="linear-gradient(90deg, #3B82F6 0%, #64748B 50%, #F59E0B 100%)"
        accentColor="#F59E0B"
        onChange={(temperature) => previewAdjust({ temperature })}
        onChangeEnd={(temperature) =>
          patchAdjust({ temperature }, "Temperature", `tmp_${id}`)
        }
      />
      <TouchSlider
        label="Tint"
        value={adjust.tint ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        gradientTrack="linear-gradient(90deg, #10B981 0%, #64748B 50%, #EC4899 100%)"
        accentColor="#EC4899"
        onChange={(tint) => previewAdjust({ tint })}
        onChangeEnd={(tint) => patchAdjust({ tint }, "Tint", `tnt_${id}`)}
      />
      <TouchSlider
        label="Vibrance"
        value={adjust.vibrance ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        accentColor="#00A878"
        onChange={(vibrance) => previewAdjust({ vibrance })}
        onChangeEnd={(vibrance) => patchAdjust({ vibrance }, "Vibrance", `vib_${id}`)}
      />
      <TouchSlider
        label="Saturation"
        value={adjust.saturation ?? 0}
        min={-100}
        max={100}
        step={1}
        defaultValue={0}
        gradientTrack="linear-gradient(90deg, #475569 0%, #EF4444 50%, #E6007E 100%)"
        accentColor="#E6007E"
        onChange={(saturation) => previewAdjust({ saturation })}
        onChangeEnd={(saturation) =>
          patchAdjust({ saturation }, "Saturation", `sat_${id}`)
        }
      />
      <TouchSlider
        label="Hue"
        value={adjust.hue ?? 0}
        min={-180}
        max={180}
        step={1}
        defaultValue={0}
        unit="°"
        gradientTrack="linear-gradient(90deg, #EF4444 0%, #EAB308 25%, #22C55E 50%, #3B82F6 75%, #EF4444 100%)"
        onChange={(hue) => previewAdjust({ hue })}
        onChangeEnd={(hue) => patchAdjust({ hue }, "Hue", `hue_${id}`)}
      />
    </View>
  );
}

const DEFAULT_CURVE_PTS: Pt[] = [
  { x: 0, y: 0 },
  { x: 255, y: 255 },
];

export function AdjustCurveDrawer({ ctx }: DrawerProps) {
  const target = useAdjustTarget(ctx);
  const { targetId: id, adjust, patchAdjust, resetAll } = target;
  const [channel, setChannel] = useState<"master" | "r" | "g" | "b">("master");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragIdxRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ idx: number; ts: number }>({ idx: -1, ts: 0 });

  const curve = adjust.curve ?? { master: DEFAULT_CURVE_PTS };
  const pts: Pt[] = useMemo(
    () =>
      (curve[channel] && curve[channel]!.length >= 2
        ? curve[channel]!
        : DEFAULT_CURVE_PTS
      )
        .slice()
        .sort((a, b) => a.x - b.x),
    [curve, channel]
  );

  // Keep latest points in a ref so rapid touch pointerMove events never use stale closures
  const livePtsRef = useRef<Pt[]>(pts);
  useEffect(() => {
    livePtsRef.current = pts;
  }, [pts]);

  const strokeColor =
    channel === "r"
      ? "#EF4444"
      : channel === "g"
      ? "#22C55E"
      : channel === "b"
      ? "#3B82F6"
      : "#F8FAFC";

  const commitPoints = (nextPts: Pt[], coalesce = true) => {
    const clean = [...nextPts].sort((a, b) => a.x - b.x);
    livePtsRef.current = clean;
    patchAdjust(
      {
        curve: {
          ...curve,
          master: curve.master ?? DEFAULT_CURVE_PTS,
          [channel]: clean,
        },
      },
      `Tone curve (${channel.toUpperCase()})`,
      coalesce ? `crv_${id}_${channel}` : undefined
    );
  };

  const clientToCurve = (
    clientX: number,
    clientY: number
  ): { pt: Pt; pxPerUnit: number } => {
    const svg = svgRef.current;
    if (!svg) return { pt: { x: 128, y: 128 }, pxPerUnit: 1 };
    const rect = svg.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / w));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / h));
    return {
      pt: {
        x: Math.round(nx * 255),
        y: Math.round((1 - ny) * 255),
      },
      pxPerUnit: w / 255,
    };
  };

  // True Fritsch-Carlson Monotone Cubic Hermite Spline SVG path in 256x256 1:1 coordinates
  const pathD = useMemo(() => buildCurveSvgPath(pts, 255, 128), [pts]);

  const removeSelectedPoint = () => {
    if (
      selectedIdx === null ||
      selectedIdx <= 0 ||
      selectedIdx >= pts.length - 1
    ) {
      return;
    }
    const next = pts.filter((_, i) => i !== selectedIdx);
    setSelectedIdx(null);
    commitPoints(next, false);
  };

  return (
    <View className="gap-2.5 pb-2">
      <AdjustTargetBar target={target} onReset={resetAll} />
      <View className="flex-row flex-wrap items-center justify-between gap-1.5">
        <View className="flex-row gap-1.5">
          {(["master", "r", "g", "b"] as const).map((ch) => (
            <DrawerPillButton
              key={ch}
              label={ch.toUpperCase()}
              active={channel === ch}
              onPress={() => {
                setChannel(ch);
                setSelectedIdx(null);
              }}
            />
          ))}
        </View>
        <View className="flex-row gap-1.5">
          {selectedIdx !== null &&
            selectedIdx > 0 &&
            selectedIdx < pts.length - 1 && (
              <DrawerPillButton
                label="Del Pt"
                danger
                onPress={removeSelectedPoint}
              />
            )}
          <DrawerPillButton
            label="Reset"
            danger
            onPress={() => {
              setSelectedIdx(null);
              if (channel === "master") {
                const nextCurve = { ...curve, master: DEFAULT_CURVE_PTS };
                const hasOthers = Boolean(
                  nextCurve.r || nextCurve.g || nextCurve.b
                );
                patchAdjust(
                  { curve: hasOthers ? nextCurve : undefined },
                  "Reset MASTER curve"
                );
              } else {
                const nextCurve = { ...curve };
                delete nextCurve[channel];
                patchAdjust(
                  { curve: nextCurve },
                  `Reset ${channel.toUpperCase()} curve`
                );
              }
            }}
          />
        </View>
      </View>

      {/* True 1:1 square Lightroom curve container */}
      <div
        style={{
          width: "100%",
          maxWidth: 224,
          aspectRatio: "1 / 1",
          margin: "0 auto",
          backgroundColor: "#0B0D11",
          border: "1px solid #262B36",
          borderRadius: 12,
          overflow: "hidden",
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          WebkitTouchCallout: "none",
          position: "relative",
        }}
      >
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          viewBox="0 0 255 255"
          preserveAspectRatio="xMidYMid meet"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            touchAction: "none",
            cursor: "crosshair",
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            try {
              (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
            } catch {
              // Ignore pointer capture errors
            }
            const curPts = livePtsRef.current;
            const { pt, pxPerUnit } = clientToCurve(e.clientX, e.clientY);
            // ~24px touch hit radius converted to 0..255 coordinates
            const hitRadius = Math.max(16, 24 / Math.max(0.25, pxPerUnit));

            let hitIdx = -1;
            let bestDist = hitRadius;
            curPts.forEach((p, idx) => {
              const d = Math.hypot(p.x - pt.x, p.y - pt.y);
              if (d < bestDist) {
                bestDist = d;
                hitIdx = idx;
              }
            });

            if (hitIdx !== -1) {
              const now = Date.now();
              if (
                lastTapRef.current.idx === hitIdx &&
                now - lastTapRef.current.ts < 340 &&
                hitIdx > 0 &&
                hitIdx < curPts.length - 1
              ) {
                lastTapRef.current = { idx: -1, ts: 0 };
                dragIdxRef.current = null;
                setSelectedIdx(null);
                commitPoints(
                  curPts.filter((_, i) => i !== hitIdx),
                  false
                );
                return;
              }
              lastTapRef.current = { idx: hitIdx, ts: now };
              dragIdxRef.current = hitIdx;
              setSelectedIdx(hitIdx);
            } else {
              // Add new interior point clamped strictly inside endpoints
              const clampedPt = {
                x: Math.max(
                  curPts[0].x + 3,
                  Math.min(curPts[curPts.length - 1].x - 3, pt.x)
                ),
                y: pt.y,
              };
              const nextPts = [...curPts, clampedPt].sort((a, b) => a.x - b.x);
              const newIdx = nextPts.findIndex(
                (p) => p.x === clampedPt.x && p.y === clampedPt.y
              );
              lastTapRef.current = { idx: newIdx, ts: Date.now() };
              dragIdxRef.current = newIdx;
              setSelectedIdx(newIdx);
              commitPoints(nextPts, true);
            }
          }}
          onPointerMove={(e) => {
            const idx = dragIdxRef.current;
            const curPts = livePtsRef.current;
            if (idx === null || idx < 0 || idx >= curPts.length) return;
            e.stopPropagation();
            e.preventDefault();
            const { pt } = clientToCurve(e.clientX, e.clientY);
            const minX = idx === 0 ? 0 : curPts[idx - 1].x + 3;
            const maxX = idx === curPts.length - 1 ? 255 : curPts[idx + 1].x - 3;
            const clampedX = Math.max(minX, Math.min(maxX, pt.x));
            const nextPts = curPts.map((p, i) =>
              i === idx ? { x: clampedX, y: pt.y } : p
            );
            commitPoints(nextPts, true);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            dragIdxRef.current = null;
            try {
              if ((e.currentTarget as SVGSVGElement).hasPointerCapture(e.pointerId)) {
                (e.currentTarget as SVGSVGElement).releasePointerCapture(e.pointerId);
              }
            } catch {
              // Ignore
            }
          }}
          onPointerCancel={() => {
            dragIdxRef.current = null;
          }}
        >
          {/* Subtle 4x4 Lightroom grid */}
          {[63.75, 127.5, 191.25].map((v) => (
            <React.Fragment key={v}>
              <line
                x1={v}
                y1={0}
                x2={v}
                y2={255}
                stroke="#1E2430"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
              <line
                x1={0}
                y1={v}
                x2={255}
                y2={v}
                stroke="#1E2430"
                strokeWidth={1}
                vectorEffect="non-scaling-stroke"
              />
            </React.Fragment>
          ))}
          {/* Faint dashed diagonal reference line */}
          <line
            x1={0}
            y1={255}
            x2={255}
            y2={0}
            stroke="#334155"
            strokeWidth={1}
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          {/* Smooth Monotone Cubic Hermite Spline curve */}
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {/* Perfectly circular 1:1 control handles */}
          {pts.map((p, idx) => {
            const active = selectedIdx === idx;
            const isEndpoint = idx === 0 || idx === pts.length - 1;
            return (
              <circle
                key={`${idx}-${isEndpoint ? "end" : "mid"}`}
                cx={p.x}
                cy={255 - p.y}
                r={active ? 7.5 : isEndpoint ? 6 : 5.5}
                fill={active ? strokeColor : isEndpoint ? "#FFFFFF" : "#0B0D11"}
                stroke={strokeColor}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
      </div>

      <Text className="text-[11px] leading-4 text-[#9AA3B2] text-center px-1 pb-1">
        Tap or drag on the {channel.toUpperCase()} curve to add/adjust points. Double-tap an interior point to remove it.
      </Text>
    </View>
  );
}

export function AdjustBlurDrawer({ ctx }: DrawerProps) {
  const target = useAdjustTarget(ctx);
  const { targetId: id, adjust, previewAdjust, patchAdjust, resetAll } = target;
  const blur = adjust.blur ?? {
    mode: "gaussian" as const,
    amount: 0,
    focusSize: 50,
    feather: 30,
    invert: false,
    center: { x: 50, y: 50 },
    angle: 0,
  };

  const previewBlur = (p: Partial<typeof blur>) =>
    previewAdjust({ blur: { ...blur, ...p } });
  const patchBlur = (p: Partial<typeof blur>, key?: string) =>
    patchAdjust({ blur: { ...blur, ...p } }, "Manual blur", key);

  return (
    <View className="gap-2.5">
      <AdjustTargetBar target={target} onReset={resetAll} />
      <DrawerSectionLabel>Blur Mode</DrawerSectionLabel>
      <View className="flex-row gap-2">
        {(["gaussian", "radial", "linear"] as const).map((m) => (
          <DrawerPillButton
            key={m}
            label={m[0].toUpperCase() + m.slice(1)}
            active={blur.mode === m}
            onPress={() => patchBlur({ mode: m })}
          />
        ))}
      </View>
      <TouchSlider
        label="Blur Amount"
        value={blur.amount}
        min={0}
        max={50}
        step={1}
        defaultValue={0}
        unit="px"
        onChange={(amount) => previewBlur({ amount })}
        onChangeEnd={(amount) => patchBlur({ amount }, `bl_a_${id}`)}
      />
      {blur.mode !== "gaussian" && (
        <>
          <TouchSlider
            label="Focus Size"
            value={blur.focusSize}
            min={5}
            max={100}
            step={1}
            defaultValue={50}
            unit="%"
            onChange={(focusSize) => previewBlur({ focusSize })}
            onChangeEnd={(focusSize) => patchBlur({ focusSize }, `bl_f_${id}`)}
          />
          <TouchSlider
            label="Feather"
            value={blur.feather}
            min={0}
            max={100}
            step={1}
            defaultValue={30}
            unit="%"
            onChange={(feather) => previewBlur({ feather })}
            onChangeEnd={(feather) => patchBlur({ feather }, `bl_e_${id}`)}
          />
          {blur.mode === "linear" && (
            <TouchSlider
              label="Angle"
              value={blur.angle ?? 0}
              min={0}
              max={360}
              step={5}
              defaultValue={0}
              unit="°"
              onChange={(angle) => previewBlur({ angle })}
              onChangeEnd={(angle) => patchBlur({ angle }, `bl_ang_${id}`)}
            />
          )}
          <DrawerPillButton
            label={blur.invert ? "Invert Mask: ON" : "Invert Mask: OFF"}
            active={blur.invert}
            onPress={() => patchBlur({ invert: !blur.invert })}
          />
        </>
      )}
    </View>
  );
}

const LIGHTROOM_PRESETS: { id: string; label: string; patch: Partial<Adjust> }[] = [
  {
    id: "natural",
    label: "Natural",
    patch: { exposure: 0, brightness: 0, contrast: 6, vibrance: 8, saturation: 4, temperature: 0, vignette: { amount: 0, feather: 50, color: "#000000", alpha: 60 } },
  },
  {
    id: "vivid",
    label: "Vivid",
    patch: { contrast: 18, vibrance: 32, saturation: 18, clarity: 20, highlights: -10, shadows: 12 },
  },
  {
    id: "warm-film",
    label: "Warm Film",
    patch: { temperature: 22, tint: 8, contrast: 12, highlights: -14, shadows: 14, noise: { amount: 22, alpha: 35, roughness: 55 } },
  },
  {
    id: "moody-dark",
    label: "Moody Dark",
    patch: { exposure: -16, contrast: 28, blacks: -18, shadows: -12, saturation: -14, vignette: { amount: 36, feather: 55, color: "#000000", alpha: 70 } },
  },
  {
    id: "matte",
    label: "Matte",
    patch: { contrast: -12, blacks: 18, whites: -10, saturation: -8, brightness: 4 },
  },
  {
    id: "bw-crisp",
    label: "B&W Crisp",
    patch: { saturation: -100, contrast: 32, clarity: 25, blacks: -12, whites: 10 },
  },
  {
    id: "golden-hour",
    label: "Golden Hour",
    patch: { temperature: 36, vibrance: 24, exposure: 8, shadows: 16, highlights: -12 },
  },
];

export function AdjustEffectsDrawer({ ctx }: DrawerProps) {
  const target = useAdjustTarget(ctx);
  const { targetId: id, adjust, previewAdjust, patchAdjust, resetAll } = target;
  const savedCompareRef = useRef<Adjust | null>(null);
  const vig = adjust.vignette ?? {
    amount: 0,
    feather: 50,
    color: "#000000",
    alpha: 60,
  };
  const noise = adjust.noise ?? { amount: 0, alpha: 35, roughness: 50 };
  const stripes = adjust.stripes ?? {
    opacity: 0,
    repeat: 12,
    angle: 45,
    color: "#FFFFFF",
    alpha: 100,
  };

  return (
    <View className="gap-2.5">
      <AdjustTargetBar
        target={target}
        onReset={resetAll}
        onHoldCompareStart={() => {
          savedCompareRef.current = { ...adjust };
          previewAdjust({
            exposure: 0,
            brightness: 0,
            contrast: 0,
            highlights: 0,
            shadows: 0,
            whites: 0,
            blacks: 0,
            temperature: 0,
            tint: 0,
            vibrance: 0,
            saturation: 0,
            hue: 0,
            clarity: 0,
            sharpen: 0,
            vignette: { amount: 0, feather: 50, color: "#000000", alpha: 0 },
            noise: { amount: 0, alpha: 0, roughness: 50 },
          });
        }}
        onHoldCompareEnd={() => {
          if (savedCompareRef.current) {
            previewAdjust(savedCompareRef.current);
            savedCompareRef.current = null;
          }
        }}
      />
      <DrawerSectionLabel>One-Tap Filter Presets</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {LIGHTROOM_PRESETS.map((preset) => (
          <DrawerPillButton
            key={preset.id}
            label={preset.label}
            onPress={() => patchAdjust(preset.patch, `Filter: ${preset.label}`)}
          />
        ))}
      </View>
      <TouchSlider
        label="Vignette"
        value={vig.amount}
        min={0}
        max={100}
        step={1}
        defaultValue={0}
        unit="%"
        onChange={(amount) => previewAdjust({ vignette: { ...vig, amount } })}
        onChangeEnd={(amount) =>
          patchAdjust({ vignette: { ...vig, amount } }, "Vignette", `vg_${id}`)
        }
      />
      <TouchSlider
        label="Noise / Grain"
        value={noise.amount}
        min={0}
        max={100}
        step={1}
        defaultValue={0}
        unit="%"
        onChange={(amount) => previewAdjust({ noise: { ...noise, amount } })}
        onChangeEnd={(amount) =>
          patchAdjust({ noise: { ...noise, amount } }, "Noise", `ns_${id}`)
        }
      />
      <TouchSlider
        label="Clarity"
        value={adjust.clarity ?? 0}
        min={0}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(clarity) => previewAdjust({ clarity })}
        onChangeEnd={(clarity) => patchAdjust({ clarity }, "Clarity", `clr_${id}`)}
      />
      <TouchSlider
        label="Sharpen"
        value={adjust.sharpen ?? 0}
        min={0}
        max={100}
        step={1}
        defaultValue={0}
        onChange={(sharpen) => previewAdjust({ sharpen })}
        onChangeEnd={(sharpen) => patchAdjust({ sharpen }, "Sharpen", `shp_${id}`)}
      />
      <TouchSlider
        label="Stripes Opacity"
        value={stripes.opacity}
        min={0}
        max={100}
        step={1}
        defaultValue={0}
        unit="%"
        onChange={(opacity) => previewAdjust({ stripes: { ...stripes, opacity } })}
        onChangeEnd={(opacity) =>
          patchAdjust({ stripes: { ...stripes, opacity } }, "Stripes", `st_${id}`)
        }
      />
      <TouchSlider
        label="Stripes Alpha"
        value={stripes.alpha ?? 100}
        min={0}
        max={100}
        step={1}
        defaultValue={100}
        unit="%"
        onChange={(alpha) => previewAdjust({ stripes: { ...stripes, alpha } })}
        onChangeEnd={(alpha) =>
          patchAdjust(
            { stripes: { ...stripes, alpha } },
            "Stripes alpha",
            `sta_${id}`
          )
        }
      />
      <ColorPickerField
        label="Stripes Color"
        value={stripes.color}
        onChange={(color) =>
          patchAdjust(
            { stripes: { ...stripes, color } },
            "Stripes color",
            `stc_${id}`
          )
        }
      />
    </View>
  );
}
