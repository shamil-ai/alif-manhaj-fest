import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
} from "@/components/editor/icons";
import { getEditorIcon } from "@/components/editor/editorIcons";
import {
  getActiveTargetIds,
  isWholeGroupActive,
  moveTargetElementsInDoc,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { computeGroupBounds } from "@/lib/siteEditor/chromeGroups";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function PositionDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  const [step, setStep] = useState<1 | 10>(1);

  if (!el || !sec || !ab) return null;

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to change position.
      </Text>
    );
  }

  const wholeGroup = isWholeGroupActive(ab, el, enteredGroupId);
  const groupBounds = wholeGroup && el.groupId ? computeGroupBounds(ab.elements, el.groupId) : null;
  const curX = groupBounds ? groupBounds.x : el.x;
  const curY = groupBounds ? groupBounds.y : el.y;
  const targetIds = new Set(getActiveTargetIds(ab, el, enteredGroupId));

  const nudge = (dx: number, dy: number) => {
    ctx.commit(
      wholeGroup ? "Move group" : "Move element",
      (d) => moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, targetIds, dx, dy),
      `nudge_${wholeGroup ? el.groupId : el.id}`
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
          className="min-h-[44px] min-w-[76px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#262B36] bg-[#0F1115]"
        >
          <ArrowUp size={14} color="#E6E9EF" />
          <Text className="text-xs font-black text-[#E6E9EF]">Up</Text>
        </Pressable>
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => nudge(-step, 0)}
            accessibilityLabel="Nudge left"
            className="min-h-[44px] min-w-[76px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#262B36] bg-[#0F1115]"
          >
            <ArrowLeft size={14} color="#E6E9EF" />
            <Text className="text-xs font-black text-[#E6E9EF]">Left</Text>
          </Pressable>
          <Pressable
            onPress={() => nudge(step, 0)}
            accessibilityLabel="Nudge right"
            className="min-h-[44px] min-w-[76px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#262B36] bg-[#0F1115]"
          >
            <Text className="text-xs font-black text-[#E6E9EF]">Right</Text>
            <ArrowRight size={14} color="#E6E9EF" />
          </Pressable>
        </View>
        <Pressable
          onPress={() => nudge(0, step)}
          accessibilityLabel="Nudge down"
          className="min-h-[44px] min-w-[76px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#262B36] bg-[#0F1115]"
        >
          <ArrowDown size={14} color="#E6E9EF" />
          <Text className="text-xs font-black text-[#E6E9EF]">Down</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="X"
            value={Math.round(curX)}
            min={-1000}
            max={2000}
            unit="px"
            onChange={(x) => {
              const dx = Math.round(x - curX);
              if (dx === 0) return;
              ctx.commit(
                "Set X",
                (d) => moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, targetIds, dx, 0),
                `pos_x_${wholeGroup ? el.groupId : el.id}`
              );
            }}
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Y"
            value={Math.round(curY)}
            min={0}
            max={4000}
            unit="px"
            onChange={(y) => {
              const dy = Math.round(y - curY);
              if (dy === 0) return;
              ctx.commit(
                "Set Y",
                (d) => moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, targetIds, 0, dy),
                `pos_y_${wholeGroup ? el.groupId : el.id}`
              );
            }}
          />
        </View>
      </View>

      {!wholeGroup && (
        <View className="flex-row gap-2">
          <View className="flex-1">
            <DrawerStepper
              label="W"
              value={Math.round(el.w)}
              min={16}
              max={2400}
              unit="px"
              onChange={(w) => {
                const nextW = Math.max(16, Math.round(w));
                ctx.commit(
                  "Resize width",
                  (d) =>
                    updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                      ...cur,
                      w: nextW,
                      h: ctx.keepRatio
                        ? Math.max(16, Math.round((cur.h * nextW) / Math.max(1, cur.w)))
                        : cur.h,
                    })),
                  `pos_w_${el.id}`
                );
              }}
            />
          </View>
          <View className="flex-1">
            <DrawerStepper
              label="H"
              value={Math.round(el.h)}
              min={16}
              max={2400}
              unit="px"
              onChange={(h) => {
                const nextH = Math.max(16, Math.round(h));
                ctx.commit(
                  "Resize height",
                  (d) =>
                    updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
                      ...cur,
                      h: nextH,
                      w: ctx.keepRatio
                        ? Math.max(16, Math.round((cur.w * nextH) / Math.max(1, cur.h)))
                        : cur.w,
                    })),
                  `pos_h_${el.id}`
                );
              }}
            />
          </View>
        </View>
      )}
    </View>
  );
}

