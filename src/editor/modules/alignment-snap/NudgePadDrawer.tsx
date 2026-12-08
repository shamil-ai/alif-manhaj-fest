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
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  MoveIcon,
} from "@/components/editor/icons";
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
        <View className="flex-row items-center gap-1.5">
          <MoveIcon size={14} color="#FFFFFF" />
          <DrawerSectionLabel>Precision Nudge D-Pad</DrawerSectionLabel>
        </View>
        <Pressable
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPress={(e) => {
            e.stopPropagation();
            setSnapEnabled(!snapEnabled);
          }}
          style={{
            borderColor: snapEnabled ? "#FFFFFF" : "#262626",
            backgroundColor: snapEnabled ? "#FFFFFF" : "#121212",
          }}
          className="min-h-[34px] px-3 flex-row items-center gap-1.5 rounded-xl border"
        >
          <SnapIcon size={13} color={snapEnabled ? "#000000" : "#A1A1AA"} />
          <Text
            style={{ color: snapEnabled ? "#000000" : "#A1A1AA" }}
            className="text-[11px] font-extrabold"
          >
            {snapEnabled ? "Snap: Locked" : "Snap: Free"}
          </Text>
        </Pressable>
      </View>

      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-1">
          <Text className="text-xs font-bold text-[#A1A1AA]">Pos:</Text>
          <EditableNumberValue
            value={Math.round(displayX)}
            min={-1000}
            max={2000}
            step={1}
            unit="px"
            disabled={el.locked}
            ariaLabel="Element X position"
            onChange={(nextX) => {
              const dx = Math.round(nextX - displayX);
              if (dx !== 0) nudge(dx, 0);
            }}
          />
          <Text className="text-xs font-bold text-[#A1A1AA]">,</Text>
          <EditableNumberValue
            value={Math.round(displayY)}
            min={0}
            max={4000}
            step={1}
            unit="px"
            disabled={el.locked}
            ariaLabel="Element Y position"
            onChange={(nextY) => {
              const dy = Math.round(nextY - displayY);
              if (dy !== 0) nudge(0, dy);
            }}
          />
        </View>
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
          className="w-20 min-h-[42px] rounded-xl border border-[#262626] bg-[#121212] flex-row items-center justify-center gap-1.5 active:bg-[#1A1A1A]"
        >
          <ArrowUp size={15} color="#FFFFFF" />
          <Text className="text-xs font-extrabold text-[#FFFFFF]">Up</Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPress={(e) => {
              e.stopPropagation();
              nudge(-stepPx, 0);
            }}
            className="w-24 min-h-[42px] rounded-xl border border-[#262626] bg-[#121212] flex-row items-center justify-center gap-1.5 active:bg-[#1A1A1A]"
          >
            <ArrowLeft size={15} color="#FFFFFF" />
            <Text className="text-xs font-extrabold text-[#FFFFFF]">Left</Text>
          </Pressable>
          <View className="min-w-[64px] min-h-[42px] rounded-xl border border-[#333333] bg-[#0A0A0A] items-center justify-center px-1">
            <EditableNumberValue
              value={stepPx}
              min={1}
              max={100}
              step={1}
              unit="px"
              ariaLabel="Nudge step pixels"
              onChange={setStepPx}
            />
          </View>
          <Pressable
            onPointerDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onPress={(e) => {
              e.stopPropagation();
              nudge(stepPx, 0);
            }}
            className="w-24 min-h-[42px] rounded-xl border border-[#262626] bg-[#121212] flex-row items-center justify-center gap-1.5 active:bg-[#1A1A1A]"
          >
            <Text className="text-xs font-extrabold text-[#FFFFFF]">Right</Text>
            <ArrowRight size={15} color="#FFFFFF" />
          </Pressable>
        </View>

        <Pressable
          onPointerDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPress={(e) => {
            e.stopPropagation();
            nudge(0, stepPx);
          }}
          className="w-20 min-h-[42px] rounded-xl border border-[#262626] bg-[#121212] flex-row items-center justify-center gap-1.5 active:bg-[#1A1A1A]"
        >
          <ArrowDown size={15} color="#FFFFFF" />
          <Text className="text-xs font-extrabold text-[#FFFFFF]">Down</Text>
        </Pressable>
      </View>
    </View>
  );
}
