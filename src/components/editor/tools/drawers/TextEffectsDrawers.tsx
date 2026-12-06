import React from "react";
import { View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { Effects3DPanel } from "@/components/editor/Effects3DPanel";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import type { Effects } from "@/lib/siteEditor/types";
import { DrawerPillButton, DrawerStepper } from "./DrawerPrimitives";

function updateEff(
  ctx: DrawerProps["ctx"],
  label: string,
  patch: Partial<Effects>,
  coalesceKey?: string
) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return;
  ctx.commit(
    label,
    (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        fx: {
          ...(cur.fx ?? {}),
          effects: { ...(cur.fx?.effects ?? {}), ...patch },
        },
      })),
    coalesceKey
  );
}

export function TextShadowProDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const sh = el.fx?.effects?.shadow ?? {
    enabled: false,
    x: 2,
    y: 4,
    blur: 8,
    color: "#000000",
    opacity: 50,
  };
  const patch = (p: Partial<typeof sh>, key?: string) =>
    updateEff(ctx, "Shadow", { shadow: { ...sh, ...p } }, key);

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={sh.enabled ? "Shadow: ON" : "Shadow: OFF"}
          active={sh.enabled}
          onPress={() => patch({ enabled: !sh.enabled })}
        />
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => updateEff(ctx, "Reset shadow", { shadow: undefined })}
        />
      </View>
      <ColorPickerField
        label="Shadow Color"
        value={sh.color}
        onChange={(color) => patch({ color, enabled: true }, `shc_${el.id}`)}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper label="Offset X" value={sh.x} min={-50} max={50} step={1} unit="px" onChange={(x) => patch({ x }, `shx_${el.id}`)} />
        </View>
        <View className="flex-1">
          <DrawerStepper label="Offset Y" value={sh.y} min={-50} max={50} step={1} unit="px" onChange={(y) => patch({ y }, `shy_${el.id}`)} />
        </View>
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper label="Blur" value={sh.blur} min={0} max={40} step={1} unit="px" onChange={(blur) => patch({ blur }, `shb_${el.id}`)} />
        </View>
        <View className="flex-1">
          <DrawerStepper label="Opacity" value={sh.opacity} min={0} max={100} step={5} unit="%" onChange={(opacity) => patch({ opacity }, `sho_${el.id}`)} />
        </View>
      </View>
    </View>
  );
}

export function InnerShadowDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const is = el.fx?.effects?.innerShadow ?? {
    enabled: false,
    x: 0,
    y: 2,
    blur: 6,
    color: "#000000",
  };
  const patch = (p: Partial<typeof is>, key?: string) =>
    updateEff(ctx, "Inner shadow", { innerShadow: { ...is, ...p } }, key);

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={is.enabled ? "Inner Shadow: ON" : "Inner Shadow: OFF"}
          active={is.enabled}
          onPress={() => patch({ enabled: !is.enabled })}
        />
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => updateEff(ctx, "Reset inner shadow", { innerShadow: undefined })}
        />
      </View>
      <ColorPickerField
        label="Color"
        value={is.color}
        onChange={(color) => patch({ color, enabled: true }, `isc_${el.id}`)}
      />
      <DrawerStepper label="Blur" value={is.blur} min={0} max={40} step={1} unit="px" onChange={(blur) => patch({ blur }, `isb_${el.id}`)} />
    </View>
  );
}

export function EmbossDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const em = el.fx?.effects?.emboss ?? {
    enabled: false,
    angle: 45,
    intensity: 50,
    ambient: 40,
    specular: 60,
    bevel: 4,
  };
  const patch = (p: Partial<typeof em>, key?: string) =>
    updateEff(ctx, "Emboss", { emboss: { ...em, ...p } }, key);

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={em.enabled ? "Emboss: ON" : "Emboss: OFF"}
          active={em.enabled}
          onPress={() => patch({ enabled: !em.enabled })}
        />
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => updateEff(ctx, "Reset emboss", { emboss: undefined })}
        />
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper label="Angle" value={em.angle} min={0} max={360} step={15} unit="°" onChange={(angle) => patch({ angle }, `ema_${el.id}`)} />
        </View>
        <View className="flex-1">
          <DrawerStepper label="Intensity" value={em.intensity} min={0} max={100} step={5} unit="%" onChange={(intensity) => patch({ intensity }, `emi_${el.id}`)} />
        </View>
      </View>
      <DrawerStepper label="Bevel" value={em.bevel} min={1} max={20} step={1} unit="px" onChange={(bevel) => patch({ bevel }, `emb_${el.id}`)} />
    </View>
  );
}

export function Rotate3dDrawer({ ctx }: DrawerProps) {
  return <Effects3DPanel ctx={ctx} focusSection="rotate" />;
}

export function Extrude3dDrawer({ ctx }: DrawerProps) {
  return <Effects3DPanel ctx={ctx} focusSection="extrude" />;
}

export function ReflectionDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const rf = el.fx?.effects?.reflection ?? {
    enabled: false,
    offset: 4,
    opacity: 40,
    fade: 60,
  };
  const patch = (p: Partial<typeof rf>, key?: string) =>
    updateEff(ctx, "Reflection", { reflection: { ...rf, ...p } }, key);

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={rf.enabled ? "Reflection: ON" : "Reflection: OFF"}
          active={rf.enabled}
          onPress={() => patch({ enabled: !rf.enabled })}
        />
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => updateEff(ctx, "Reset reflection", { reflection: undefined })}
        />
      </View>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper label="Offset" value={rf.offset} min={0} max={60} step={2} unit="px" onChange={(offset) => patch({ offset }, `rfo_${el.id}`)} />
        </View>
        <View className="flex-1">
          <DrawerStepper label="Opacity" value={rf.opacity} min={0} max={100} step={5} unit="%" onChange={(opacity) => patch({ opacity }, `rfp_${el.id}`)} />
        </View>
      </View>
    </View>
  );
}

export function GlowDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const gl = el.fx?.effects?.glow ?? {
    enabled: false,
    color: "#3B82F6",
    blur: 16,
    opacity: 80,
  };
  const patch = (p: Partial<typeof gl>, key?: string) =>
    updateEff(ctx, "Glow", { glow: { ...gl, ...p } }, key);

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={gl.enabled ? "Glow: ON" : "Glow: OFF"}
          active={gl.enabled}
          onPress={() => patch({ enabled: !gl.enabled })}
        />
        <DrawerPillButton
          label="Reset"
          danger
          onPress={() => updateEff(ctx, "Reset glow", { glow: undefined })}
        />
      </View>
      <ColorPickerField
        label="Glow Color"
        value={gl.color}
        onChange={(color) => patch({ color, enabled: true }, `glc_${el.id}`)}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper label="Blur" value={gl.blur} min={0} max={40} step={2} unit="px" onChange={(blur) => patch({ blur }, `glb_${el.id}`)} />
        </View>
        <View className="flex-1">
          <DrawerStepper label="Opacity" value={gl.opacity} min={0} max={100} step={5} unit="%" onChange={(opacity) => patch({ opacity }, `glo_${el.id}`)} />
        </View>
      </View>
    </View>
  );
}
