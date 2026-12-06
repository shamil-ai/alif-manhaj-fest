import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function PositionDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const [step, setStep] = useState<1 | 10>(1);

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to change position.
      </Text>
    );
  }

  const nudge = (dx: number, dy: number) => {
    ctx.commit(
      "Move element",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          x: Math.round(cur.x + dx),
          y: Math.round(cur.y + dy),
        })),
      `nudge_${el.id}`
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>Nudge Step</DrawerSectionLabel>
        <View className="flex-row gap-1.5">
          <DrawerPillButton
            label="1px"
            active={step === 1}
            onPress={() => setStep(1)}
          />
          <DrawerPillButton
            label="10px"
            active={step === 10}
            onPress={() => setStep(10)}
          />
        </View>
      </View>

      <View className="items-center gap-1.5">
        <Pressable
          onPress={() => nudge(0, -step)}
          accessibilityLabel="Nudge up"
          className="min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border border-[#262B36] bg-[#0F1115]"
        >
          <Text className="text-xs font-black text-[#E6E9EF]">Up</Text>
        </Pressable>
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => nudge(-step, 0)}
            accessibilityLabel="Nudge left"
            className="min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border border-[#262B36] bg-[#0F1115]"
          >
            <Text className="text-xs font-black text-[#E6E9EF]">Left</Text>
          </Pressable>
          <Pressable
            onPress={() => nudge(step, 0)}
            accessibilityLabel="Nudge right"
            className="min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border border-[#262B36] bg-[#0F1115]"
          >
            <Text className="text-xs font-black text-[#E6E9EF]">Right</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => nudge(0, step)}
          accessibilityLabel="Nudge down"
          className="min-h-[44px] min-w-[64px] items-center justify-center rounded-xl border border-[#262B36] bg-[#0F1115]"
        >
          <Text className="text-xs font-black text-[#E6E9EF]">Down</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="X"
            value={Math.round(el.x)}
            min={-1000}
            max={2000}
            unit="px"
            onChange={(x) =>
              ctx.commit(
                "Set X",
                (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                    ...cur,
                    x,
                  })),
                `pos_x_${el.id}`
              )
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Y"
            value={Math.round(el.y)}
            min={-1000}
            max={4000}
            unit="px"
            onChange={(y) =>
              ctx.commit(
                "Set Y",
                (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                    ...cur,
                    y,
                  })),
                `pos_y_${el.id}`
              )
            }
          />
        </View>
      </View>
    </View>
  );
}

export function RelativePositionDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  if (!el || !sec || !ab) return null;

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to align.
      </Text>
    );
  }

  const pageW = ctx.breakpoint === "mobile" ? 390 : 1280;
  const pageH = ab.height;

  const align = (mode: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    ctx.commit(`Align ${mode}`, (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
        if (mode === "left") return { ...cur, x: 0 };
        if (mode === "center") return { ...cur, x: Math.round((pageW - cur.w) / 2) };
        if (mode === "right") return { ...cur, x: Math.round(pageW - cur.w) };
        if (mode === "top") return { ...cur, y: 0 };
        if (mode === "middle") return { ...cur, y: Math.round((pageH - cur.h) / 2) };
        return { ...cur, y: Math.round(pageH - cur.h) };
      })
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Align to Page</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton label="Left" onPress={() => align("left")} />
        <DrawerPillButton label="Center" onPress={() => align("center")} />
        <DrawerPillButton label="Right" onPress={() => align("right")} />
        <DrawerPillButton label="Top" onPress={() => align("top")} />
        <DrawerPillButton label="Middle" onPress={() => align("middle")} />
        <DrawerPillButton label="Bottom" onPress={() => align("bottom")} />
      </View>
    </View>
  );
}

export function OpacityDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const pct = Math.round((el.opacity ?? 1) * 100);

  return (
    <View className="gap-3">
      <DrawerStepper
        label="Opacity"
        value={pct}
        min={0}
        max={100}
        step={5}
        unit="%"
        onChange={(nextPct) =>
          ctx.commit(
            "Change opacity",
            (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                ...cur,
                opacity: nextPct / 100,
              })),
            `opacity_${el.id}`
          )
        }
      />
      <View className="flex-row flex-wrap gap-2">
        {[25, 50, 75, 100].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}%`}
            active={pct === v}
            onPress={() =>
              ctx.commit("Change opacity", (d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                  ...cur,
                  opacity: v / 100,
                }))
              )
            }
          />
        ))}
      </View>
    </View>
  );
}

export function RotateDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to rotate.
      </Text>
    );
  }

  const deg = Math.round(el.rotation ?? 0);

  return (
    <View className="gap-3">
      <DrawerStepper
        label="Rotation"
        value={deg}
        min={-180}
        max={180}
        step={5}
        unit="deg"
        onChange={(rotation) =>
          ctx.commit(
            "Rotate element",
            (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                ...cur,
                rotation,
              })),
            `rotate_${el.id}`
          )
        }
      />
      <View className="flex-row flex-wrap gap-2">
        {[-90, -45, 0, 45, 90].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}°`}
            active={deg === v}
            onPress={() =>
              ctx.commit("Rotate element", (d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                  ...cur,
                  rotation: v,
                }))
              )
            }
          />
        ))}
      </View>
    </View>
  );
}

export function LinkDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec) return null;

  const currentHref =
    (el.props.link as { href?: string } | undefined)?.href ??
    (typeof el.props.href === "string" ? el.props.href : "");

  const [draft, setDraft] = useState(currentHref);
  const [error, setError] = useState<string | null>(null);

  const applyHref = (val: string) => {
    const trimmed = val.trim();
    if (
      trimmed &&
      !trimmed.startsWith("/") &&
      !trimmed.startsWith("https://") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("#")
    ) {
      setError("Use /, #, http://, or https://");
      return;
    }
    setError(null);
    ctx.commit("Set link", (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        props: {
          ...cur.props,
          link: trimmed ? { href: trimmed } : undefined,
          href: trimmed || undefined,
        },
      }))
    );
  };

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Link URL or Route</DrawerSectionLabel>
      <TextInput
        value={draft}
        onChangeText={(t) => {
          setDraft(t);
          applyHref(t);
        }}
        placeholder="/events or https://..."
        placeholderTextColor="#9AA3B2"
        autoCapitalize="none"
        className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
      />
      {error ? (
        <Text className="text-[11px] font-bold text-[#EF4444]">{error}</Text>
      ) : null}
    </View>
  );
}
