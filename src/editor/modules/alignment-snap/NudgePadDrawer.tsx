import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  getActiveArtboard,
  getActiveTargetIds,
  isWholeGroupActive,
  moveTargetElementsInDoc,
} from "@/components/editor/editorHelpers";
import { computeGroupBounds } from "@/lib/siteEditor/chromeGroups";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { getEditorIconMeta } from "@/components/editor/editorIcons";
import {
  DrawerPillButton,
  DrawerSectionLabel,
} from "@/components/editor/tools/drawers/DrawerPrimitives";

const STEP_OPTIONS = [1, 5, 10] as const;

/** Precision D-Pad & Magnetic Snap Lock drawer for finger-free pixel positioning. */
export function NudgePadDrawer({ ctx }: DrawerProps) {
  const [stepPx, setStepPx] = useState<number>(1);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const setSnapEnabled = useEditorStore((s) => s.setSnapEnabled);
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);

  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = getActiveArtboard(sec, ctx.breakpoint);
  if (!el || !sec || !ab) return null;

  const snapMeta = getEditorIconMeta("action.snap");
  const SnapIcon = snapMeta.icon;
  const wholeGroup = isWholeGroupActive(ab, el, enteredGroupId);
  const groupBounds = wholeGroup && el.groupId ? computeGroupBounds(ab.elements, el.groupId) : null;
  const displayX = groupBounds ? groupBounds.x : el.x;
  const displayY = groupBounds ? groupBounds.y : el.y;

  const nudge = (dx: number, dy: number) => {
    if (el.locked) return;
    const targetIds = new Set(getActiveTargetIds(ab, el, enteredGroupId));
    ctx.commit(
      `Nudge (${dx > 0 ? `+${dx}` : dx}, ${dy > 0 ? `+${dy}` : dy})`,
      (d) => moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, targetIds, dx, dy),
      `nudge_${wholeGroup ? el.groupId : el.id}`
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between gap-2">
        <DrawerSectionLabel>Precision Nudge D-Pad</DrawerSectionLabel>
        <Pressable
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPress={(e) => {
            e.stopPropagation();
            setSnapEnabled(!snapEnabled);
          }}
          style={{
            borderColor: snapEnabled ? snapMeta.color : "#262B36",
            backgroundColor: snapEnabled ? snapMeta.bgTint : "#0F1115",
          }}
          className="min-h-[34px] px-3 flex-row items-center gap-1.5 rounded-xl border"
        >
          <SnapIcon size={13} color={snapEnabled ? snapMeta.color : "#64748B"} />
          <Text
            style={{ color: snapEnabled ? snapMeta.color : "#94A3B8" }}
            className="text-[11px] font-extrabold"
          >
            {snapEnabled ? "Snap: Locked" : "Snap: Free"}
          </Text>
        </Pressable>
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <Text className="text-xs font-bold text-[#9AA3B2] tabular-nums">
          Pos: {Math.round(displayX)}px, {Math.round(displayY)}px
        </Text>
        <View className="flex-row gap-1.5">
          {STEP_OPTIONS.map((s) => (
            <DrawerPillButton
              key={s}
              label={`${s}px`}
              active={stepPx === s}
              onPress={() => setStepPx(s)}
            />
          ))}
        </View>
      </View>

      <View className="items-center gap-2 py-1">
        <Pressable
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPress={(e) => {
            e.stopPropagation();
            nudge(0, -stepPx);
          }}
          className="w-16 min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] items-center justify-center active:bg-[#1E293B]"
        >
          <Text className="text-xs font-extrabold text-[#E5E7EB]">
            ▲ Up
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPress={(e) => {
              e.stopPropagation();
              nudge(-stepPx, 0);
            }}
            className="w-20 min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] items-center justify-center active:bg-[#1E293B]"
          >
            <Text className="text-xs font-extrabold text-[#E5E7EB]">
              ◀ Left
            </Text>
          </Pressable>
          <View className="w-16 min-h-[42px] rounded-xl border border-[#1E293B] bg-[#141720] items-center justify-center">
            <Text className="text-[11px] font-black text-[#38BDF8] tabular-nums">
              {stepPx}px
            </Text>
          </View>
          <Pressable
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPress={(e) => {
              e.stopPropagation();
              nudge(stepPx, 0);
            }}
            className="w-20 min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] items-center justify-center active:bg-[#1E293B]"
          >
            <Text className="text-xs font-extrabold text-[#E5E7EB]">
              Right ▶
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPress={(e) => {
            e.stopPropagation();
            nudge(0, stepPx);
          }}
          className="w-16 min-h-[42px] rounded-xl border border-[#262B36] bg-[#0F1115] items-center justify-center active:bg-[#1E293B]"
        >
          <Text className="text-xs font-extrabold text-[#E5E7EB]">
            ▼ Down
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
