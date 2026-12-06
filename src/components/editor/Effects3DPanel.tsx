import React, { useState } from "react";
import { View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import type { Effects } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./tools/drawers/DrawerPrimitives";

export function Effects3DPanel({
  ctx,
  focusSection = "rotate",
}: DrawerProps & { focusSection?: "rotate" | "extrude" | "shadow" }) {
  const [section, setSection] = useState<"rotate" | "extrude" | "shadow">(
    focusSection
  );
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const r3 = el.fx?.effects?.rotate3d ?? {
    x: 0,
    y: 0,
    z: 0,
    perspective: 800,
  };
  const ex = el.fx?.effects?.extrude ?? {
    enabled: false,
    depth: 10,
    darken: 45,
    angle: 45,
    color: "#1E293B",
    mode: "oblique" as const,
    rx: 0,
    ry: 0,
    rz: 0,
  };
  const fs = el.fx?.effects?.floorShadow ?? {
    enabled: false,
    blur: 14,
    opacity: 45,
    expand: 10,
    offsetY: 14,
    color: "#000000",
  };

  const updateEffects = (
    label: string,
    patch: Partial<Effects>,
    coalesceKey?: string
  ) => {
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
  };

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label="3D Rotate"
          active={section === "rotate"}
          onPress={() => setSection("rotate")}
        />
        <DrawerPillButton
          label="Extrude"
          active={section === "extrude"}
          onPress={() => setSection("extrude")}
        />
        <DrawerPillButton
          label="Floor Shd"
          active={section === "shadow"}
          onPress={() => setSection("shadow")}
        />
      </View>

      {section === "rotate" && (
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <DrawerSectionLabel>3D Perspective Transform</DrawerSectionLabel>
            <DrawerPillButton
              label="Reset 3D"
              danger
              onPress={() =>
                updateEffects("Reset 3D rotate", { rotate3d: undefined })
              }
            />
          </View>
          <DrawerStepper
            label="Perspective"
            value={r3.perspective ?? 800}
            min={300}
            max={1500}
            step={50}
            unit="px"
            onChange={(perspective) =>
              updateEffects(
                "3D Perspective",
                { rotate3d: { ...r3, perspective } },
                `r3p_${el.id}`
              )
            }
          />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Rotate X"
                value={r3.x ?? 0}
                min={-60}
                max={60}
                step={2}
                unit="°"
                onChange={(x) =>
                  updateEffects(
                    "3D Rotate X",
                    { rotate3d: { ...r3, x } },
                    `r3x_${el.id}`
                  )
                }
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Rotate Y"
                value={r3.y ?? 0}
                min={-60}
                max={60}
                step={2}
                unit="°"
                onChange={(y) =>
                  updateEffects(
                    "3D Rotate Y",
                    { rotate3d: { ...r3, y } },
                    `r3y_${el.id}`
                  )
                }
              />
            </View>
          </View>
          <DrawerStepper
            label="Rotate Z (Roll)"
            value={r3.z ?? 0}
            min={-180}
            max={180}
            step={5}
            unit="°"
            onChange={(z) =>
              updateEffects(
                "3D Rotate Z",
                { rotate3d: { ...r3, z } },
                `r3z_${el.id}`
              )
            }
          />
        </View>
      )}

      {section === "extrude" && (
        <View className="gap-3">
          <View className="flex-row gap-2">
            <DrawerPillButton
              label={ex.enabled ? "3D Depth: ON" : "3D Depth: OFF"}
              active={ex.enabled}
              onPress={() =>
                updateEffects("Toggle 3D extrusion", {
                  extrude: { ...ex, enabled: !ex.enabled },
                })
              }
            />
            <DrawerPillButton
              label="Reset"
              danger
              onPress={() => updateEffects("Reset extrude", { extrude: undefined })}
            />
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Depth"
                value={ex.depth ?? 10}
                min={0}
                max={30}
                step={1}
                unit="px"
                onChange={(depth) =>
                  updateEffects(
                    "3D Depth",
                    { extrude: { ...ex, enabled: true, depth } },
                    `exd_${el.id}`
                  )
                }
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Angle"
                value={ex.angle ?? 45}
                min={0}
                max={360}
                step={15}
                unit="°"
                onChange={(angle) =>
                  updateEffects(
                    "Extrude angle",
                    { extrude: { ...ex, enabled: true, angle } },
                    `exa_${el.id}`
                  )
                }
              />
            </View>
          </View>
          <DrawerStepper
            label="Darken Intensity"
            value={ex.darken ?? 45}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(darken) =>
              updateEffects(
                "Extrude darken",
                { extrude: { ...ex, enabled: true, darken } },
                `exk_${el.id}`
              )
            }
          />
          <ColorPickerField
            label="Extrusion Shade Color"
            value={ex.color ?? "#1E293B"}
            onChange={(color) =>
              updateEffects(
                "Extrude color",
                { extrude: { ...ex, enabled: true, color } },
                `exc_${el.id}`
              )
            }
          />
        </View>
      )}

      {section === "shadow" && (
        <View className="gap-3">
          <View className="flex-row gap-2">
            <DrawerPillButton
              label={fs.enabled ? "Floor Shadow: ON" : "Floor Shadow: OFF"}
              active={fs.enabled}
              onPress={() =>
                updateEffects("Toggle floor shadow", {
                  floorShadow: { ...fs, enabled: !fs.enabled },
                })
              }
            />
            <DrawerPillButton
              label="Reset"
              danger
              onPress={() =>
                updateEffects("Reset floor shadow", { floorShadow: undefined })
              }
            />
          </View>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Offset Y"
                value={fs.offsetY ?? 14}
                min={0}
                max={60}
                step={2}
                unit="px"
                onChange={(offsetY) =>
                  updateEffects(
                    "Floor shadow offset",
                    { floorShadow: { ...fs, enabled: true, offsetY } },
                    `fso_${el.id}`
                  )
                }
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Soft Blur"
                value={fs.blur ?? 14}
                min={2}
                max={40}
                step={2}
                unit="px"
                onChange={(blur) =>
                  updateEffects(
                    "Floor shadow blur",
                    { floorShadow: { ...fs, enabled: true, blur } },
                    `fsb_${el.id}`
                  )
                }
              />
            </View>
          </View>
          <DrawerStepper
            label="Shadow Opacity"
            value={fs.opacity ?? 45}
            min={5}
            max={100}
            step={5}
            unit="%"
            onChange={(opacity) =>
              updateEffects(
                "Floor shadow opacity",
                { floorShadow: { ...fs, enabled: true, opacity } },
                `fsop_${el.id}`
              )
            }
          />
          <ColorPickerField
            label="Shadow Color"
            value={fs.color ?? "#000000"}
            onChange={(color) =>
              updateEffects(
                "Floor shadow color",
                { floorShadow: { ...fs, enabled: true, color } },
                `fsc_${el.id}`
              )
            }
          />
        </View>
      )}
    </View>
  );
}
