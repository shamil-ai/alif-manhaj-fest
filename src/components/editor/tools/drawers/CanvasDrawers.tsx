import React, { useState } from "react";
import { Text, TextInput, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { getEditorIcon } from "@/components/editor/editorIcons";
import { updateArtboardInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { BUILTIN_ASSETS } from "@/lib/siteEditor/builtinAssets";
import type { ArtboardBackground } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
  TouchSlider,
} from "./DrawerPrimitives";

type BgTargetMode = "page-bg" | "section-bg";

function useCanvasBgTarget(ctx: DrawerProps["ctx"]) {
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const hasSecBg = Boolean(
    ab?.background?.path ||
      ab?.background?.builtinId ||
      (ab?.background?.color && ab.background.color !== "transparent")
  );
  const [mode, setMode] = useState<BgTargetMode>(() =>
    sec?.kind === "artboard" && hasSecBg ? "section-bg" : "page-bg"
  );

  const effectiveMode: BgTargetMode =
    mode === "section-bg" && sec?.kind === "artboard" && ab
      ? "section-bg"
      : "page-bg";

  const bg: ArtboardBackground | undefined =
    effectiveMode === "section-bg" && ab
      ? ab.background
      : ctx.doc.pageBackground;

  const patchBg = (
    label: string,
    updater: (cur: ArtboardBackground | undefined) => ArtboardBackground,
    coalesceKey?: string
  ) => {
    if (effectiveMode === "section-bg") {
      const resolved = ctx.ensureEditableArtboard();
      if (!resolved) return;
      ctx.commit(
        label,
        (d) =>
          updateArtboardInDoc(d, resolved.section.id, ctx.breakpoint, (cur) => ({
            ...cur,
            background: updater(cur.background),
          })),
        coalesceKey
      );
    } else {
      ctx.commit(
        label,
        (d) => ({
          ...d,
          pageBackground: {
            ...updater(d.pageBackground),
            scroll: d.pageBackground?.scroll,
          },
        }),
        coalesceKey
      );
    }
  };

  return {
    mode: effectiveMode,
    setMode,
    canSectionBg: sec?.kind === "artboard" && Boolean(ab),
    bg,
    targetId: effectiveMode === "section-bg" ? sec?.id ?? "secbg" : "pagebg",
    patchBg,
  };
}

function CanvasTargetBar({
  target,
}: {
  target: ReturnType<typeof useCanvasBgTarget>;
}) {
  if (!target.canSectionBg) return null;
  return (
    <View className="flex-row gap-1.5 pb-1.5 border-b border-[#262B36]">
      <DrawerPillButton
        label="Page BG"
        active={target.mode === "page-bg"}
        onPress={() => target.setMode("page-bg")}
      />
      <DrawerPillButton
        label="Section BG"
        active={target.mode === "section-bg"}
        onPress={() => target.setMode("section-bg")}
      />
    </View>
  );
}

export function CanvasColorDrawer({ ctx }: DrawerProps) {
  const target = useCanvasBgTarget(ctx);

  return (
    <View className="gap-3">
      <CanvasTargetBar target={target} />
      <ColorPickerField
        label={
          target.mode === "page-bg"
            ? "Page Background Color"
            : "Section Background Color"
        }
        value={
          target.bg?.color && !target.bg.color.includes("gradient")
            ? target.bg.color
            : "#FFFFFF"
        }
        onChange={(color) =>
          target.patchBg(
            "Change background color",
            (cur) => ({ ...cur, color }),
            `bg_${target.targetId}`
          )
        }
      />
    </View>
  );
}

export function CanvasGradientDrawer({ ctx }: DrawerProps) {
  const target = useCanvasBgTarget(ctx);

  const presets = [
    {
      label: "Alif Botanical",
      value: "linear-gradient(135deg, #062C2B 0%, #0D9488 100%)",
    },
    {
      label: "Sunset",
      value: "linear-gradient(135deg, #FF5500 0%, #E6007E 100%)",
    },
    {
      label: "Ocean",
      value: "linear-gradient(135deg, #0038FF 0%, #00A878 100%)",
    },
    {
      label: "Midnight",
      value: "linear-gradient(180deg, #0F172A 0%, #1E293B 100%)",
    },
    {
      label: "Paper",
      value: "linear-gradient(180deg, #FAF8F5 0%, #E2E8F0 100%)",
    },
  ];

  return (
    <View className="gap-3">
      <CanvasTargetBar target={target} />
      <DrawerSectionLabel>Gradient Presets</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((p) => (
          <DrawerPillButton
            key={p.label}
            label={p.label}
            active={target.bg?.color === p.value}
            onPress={() =>
              target.patchBg("Set gradient background", (cur) => ({
                ...cur,
                color: p.value,
              }))
            }
          />
        ))}
      </View>
      <TextInput
        value={target.bg?.color ?? ""}
        onChangeText={(color) =>
          target.patchBg(
            "Custom gradient",
            (cur) => ({ ...cur, color }),
            `bg_grad_${target.targetId}`
          )
        }
        placeholder="linear-gradient(...)"
        placeholderTextColor="#9AA3B2"
        className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
      />
    </View>
  );
}

