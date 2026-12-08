import React from "react";
import { Text, View } from "react-native";
import {
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { makeEditorId } from "@/components/editor/useEditorStore";
import type { SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function AdjustmentLayerDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;

  const createAdjustmentLayer = () => {
    const resolved = ctx.ensureEditableArtboard();
    if (!resolved) return;
    const { section: targetSec, artboard: targetAb } = resolved;
    const newId = makeEditorId("el");
    const maxZ = targetAb.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const newEl: SiteElement = {
      id: newId,
      kind: "adjustment",
      name: "Adjustment",
      x: 0,
      y: 0,
      w: targetAb.width,
      h: targetAb.height,
      z: maxZ,
      rotation: 0,
      opacity: 1,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("adjustment", {
        brightness: 105,
        contrast: 108,
        saturation: 105,
        hueRotate: 0,
        blur: 0,
        grayscale: 0,
        sepia: 0,
      }),
    };
    ctx.commit("Add adjustment layer", (d) =>
      updateArtboardInDoc(d, targetSec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, newEl],
      }))
    );
    ctx.selectElement(targetSec.id, newId);
  };

  if (!el || el.kind !== "adjustment" || !sec || !ab) {
    return (
      <View className="gap-3">
        <DrawerSectionLabel>Non-Destructive Adjustment Layer</DrawerSectionLabel>
        <Text className="text-[11px] text-[#9AA3B2]">
          Applies live color & tone grading (backdrop-filter) across all layers positioned beneath it in Layers order.
        </Text>
        <DrawerPillButton
          label="+ Add Adjustment Layer"
          active
          onPress={createAdjustmentLayer}
        />
      </View>
    );
  }

  const p = el.props;
  const brightness = typeof p.brightness === "number" ? p.brightness : 100;
  const contrast = typeof p.contrast === "number" ? p.contrast : 100;
  const saturation = typeof p.saturation === "number" ? p.saturation : 100;
  const hueRotate = typeof p.hueRotate === "number" ? p.hueRotate : 0;
  const blur = typeof p.blur === "number" ? p.blur : 0;
  const grayscale = typeof p.grayscale === "number" ? p.grayscale : 0;
  const sepia = typeof p.sepia === "number" ? p.sepia : 0;

  const patchAdj = (patch: Record<string, unknown>, coalesceKey?: string) => {
    ctx.commit(
      "Edit adjustment layer",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          props: sanitizeElementProps("adjustment", { ...cur.props, ...patch }),
        })),
      coalesceKey
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Adjustment Layer Grade</DrawerSectionLabel>
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() =>
            patchAdj({
              brightness: 100,
              contrast: 100,
              saturation: 100,
              hueRotate: 0,
              blur: 0,
              grayscale: 0,
              sepia: 0,
            })
          }
        />
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Brightness"
            value={brightness}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(v) => patchAdj({ brightness: v }, `adj-b-${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Contrast"
            value={contrast}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(v) => patchAdj({ contrast: v }, `adj-c-${el.id}`)}
          />
        </View>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Saturation"
            value={saturation}
            min={0}
            max={200}
            step={5}
            unit="%"
            onChange={(v) => patchAdj({ saturation: v }, `adj-s-${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Hue Rotate"
            value={hueRotate}
            min={-180}
            max={180}
            step={10}
            unit="°"
            onChange={(v) => patchAdj({ hueRotate: v }, `adj-h-${el.id}`)}
          />
        </View>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Blur"
            value={blur}
            min={0}
            max={20}
            step={1}
            unit="px"
            onChange={(v) => patchAdj({ blur: v }, `adj-bl-${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Grayscale"
            value={grayscale}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(v) => patchAdj({ grayscale: v }, `adj-g-${el.id}`)}
          />
        </View>
      </View>

      <DrawerStepper
        label="Sepia Tone"
        value={sepia}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(v) => patchAdj({ sepia: v }, `adj-sp-${el.id}`)}
      />
    </View>
  );
}
