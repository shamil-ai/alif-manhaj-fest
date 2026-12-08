import React from "react";
import { Text, View } from "react-native";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";
import type { ElementLayout } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function ResponsiveLayoutDrawer({ ctx }: DrawerProps) {
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const setBreakpoint = useEditorStore((s) => s.setBreakpoint);
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const layout: ElementLayout = el.layout ?? {
    display: "block",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "stretch",
    gap: 12,
    padding: 0,
    flexWrap: "nowrap",
  };

  const patchLayout = (patch: Partial<ElementLayout>, key?: string) => {
    ctx.commit(
      "Edit responsive layout",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          layout: { ...layout, ...patch },
        })),
      key
    );
  };

  const isFlex = layout.display === "flex";

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>
          Layout (
          {breakpoint === "desktop"
            ? "Desktop 1280px"
            : breakpoint === "tablet"
            ? "Tablet 768px"
            : "Mobile 390px"}
          )
        </DrawerSectionLabel>
        <DrawerPillButton
          label={breakpoint === "desktop" ? "Switch Mobile" : "Switch Desktop"}
          onPress={() =>
            setBreakpoint(breakpoint === "desktop" ? "mobile" : "desktop")
          }
        />
      </View>

      <Text className="text-[11px] text-[#9AA3B2]">
        Configure Flexbox container flow independently per Mobile / Desktop breakpoint.
      </Text>

      <View className="flex-row gap-2">
        <DrawerPillButton
          label="Block (Standard)"
          active={!isFlex}
          onPress={() => patchLayout({ display: "block" })}
        />
        <DrawerPillButton
          label="Flex Container"
          active={isFlex}
          onPress={() => patchLayout({ display: "flex" })}
        />
      </View>

      {isFlex && (
        <>
          <DrawerSectionLabel>Direction & Wrap</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-2">
            <DrawerPillButton
              label="Row →"
              active={layout.flexDirection === "row"}
              onPress={() => patchLayout({ flexDirection: "row" })}
            />
            <DrawerPillButton
              label="Column ↓"
              active={(layout.flexDirection ?? "column") === "column"}
              onPress={() => patchLayout({ flexDirection: "column" })}
            />
            <DrawerPillButton
              label={layout.flexWrap === "wrap" ? "Wrap: ON" : "No Wrap"}
              active={layout.flexWrap === "wrap"}
              onPress={() =>
                patchLayout({
                  flexWrap: layout.flexWrap === "wrap" ? "nowrap" : "wrap",
                })
              }
            />
          </View>

          <DrawerSectionLabel>Justify Content</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {(
              [
                { id: "flex-start", label: "Start" },
                { id: "center", label: "Center" },
                { id: "flex-end", label: "End" },
                { id: "space-between", label: "Space Between" },
                { id: "space-around", label: "Around" },
              ] as const
            ).map((j) => (
              <DrawerPillButton
                key={j.id}
                label={j.label}
                active={(layout.justifyContent ?? "flex-start") === j.id}
                onPress={() => patchLayout({ justifyContent: j.id })}
              />
            ))}
          </View>

          <DrawerSectionLabel>Align Items</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {(
              [
                { id: "stretch", label: "Stretch" },
                { id: "flex-start", label: "Start" },
                { id: "center", label: "Center" },
                { id: "flex-end", label: "End" },
              ] as const
            ).map((a) => (
              <DrawerPillButton
                key={a.id}
                label={a.label}
                active={(layout.alignItems ?? "stretch") === a.id}
                onPress={() => patchLayout({ alignItems: a.id })}
              />
            ))}
          </View>

          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Gap"
                value={layout.gap ?? 0}
                min={0}
                max={64}
                step={2}
                unit="px"
                onChange={(gap) => patchLayout({ gap }, `lay-gap-${el.id}`)}
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Padding"
                value={layout.padding ?? 0}
                min={0}
                max={48}
                step={2}
                unit="px"
                onChange={(padding) =>
                  patchLayout({ padding }, `lay-pad-${el.id}`)
                }
              />
            </View>
          </View>
        </>
      )}
    </View>
  );
}