export function CanvasImageDrawer({ ctx }: DrawerProps) {
  const target = useCanvasBgTarget(ctx);
  const hasImage = Boolean(target.bg?.path || target.bg?.builtinId);

  return (
    <View className="gap-3">
      <CanvasTargetBar target={target} />
      <DrawerSectionLabel>Background Image</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="Select Asset / Upload"
          onPress={() =>
            ctx.onOpenAssetPicker(
              target.mode === "page-bg" ? "page-bg" : "artboard-bg"
            )
          }
        />
        {BUILTIN_ASSETS.map((b) => (
          <DrawerPillButton
            key={b.id}
            label="Alif Botanical BG"
            active={target.bg?.builtinId === b.id}
            onPress={() =>
              target.patchBg("Set built-in background", (cur) => ({
                ...cur,
                assetId: undefined,
                path: undefined,
                builtinId: b.id,
                fit: cur?.fit ?? "cover",
              }))
            }
          />
        ))}
        {hasImage ? (
          <DrawerPillButton
            label="Remove Image"
            danger
            onPress={() =>
              target.patchBg("Remove background image", (cur) => ({
                ...cur,
                assetId: undefined,
                path: undefined,
                builtinId: undefined,
              }))
            }
          />
        ) : null}
      </View>
    </View>
  );
}

export function CanvasFitFocusDrawer({ ctx }: DrawerProps) {
  const target = useCanvasBgTarget(ctx);
  const posX = target.bg?.position?.x ?? 50;
  const posY = target.bg?.position?.y ?? 50;
  const bgLocked = target.bg?.locked !== false;
  const LockIcon = getEditorIcon("action.lock");
  const UnlockIcon = getEditorIcon("action.unlock");

  return (
    <View className="gap-3">
      <CanvasTargetBar target={target} />
      <View className="flex-row items-center justify-between gap-2 rounded-xl border border-[#262626] bg-[#121212] p-2.5">
        <View className="flex-1">
          <Text className="text-[11px] font-extrabold text-[#FFFFFF]">
            Background Position Lock
          </Text>
          <Text className="text-[10px] text-[#A1A1AA]">
            {bgLocked
              ? "Locked against accidental touch/scroll drag"
              : "Unlocked: adjust Focus X/Y sliders below"}
          </Text>
        </View>
        <DrawerPillButton
          label={bgLocked ? "Locked" : "Unlocked"}
          icon={bgLocked ? LockIcon : UnlockIcon}
          active={!bgLocked}
          onPress={() =>
            target.patchBg("Toggle background lock", (cur) => ({
              ...cur,
              locked: !bgLocked,
            }))
          }
        />
      </View>
      <DrawerSectionLabel>Background Fit</DrawerSectionLabel>
      <View className="flex-row gap-2">
        {(["cover", "contain"] as const).map((fit) => (
          <DrawerPillButton
            key={fit}
            label={fit === "cover" ? "Cover" : "Contain"}
            active={(target.bg?.fit ?? "cover") === fit}
            onPress={() =>
              target.patchBg("Change background fit", (cur) => ({
                ...cur,
                fit,
              }))
            }
          />
        ))}
      </View>
      {bgLocked ? (
        <Text className="text-[11px] text-[#9AA3B2]">
          Unlock Background Position above to adjust Focus X / Focus Y.
        </Text>
      ) : (
        <>
          <TouchSlider
            label="Focus X"
            value={posX}
            min={0}
            max={100}
            step={1}
            defaultValue={50}
            unit="%"
            onChange={(x) =>
              target.patchBg(
                "Background focus X",
                (cur) => ({ ...cur, locked: false, position: { x, y: posY } }),
                `bg_fx_${target.targetId}`
              )
            }
          />
          <TouchSlider
            label="Focus Y"
            value={posY}
            min={0}
            max={100}
            step={1}
            defaultValue={50}
            unit="%"
            onChange={(y) =>
              target.patchBg(
                "Background focus Y",
                (cur) => ({ ...cur, locked: false, position: { x: posX, y } }),
                `bg_fy_${target.targetId}`
              )
            }
          />
        </>
      )}
      <TouchSlider
        label="Opacity"
        value={Math.round((target.bg?.opacity ?? 1) * 100)}
        min={0}
        max={100}
        step={2}
        defaultValue={100}
        unit="%"
        onChange={(pct) =>
          target.patchBg(
            "Background opacity",
            (cur) => ({ ...cur, opacity: pct / 100 }),
            `bg_op_${target.targetId}`
          )
        }
      />
    </View>
  );
}

