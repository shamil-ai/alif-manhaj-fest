import React, { useRef, useState } from "react";
import { Platform, Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { processAndUploadSiteImage } from "@/components/editor/imageUpload";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { BUILTIN_ASSETS } from "@/lib/siteEditor/builtinAssets";
import type { BlendMode, Fx, MaskShape } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
  TouchSlider,
} from "./DrawerPrimitives";

function updateFx(
  ctx: DrawerProps["ctx"],
  label: string,
  updater: (fx: Fx) => Fx,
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
        fx: updater(cur.fx ?? {}),
      })),
    coalesceKey
  );
}

export function ShapeTypeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "shape") return null;

  const current = String(el.props.shape ?? "rect");
  const shapes = [
    { id: "rect", label: "Square" },
    { id: "rounded", label: "Rounded" },
    { id: "circle", label: "Circle" },
    { id: "triangle", label: "Triangle" },
    { id: "star", label: "Star" },
    { id: "polygon", label: "Polygon" },
    { id: "heart", label: "Heart" },
    { id: "bubble", label: "Bubble" },
  ];

  const setProp = (patch: Record<string, unknown>, label: string, key?: string) => {
    ctx.commit(
      label,
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "shape"
            ? { ...cur, props: { ...cur.props, ...patch } }
            : cur
        ),
      key
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Shape Geometry</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {shapes.map((s) => (
          <DrawerPillButton
            key={s.id}
            label={s.label}
            active={current === s.id}
            onPress={() => setProp({ shape: s.id }, `Shape ${s.label}`)}
          />
        ))}
      </View>
      {current === "star" && (
        <DrawerStepper
          label="Star Points"
          value={Number(el.props.points ?? 5)}
          min={3}
          max={12}
          step={1}
          onChange={(points) => setProp({ points }, "Star points", `sp_${el.id}`)}
        />
      )}
      {current === "polygon" && (
        <DrawerStepper
          label="Polygon Sides"
          value={Number(el.props.sides ?? 6)}
          min={3}
          max={12}
          step={1}
          onChange={(sides) => setProp({ sides }, "Polygon sides", `ps_${el.id}`)}
        />
      )}
    </View>
  );
}

export function ShapeBlurDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const blurRadius = el.fx?.effects?.blurRadius ?? 0;

  return (
    <DrawerStepper
      label="Blur Radius"
      value={blurRadius}
      min={0}
      max={40}
      step={2}
      unit="px"
      onChange={(next) =>
        updateFx(
          ctx,
          "Shape blur",
          (fx) => ({
            ...fx,
            effects: { ...(fx.effects ?? {}), blurRadius: next },
          }),
          `sblur_${el.id}`
        )
      }
    />
  );
}

const TEXTURE_BLENDS: { id: BlendMode; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "multiply", label: "Multiply" },
  { id: "screen", label: "Screen" },
  { id: "overlay", label: "Overlay" },
  { id: "soft-light", label: "Soft Light" },
  { id: "hard-light", label: "Hard Light" },
  { id: "color-burn", label: "Color Burn" },
  { id: "difference", label: "Difference" },
];

