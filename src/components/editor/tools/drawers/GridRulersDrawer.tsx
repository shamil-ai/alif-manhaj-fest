import React from "react";
import { Text, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { updateArtboardInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

const GRID_SIZES = [8, 16, 24, 32, 64] as const;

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

  const patchGrid = (
    patch: Partial<NonNullable<typeof ab>["gridConfig"]>,
    key?: string
  ) => {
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
