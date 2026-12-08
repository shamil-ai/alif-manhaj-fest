import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { getEditorIcon } from "@/components/editor/editorIcons";
import {
  isWholeGroupActive,
  moveTargetElementsInDoc,
  updateArtboardInDoc,
} from "@/components/editor/editorHelpers";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { computeGroupBounds } from "@/lib/siteEditor/chromeGroups";
import type { DrawerProps } from "@/components/editor/tools/registry";
import type { SiteElement } from "@/lib/siteEditor/types";
import { DrawerPillButton, DrawerSectionLabel } from "./DrawerPrimitives";
import { NudgePadDrawer } from "@/editor/modules/alignment-snap/NudgePadDrawer";

export function AlignmentDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);

  const [extraIds, setExtraIds] = useState<string[]>([]);

  const targetIds = useMemo(() => {
    if (!ab || !el) return [];
    if (extraIds.length > 0) {
      return Array.from(new Set([el.id, ...extraIds]));
    }
    if (isWholeGroupActive(ab, el, enteredGroupId)) {
      return ab.elements
        .filter((x) => x.groupId === el.groupId)
        .map((x) => x.id);
    }
    return [el.id];
  }, [ab, el, extraIds, enteredGroupId]);

  if (!el || !sec || !ab) return null;

  const alignToCanvas = (
    axis: "left" | "centerH" | "right" | "top" | "middleV" | "bottom" | "centerCanvas"
  ) => {
    if (extraIds.length === 0 && isWholeGroupActive(ab, el, enteredGroupId)) {
      const bounds = computeGroupBounds(ab.elements, el.groupId);
      if (bounds) {
        let dx = 0;
        let dy = 0;
        if (axis === "left") dx = -bounds.x;
        else if (axis === "centerH") dx = Math.round((ab.width - bounds.w) / 2) - bounds.x;
        else if (axis === "right") dx = Math.round(ab.width - bounds.w) - bounds.x;
        else if (axis === "top") dy = -bounds.y;
        else if (axis === "middleV") dy = Math.round((ab.height - bounds.h) / 2) - bounds.y;
        else if (axis === "bottom") dy = Math.round(ab.height - bounds.h) - bounds.y;
        else {
          dx = Math.round((ab.width - bounds.w) / 2) - bounds.x;
          dy = Math.round((ab.height - bounds.h) / 2) - bounds.y;
        }
        const ids = new Set(bounds.members.map((m) => m.id));
        ctx.commit(`Align group ${axis}`, (d) =>
          moveTargetElementsInDoc(d, sec.id, ctx.breakpoint, ids, dx, dy)
        );
        return;
      }
    }

    const ids = new Set(targetIds);
    ctx.commit(`Align ${axis}`, (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
        ...curAb,
        elements: curAb.elements.map((cur) => {
          if (!ids.has(cur.id) || cur.locked) return cur;
          if (axis === "left") return { ...cur, x: 0 };
          if (axis === "centerH")
            return { ...cur, x: Math.round((curAb.width - cur.w) / 2) };
          if (axis === "right")
            return { ...cur, x: Math.round(curAb.width - cur.w) };
          if (axis === "top") return { ...cur, y: 0 };
          if (axis === "middleV")
            return { ...cur, y: Math.round((curAb.height - cur.h) / 2) };
          if (axis === "bottom")
            return { ...cur, y: Math.round(curAb.height - cur.h) };
          return {
            ...cur,
            x: Math.round((curAb.width - cur.w) / 2),
            y: Math.round((curAb.height - cur.h) / 2),
          };
        }),
      }))
    );
  };

  const distributeElements = (
    mode: "horiz" | "vert" | "space-between" | "space-evenly"
  ) => {
    const pool: SiteElement[] =
      targetIds.length >= 3
        ? ab.elements.filter((x) => targetIds.includes(x.id) && !x.locked)
        : ab.elements.filter((x) => !x.hidden && !x.locked);

    if (pool.length < 2) return;

    ctx.commit(`Distribute ${mode}`, (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => {
        const items = curAb.elements.filter((x) =>
          pool.some((p) => p.id === x.id)
        );
        if (items.length < 2) return curAb;

        const updates = new Map<string, { x?: number; y?: number }>();

        if (mode === "horiz" || mode === "space-between") {
          const sorted = [...items].sort((a, b) => a.x - b.x);
          const minX = sorted[0].x;
          const maxRight = Math.max(...sorted.map((s) => s.x + s.w));
          const totalW = sorted.reduce((acc, s) => acc + s.w, 0);
          const gap =
            sorted.length > 1
              ? (maxRight - minX - totalW) / (sorted.length - 1)
              : 0;
          let cursor = minX;
          for (const item of sorted) {
            updates.set(item.id, { x: Math.round(cursor) });
            cursor += item.w + gap;
          }
        } else if (mode === "space-evenly") {
          const sorted = [...items].sort((a, b) => a.x - b.x);
          const totalW = sorted.reduce((acc, s) => acc + s.w, 0);
          const gap = Math.max(
            0,
            (curAb.width - totalW) / (sorted.length + 1)
          );
          let cursor = gap;
          for (const item of sorted) {
            updates.set(item.id, { x: Math.round(cursor) });
            cursor += item.w + gap;
          }
        } else if (mode === "vert") {
          const sorted = [...items].sort((a, b) => a.y - b.y);
          const minY = sorted[0].y;
          const maxBottom = Math.max(...sorted.map((s) => s.y + s.h));
          const totalH = sorted.reduce((acc, s) => acc + s.h, 0);
          const gap =
            sorted.length > 1
              ? (maxBottom - minY - totalH) / (sorted.length - 1)
              : 0;
          let cursor = minY;
          for (const item of sorted) {
            updates.set(item.id, { y: Math.round(cursor) });
            cursor += item.h + gap;
          }
        }

        return {
          ...curAb,
          elements: curAb.elements.map((cur) => {
            const patch = updates.get(cur.id);
            return patch ? { ...cur, ...patch } : cur;
          }),
        };
      })
    );
  };

  const alignButtons: {
    id: "left" | "centerH" | "right" | "top" | "middleV" | "bottom" | "centerCanvas";
    label: string;
    iconKey: Parameters<typeof getEditorIcon>[0];
  }[] = [
    { id: "left", label: "Left", iconKey: "align.left" },
    { id: "centerH", label: "Center H", iconKey: "align.centerH" },
    { id: "right", label: "Right", iconKey: "align.right" },
    { id: "top", label: "Top", iconKey: "align.top" },
    { id: "middleV", label: "Middle V", iconKey: "align.middleV" },
    { id: "bottom", label: "Bottom", iconKey: "align.bottom" },
    { id: "centerCanvas", label: "Center Canvas", iconKey: "align.centerCanvas" },
  ];

  const distButtons: {
    id: "horiz" | "vert" | "space-between" | "space-evenly";
    label: string;
    iconKey: Parameters<typeof getEditorIcon>[0];
  }[] = [
    { id: "horiz", label: "Distribute H", iconKey: "dist.horiz" },
    { id: "vert", label: "Distribute V", iconKey: "dist.vert" },
    { id: "space-between", label: "Space Between", iconKey: "dist.spaceBetween" },
    { id: "space-evenly", label: "Space Evenly", iconKey: "dist.spaceEvenly" },
  ];

  const others = ab.elements.filter((x) => x.id !== el.id && !x.hidden);

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Align Element to Canvas</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {alignButtons.map((btn) => {
          const Icon = getEditorIcon(btn.iconKey);
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => alignToCanvas(btn.id)}
              style={{
                minHeight: 36,
                padding: "0 10px",
                borderRadius: 10,
                border: "1px solid #262626",
                backgroundColor: "#121212",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Icon size={14} color="#FFFFFF" />
              <span>{btn?.label ?? ""}</span>
            </button>
          );
        })}
      </View>

      <NudgePadDrawer ctx={ctx} />

      <DrawerSectionLabel>Multi-Element Distribute</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {distButtons.map((btn) => {
          const Icon = getEditorIcon(btn.iconKey);
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => distributeElements(btn.id)}
              style={{
                minHeight: 36,
                padding: "0 10px",
                borderRadius: 10,
                border: "1px solid #262626",
                backgroundColor: "#121212",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Icon size={14} color="#FFFFFF" />
              <span>{btn?.label ?? ""}</span>
            </button>
          );
        })}
      </View>

      {others.length > 0 && (
        <>
          <DrawerSectionLabel>
            Include Siblings ({targetIds.length} active)
          </DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {others.slice(0, 8).map((sib) => {
              const checked = extraIds.includes(sib.id);
              return (
                <DrawerPillButton
                  key={sib.id}
                  label={sib.name}
                  active={checked}
                  onPress={() =>
                    setExtraIds((prev) =>
                      prev.includes(sib.id)
                        ? prev.filter((x) => x !== sib.id)
                        : [...prev, sib.id]
                    )
                  }
                />
              );
            })}
          </View>
          <Text className="text-[10px] text-[#94A3B8]">
            Distribute automatically spans checked elements or all unlocked canvas layers.
          </Text>
        </>
      )}
    </View>
  );
}