export function TextureDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const uploadRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const [target, setTarget] = useState<"element" | "section-bg" | "page-bg">(
    () => (el ? "element" : sec?.kind === "artboard" ? "section-bg" : "page-bg")
  );

  const effectiveTarget =
    target === "element" && !el
      ? sec?.kind === "artboard"
        ? "section-bg"
        : "page-bg"
      : target === "section-bg" && (!sec || sec.kind !== "artboard")
      ? "page-bg"
      : target;

  const tex =
    effectiveTarget === "element" && el
      ? el.fx?.texture
      : effectiveTarget === "section-bg"
      ? ab?.background?.fx?.texture
      : ctx.doc.pageBackground?.fx?.texture;

  const targetId =
    effectiveTarget === "element" && el
      ? el.id
      : effectiveTarget === "section-bg"
      ? sec?.id ?? "secbg"
      : "pagebg";

  const commitTexture = (
    nextTex: Fx["texture"] | undefined,
    label: string,
    coalesceKey?: string
  ) => {
    if (effectiveTarget === "element" && el && sec) {
      updateFx(
        ctx,
        label,
        (fx) => ({ ...fx, texture: nextTex }),
        coalesceKey
      );
    } else if (effectiveTarget === "section-bg" && sec?.kind === "artboard") {
      ctx.commit(
        label,
        (d) =>
          updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
            ...cur,
            background: {
              ...cur.background,
              fx: { ...(cur.background?.fx ?? {}), texture: nextTex },
            },
          })),
        coalesceKey
      );
    } else {
      ctx.commit(
        label,
        (d) => ({
          ...d,
          pageBackground: {
            ...(d.pageBackground ?? {}),
            fx: { ...(d.pageBackground?.fx ?? {}), texture: nextTex },
          },
        }),
        coalesceKey
      );
    }
  };

  const applySource = (source: NonNullable<Fx["texture"]>["source"]) => {
    commitTexture(
      {
        source,
        maintainRatio: tex?.maintainRatio ?? true,
        scale: tex?.scale ?? 100,
        offset: tex?.offset ?? { x: 0, y: 0 },
        opacity: tex?.opacity ?? 100,
        blendMode:
          tex?.blendMode ??
          (effectiveTarget === "element" && el?.kind === "text"
            ? "normal"
            : "overlay"),
      },
      "Apply texture"
    );
  };

  return (
    <View className="gap-3 pb-2">
      <View className="flex-row flex-wrap gap-1.5 pb-1 border-b border-[#262B36]">
        {el && (
          <DrawerPillButton
            label={el.name || "Element"}
            active={effectiveTarget === "element"}
            onPress={() => setTarget("element")}
          />
        )}
        {sec?.kind === "artboard" && (
          <DrawerPillButton
            label="Section BG"
            active={effectiveTarget === "section-bg"}
            onPress={() => setTarget("section-bg")}
          />
        )}
        <DrawerPillButton
          label="Page BG"
          active={effectiveTarget === "page-bg"}
          onPress={() => setTarget("page-bg")}
        />
      </View>

      {Platform.OS === "web" && (
        <input
          ref={uploadRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          style={{ display: "none" }}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setUploading(true);
            try {
              const asset = await processAndUploadSiteImage(file, "Texture");
              applySource({ assetId: asset.id, path: asset.storage_path });
              ctx.onShowToast("Texture applied");
            } catch (err) {
              ctx.onShowToast(
                err instanceof Error ? err.message : "Texture upload failed"
              );
            } finally {
              setUploading(false);
            }
          }}
        />
      )}

      <DrawerSectionLabel>Texture Image</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="Select Asset"
          onPress={() =>
            ctx.onOpenAssetPicker(
              effectiveTarget === "page-bg"
                ? "texture-page-bg"
                : effectiveTarget === "section-bg"
                ? "texture-section-bg"
                : "texture-element"
            )
          }
        />
        <DrawerPillButton
          label={uploading ? "Uploading..." : "Upload Texture"}
          onPress={() => uploadRef.current?.click()}
        />
        {BUILTIN_ASSETS.map((asset) => (
          <DrawerPillButton
            key={asset.id}
            label={asset.label.split("(")[0].trim()}
            active={tex?.source.builtinId === asset.id}
            onPress={() => applySource({ builtinId: asset.id })}
          />
        ))}
        {tex ? (
          <DrawerPillButton
            label="Remove Texture"
            danger
            onPress={() => commitTexture(undefined, "Remove texture")}
          />
        ) : null}
      </View>

      {tex ? (
        <>
          <TouchSlider
            label="Scale"
            value={tex.scale}
            min={10}
            max={400}
            step={5}
            defaultValue={100}
            unit="%"
            onChange={(scale) =>
              commitTexture(
                { ...tex, scale },
                "Scale texture",
                `tex_sc_${targetId}`
              )
            }
          />
          <TouchSlider
            label="Opacity"
            value={tex.opacity ?? 100}
            min={0}
            max={100}
            step={2}
            defaultValue={100}
            unit="%"
            onChange={(opacity) =>
              commitTexture(
                { ...tex, opacity },
                "Texture opacity",
                `tex_op_${targetId}`
              )
            }
          />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <TouchSlider
                label="Offset X"
                value={tex.offset.x}
                min={-200}
                max={200}
                step={2}
                defaultValue={0}
                onChange={(x) =>
                  commitTexture(
                    { ...tex, offset: { ...tex.offset, x } },
                    "Offset texture X",
                    `tex_x_${targetId}`
                  )
                }
              />
            </View>
            <View className="flex-1">
              <TouchSlider
                label="Offset Y"
                value={tex.offset.y}
                min={-200}
                max={200}
                step={2}
                defaultValue={0}
                onChange={(y) =>
                  commitTexture(
                    { ...tex, offset: { ...tex.offset, y } },
                    "Offset texture Y",
                    `tex_y_${targetId}`
                  )
                }
              />
            </View>
          </View>
          <DrawerPillButton
            label={tex.maintainRatio ? "Maintain Ratio: ON" : "Maintain Ratio: OFF"}
            active={tex.maintainRatio}
            onPress={() =>
              commitTexture(
                { ...tex, maintainRatio: !tex.maintainRatio },
                "Toggle texture ratio"
              )
            }
          />
          {!(effectiveTarget === "element" && el?.kind === "text") && (
            <View className="gap-1.5">
              <DrawerSectionLabel>Blend Mode</DrawerSectionLabel>
              <View className="flex-row flex-wrap gap-1.5">
                {TEXTURE_BLENDS.map((bm) => (
                  <DrawerPillButton
                    key={bm.id}
                    label={bm.label}
                    active={(tex.blendMode ?? "normal") === bm.id}
                    onPress={() =>
                      commitTexture(
                        { ...tex, blendMode: bm.id },
                        `Texture blend: ${bm.label}`
                      )
                    }
                  />
                ))}
              </View>
            </View>
          )}
        </>
      ) : (
        <Text className="text-xs text-[#9AA3B2]">
          Pick from Select Asset or upload an image to apply a PixelLab-style texture.
        </Text>
      )}
    </View>
  );
}

