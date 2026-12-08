import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { updateArtboardInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./tools/drawers/DrawerPrimitives";

const GRID_SIZES = [8, 16, 24, 32, 64] as const;

export function PixelRulers({
  width,
  height,
  zoom,
}: {
  width: number;
  height: number;
  zoom: number;
}) {
  const scaledW = Math.max(100, Math.round(width * zoom));
  const scaledH = Math.max(100, Math.round(height * zoom));

  const hTicks = useMemo(() => {
    const out: { pos: number; major: boolean; mid: boolean; label?: number }[] = [];
    for (let x = 0; x <= width; x += 10) {
      const major = x % 100 === 0;
      const mid = !major && x % 50 === 0;
      out.push({
        pos: x * zoom,
        major,
        mid,
        label: major ? x : undefined,
      });
    }
    return out;
  }, [width, zoom]);

  const vTicks = useMemo(() => {
    const out: { pos: number; major: boolean; mid: boolean; label?: number }[] = [];
    for (let y = 0; y <= height; y += 10) {
      const major = y % 100 === 0;
      const mid = !major && y % 50 === 0;
      out.push({
        pos: y * zoom,
        major,
        mid,
        label: major ? y : undefined,
      });
    }
    return out;
  }, [height, zoom]);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9992,
      }}
    >
      {/* Top-Left Corner Box */}
      <div
        style={{
          position: "absolute",
          top: -18,
          left: -18,
          width: 18,
          height: 18,
          backgroundColor: "#0F172A",
          borderRight: "1px solid #334155",
          borderBottom: "1px solid #334155",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 8,
          fontWeight: 800,
          color: "#64748B",
        }}
      >
        px
      </div>

      {/* Horizontal Top Ruler */}
      <svg
        width={scaledW}
        height={18}
        viewBox={`0 0 ${scaledW} 18`}
        style={{
          position: "absolute",
          top: -18,
          left: 0,
          backgroundColor: "#0F172A",
          borderBottom: "1px solid #334155",
          display: "block",
        }}
      >
        {hTicks.map((t, i) => (
          <g key={i}>
            <line
              x1={t.pos}
              x2={t.pos}
              y1={t.major ? 2 : t.mid ? 8 : 13}
              y2={18}
              stroke={t.major ? "#94A3B8" : "#475569"}
              strokeWidth={1}
            />
            {t.label !== undefined && (
              <text
                x={t.pos + 2}
                y={10}
                fill="#94A3B8"
                fontSize={8}
                fontWeight={700}
                fontFamily="monospace"
              >
                {t.label}
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Vertical Left Ruler */}
      <svg
        width={18}
        height={scaledH}
        viewBox={`0 0 18 ${scaledH}`}
        style={{
          position: "absolute",
          top: 0,
          left: -18,
          backgroundColor: "#0F172A",
          borderRight: "1px solid #334155",
          display: "block",
        }}
      >
        {vTicks.map((t, i) => (
          <g key={i}>
            <line
              y1={t.pos}
              y2={t.pos}
              x1={t.major ? 2 : t.mid ? 8 : 13}
              x2={18}
              stroke={t.major ? "#94A3B8" : "#475569"}
              strokeWidth={1}
            />
            {t.label !== undefined && (
              <text
                x={2}
                y={t.pos + 8}
                fill="#94A3B8"
                fontSize={7.5}
                fontWeight={700}
                fontFamily="monospace"
              >
                {t.label}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function ConfigurableGridOverlay({
  size = 16,
  opacity = 0.14,
}: {
  size?: number;
  opacity?: number;
}) {
  const safeSize = Math.max(4, Math.min(128, Math.round(size)));
  const safeOp = Math.max(0.03, Math.min(0.6, opacity));
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 9990,
        backgroundImage: `linear-gradient(to right, rgba(59,130,246,${safeOp}) 1px, transparent 1px), linear-gradient(to bottom, rgba(59,130,246,${safeOp}) 1px, transparent 1px)`,
        backgroundSize: `${safeSize}px ${safeSize}px`,
      }}
    />
  );
}

export function GridRulersDrawer({ ctx }: DrawerProps) {
  const showRulers = useEditorStore((s) => s.showRulers);
  const setShowRulers = useEditorStore((s) => s.setShowRulers);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const setSnapEnabled = useEditorStore((s) => s.setSnapEnabled);

  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;

  const gridCfg = ab?.gridConfig ?? {};
  const gridEnabled = Boolean(gridCfg.enabled);
  const gridSize = gridCfg.size ?? 16;
  const gridOpacityPct = Math.round((gridCfg.opacity ?? 0.16) * 100);

  const patchGrid = (patch: Partial<NonNullable<typeof ab>["gridConfig"]>, key?: string) => {
    const targetSec = sec?.kind === "artboard" ? sec : ctx.ensureEditableArtboard()?.section;
    if (!targetSec) return;
    ctx.commit(
      "Update grid settings",
      (d) =>
        updateArtboardInDoc(d, targetSec.id, ctx.breakpoint, (cur) => ({
          ...cur,
          gridConfig: { ...(cur.gridConfig ?? {}), ...patch },
        })),
      key
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Rulers, Grid & Smart Snapping</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label={showRulers ? "Pixel Rulers: ON" : "Pixel Rulers: OFF"}
          active={showRulers}
          onPress={() => setShowRulers(!showRulers)}
        />
        <DrawerPillButton
          label={snapEnabled ? "Smart Snap: ON" : "Smart Snap: OFF"}
          active={snapEnabled}
          onPress={() => setSnapEnabled(!snapEnabled)}
        />
        {ab && (
          <DrawerPillButton
            label={gridEnabled ? "Artboard Grid: ON" : "Artboard Grid: OFF"}
            active={gridEnabled}
            onPress={() => patchGrid({ enabled: !gridEnabled })}
          />
        )}
      </View>

      {ab ? (
        <>
          <View className="flex-row items-center justify-between">
            <DrawerSectionLabel>Grid Cell Size</DrawerSectionLabel>
            <EditableNumberValue
              value={gridSize}
              min={4}
              max={128}
              step={1}
              unit="px"
              ariaLabel="Grid cell size"
              onChange={(size) => patchGrid({ enabled: true, size })}
            />
          </View>
          <View className="flex-row flex-wrap gap-2">
            {GRID_SIZES.map((sz) => (
              <DrawerPillButton
                key={sz}
                label={`${sz}px`}
                active={gridSize === sz}
                onPress={() => patchGrid({ enabled: true, size: sz })}
              />
            ))}
          </View>
          <DrawerStepper
            label="Grid Opacity"
            value={gridOpacityPct}
            min={5}
            max={50}
            step={5}
            unit="%"
            onChange={(v) =>
              patchGrid(
                { enabled: true, opacity: v / 100 },
                `grid-op-${sec?.id ?? "p"}`
              )
            }
          />
        </>
      ) : (
        <Text className="text-[11px] text-[#9AA3B2]">
          Tap any section to customize per-artboard grid size & opacity.
        </Text>
      )}
    </View>
  );
}