export function CanvasOverlayDrawer({ ctx }: DrawerProps) {
  const target = useCanvasBgTarget(ctx);
  const pct = Math.round((target.bg?.overlay?.opacity ?? 0) * 100);
  const ovColor = target.bg?.overlay?.color ?? "#000000";

  return (
    <View className="gap-3">
      <CanvasTargetBar target={target} />
      <ColorPickerField
        label="Overlay Color"
        value={ovColor}
        onChange={(color) =>
          target.patchBg(
            "Change overlay color",
            (cur) => ({
              ...cur,
              overlay: {
                color,
                opacity: cur?.overlay?.opacity ?? 0.35,
              },
            }),
            `bg_ov_c_${target.targetId}`
          )
        }
      />
      <DrawerStepper
        label="Overlay Opacity"
        value={pct}
        min={0}
        max={90}
        step={5}
        unit="%"
        onChange={(nextPct) =>
          target.patchBg(
            "Change background overlay",
            (cur) => ({
              ...cur,
              overlay: {
                color: ovColor,
                opacity: nextPct / 100,
              },
            }),
            `bg_ov_${target.targetId}`
          )
        }
      />
    </View>
  );
}

export function CanvasSizeDrawer({ ctx }: DrawerProps) {
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  if (!sec || sec.kind !== "artboard" || !ab) {
    return (
      <View className="gap-2">
        <Text className="text-xs text-[#A1A1AA]">
          Built-in sections size automatically. Convert this section to an editable artboard to customize its height.
        </Text>
        <DrawerPillButton
          label="Convert Section to Editable Artboard"
          active
          onPress={() => {
            ctx.ensureEditableArtboard();
          }}
        />
      </View>
    );
  }

  const presets = [360, 480, 640, 844, 1080];

  return (
    <View className="gap-3">
      <DrawerStepper
        label={`Section Height (${ctx.breakpoint})`}
        value={ab.height}
        min={120}
        max={4000}
        step={20}
        unit="px"
        onChange={(height) =>
          ctx.commit(
            "Resize page",
            (d) =>
              updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
                ...cur,
                height,
              })),
            `c_size_${sec.id}`
          )
        }
      />
      <View className="flex-row flex-wrap gap-2">
        {presets.map((h) => (
          <DrawerPillButton
            key={h}
            label={`${h}px`}
            active={ab.height === h}
            onPress={() =>
              ctx.commit("Resize page", (d) =>
                updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
                  ...cur,
                  height: h,
                }))
              )
            }
          />
        ))}
      </View>
    </View>
  );
}