export function MaskDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const mask = el.fx?.mask;

  const shapes: { id: MaskShape; label: string }[] = [
    { id: "circle", label: "Circle" },
    { id: "rounded", label: "Rounded" },
    { id: "triangle", label: "Triangle" },
    { id: "star", label: "Star" },
    { id: "heart", label: "Heart" },
    { id: "hexagon", label: "Hexagon" },
    { id: "diamond", label: "Diamond" },
  ];

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Clip Mask</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {shapes.map((s) => (
          <DrawerPillButton
            key={s.id}
            label={s.label}
            active={mask?.kind === "shape" && mask.shape === s.id}
            onPress={() =>
              updateFx(ctx, `Mask ${s.label}`, (fx) => ({
                ...fx,
                mask: { kind: "shape", shape: s.id },
              }))
            }
          />
        ))}
        {mask ? (
          <DrawerPillButton
            label="Clear Mask"
            danger
            onPress={() =>
              updateFx(ctx, "Clear mask", (fx) => ({
                ...fx,
                mask: undefined,
              }))
            }
          />
        ) : null}
      </View>
    </View>
  );
}

export function ImageTintDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const tint = el.fx?.effects?.tint ?? {
    enabled: false,
    color: "#3B82F6",
    mode: "multiply" as const,
    strength: 40,
  };

  const patchTint = (patch: Partial<typeof tint>, key?: string) =>
    updateFx(
      ctx,
      "Image tint",
      (fx) => ({
        ...fx,
        effects: { ...(fx.effects ?? {}), tint: { ...tint, ...patch } },
      }),
      key
    );

  return (
    <View className="gap-3">
      <DrawerPillButton
        label={tint.enabled ? "Tint: ON" : "Tint: OFF"}
        active={tint.enabled}
        onPress={() => patchTint({ enabled: !tint.enabled })}
      />
      <ColorPickerField
        label="Tint Color"
        value={tint.color}
        onChange={(color) => patchTint({ color, enabled: true }, `t_c_${el.id}`)}
      />
      <View className="flex-row gap-2">
        <DrawerPillButton
          label="Multiply"
          active={tint.mode === "multiply"}
          onPress={() => patchTint({ mode: "multiply" })}
        />
        <DrawerPillButton
          label="Color"
          active={tint.mode === "color"}
          onPress={() => patchTint({ mode: "color" })}
        />
      </View>
      <DrawerStepper
        label="Strength"
        value={tint.strength}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(strength) => patchTint({ strength }, `t_s_${el.id}`)}
      />
    </View>
  );
}

export function ImageStrokeDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el) return null;
  const stroke = el.fx?.effects?.stroke ?? {
    enabled: false,
    width: 4,
    color: "#FFFFFF",
    opacity: 100,
  };

  const patchStroke = (patch: Partial<typeof stroke>, key?: string) =>
    updateFx(
      ctx,
      "Image stroke",
      (fx) => ({
        ...fx,
        effects: { ...(fx.effects ?? {}), stroke: { ...stroke, ...patch } },
      }),
      key
    );

  return (
    <View className="gap-3">
      <DrawerPillButton
        label={stroke.enabled ? "Stroke: ON" : "Stroke: OFF"}
        active={stroke.enabled}
        onPress={() => patchStroke({ enabled: !stroke.enabled })}
      />
      <ColorPickerField
        label="Stroke Color"
        value={stroke.color}
        onChange={(color) => patchStroke({ color, enabled: true }, `is_c_${el.id}`)}
      />
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Width"
            value={stroke.width}
            min={0}
            max={100}
            step={1}
            unit="px"
            onChange={(width) => patchStroke({ width, enabled: width > 0 }, `is_w_${el.id}`)}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Opacity"
            value={stroke.opacity}
            min={0}
            max={100}
            step={5}
            unit="%"
            onChange={(opacity) => patchStroke({ opacity }, `is_o_${el.id}`)}
          />
        </View>
      </View>
    </View>
  );
}