export function RelativePositionDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  if (!el || !sec || !ab) return null;

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to align.
      </Text>
    );
  }

  const pageW = ab.width || (ctx.breakpoint === "desktop" ? 1280 : ctx.breakpoint === "tablet" ? 768 : 390);
  const pageH = ab.height;
  const wholeGroup = isWholeGroupActive(ab, el, enteredGroupId);
  const groupBounds = wholeGroup && el.groupId ? computeGroupBounds(ab.elements, el.groupId) : null;

  const align = (mode: "left" | "center" | "right" | "top" | "middle" | "bottom") => {
    if (groupBounds) {
      let dx = 0;
      let dy = 0;
      if (mode === "left") dx = -groupBounds.x;
      else if (mode === "center") dx = Math.round((pageW - groupBounds.w) / 2) - groupBounds.x;
      else if (mode === "right") dx = Math.round(pageW - groupBounds.w) - groupBounds.x;
      else if (mode === "top") dy = -groupBounds.y;
      else if (mode === "middle") dy = Math.round((pageH - groupBounds.h) / 2) - groupBounds.y;
      else dy = Math.round(pageH - groupBounds.h) - groupBounds.y;
      const ids = new Set(groupBounds.members.map((m) => m.id));
      ctx.commit(`Align group ${mode}`, (d) =>
        moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, ids, dx, dy)
      );
      return;
    }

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
        <DrawerPillButton label="Left" icon={getEditorIcon("align.left")} onPress={() => align("left")} />
        <DrawerPillButton label="Center" icon={getEditorIcon("align.centerH")} onPress={() => align("center")} />
        <DrawerPillButton label="Right" icon={getEditorIcon("align.right")} onPress={() => align("right")} />
        <DrawerPillButton label="Top" icon={getEditorIcon("align.top")} onPress={() => align("top")} />
        <DrawerPillButton label="Middle" icon={getEditorIcon("align.middleV")} onPress={() => align("middle")} />
        <DrawerPillButton label="Bottom" icon={getEditorIcon("align.bottom")} onPress={() => align("bottom")} />
      </View>
    </View>
  );
}

export function OpacityDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  if (!el || !sec || !ab) return null;

  const targetIds = new Set(getActiveTargetIds(ab, el, enteredGroupId));
  const pct = Math.round((el.opacity ?? 1) * 100);

  const setOpacityPct = (nextPct: number, coalesce?: string) => {
    ctx.commit(
      "Change opacity",
      (d) =>
        updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
          ...curAb,
          elements: curAb.elements.map((cur) =>
            targetIds.has(cur.id) ? { ...cur, opacity: nextPct / 100 } : cur
          ),
        })),
      coalesce
    );
  };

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
          setOpacityPct(nextPct, `opacity_${el.groupId ?? el.id}`)
        }
      />
      <View className="flex-row flex-wrap gap-2">
        {[25, 50, 75, 100].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}%`}
            active={pct === v}
            onPress={() => setOpacityPct(v)}
          />
        ))}
      </View>
    </View>
  );
}

export function RotateDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  if (!el || !sec || !ab) return null;

  if (el.locked) {
    return (
      <Text className="text-xs text-[#F59E0B] font-bold">
        Element is locked. Unlock it to rotate.
      </Text>
    );
  }

  const targetIds = new Set(getActiveTargetIds(ab, el, enteredGroupId));
  const deg = Math.round(el.rotation ?? 0);

  const setRotation = (rotation: number, coalesce?: string) => {
    ctx.commit(
      "Rotate",
      (d) =>
        updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
          ...curAb,
          elements: curAb.elements.map((cur) =>
            targetIds.has(cur.id) ? { ...cur, rotation } : cur
          ),
        })),
      coalesce
    );
  };

  return (
    <View className="gap-3">
      <DrawerStepper
        label="Rotation"
        value={deg}
        min={-180}
        max={180}
        step={5}
        unit="°"
        onChange={(rotation) => setRotation(rotation, `rotate_${el.id}`)}
      />
      <View className="flex-row flex-wrap gap-2">
        {[-90, -45, 0, 45, 90].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}°`}
            active={deg === v}
            onPress={() => setRotation(v)}
          />
        ))}
      </View>
    </View>
  );
}

export function LinkDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const currentHref = el
    ? (el.props.link as { href?: string } | undefined)?.href ??
      (typeof el.props.href === "string" ? el.props.href : "")
    : "";

  const [draft, setDraft] = useState(currentHref);
  const [error, setError] = useState<string | null>(null);

  if (!el || !sec) return null;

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
