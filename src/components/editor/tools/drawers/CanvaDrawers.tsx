import React, { useState } from "react";
import { Text, View } from "react-native";
import {
  getActiveTargetIds,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { useEditorStore } from "@/components/editor/useEditorStore";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  ANIMATION_CATALOG,
  type AnimationCategory,
} from "@/components/site/fx/AnimationsEngine";
import {
  instantiateTemplate,
  BUILTIN_TEMPLATES,
} from "@/lib/siteEditor/templates";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function TemplatesDrawer({ ctx }: DrawerProps) {
  return (
    <View className="gap-3">
      <DrawerSectionLabel>Built-in Alif Templates</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {BUILTIN_TEMPLATES.map((tpl) => (
          <DrawerPillButton
            key={tpl.id}
            label={tpl.name}
            onPress={() => {
              const sec = instantiateTemplate(tpl);
              ctx.commit(`Add template: ${tpl.name}`, (d) => ({
                ...d,
                sections: [...d.sections, sec],
              }));
              ctx.selectSection(sec.id);
              ctx.closeDrawer(true);
            }}
          />
        ))}
      </View>
    </View>
  );
}

const CATEGORIES: { id: AnimationCategory; label: string }[] = [
  { id: "entrance", label: "Entrance (12)" },
  { id: "text", label: "Text (6)" },
  { id: "loop", label: "Loop (8)" },
  { id: "scroll", label: "Scroll/3D (4)" },
];

const EASINGS = [
  { id: "cubic-bezier(0.22, 1, 0.36, 1)", label: "Smooth Out" },
  { id: "cubic-bezier(0.34, 1.56, 0.64, 1)", label: "Spring" },
  { id: "ease-in-out", label: "Ease InOut" },
  { id: "linear", label: "Linear" },
];

export function AnimDrawer({ ctx }: DrawerProps) {
  const [cat, setCat] = useState<AnimationCategory>("entrance");
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  if (!el || !sec || !ab) return null;

  const targetIds = new Set(getActiveTargetIds(ab, el, enteredGroupId));
  const anim = el.anim ?? {
    type: "none",
    delay: 0,
    duration: 600,
    easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    loop: false,
    trigger: "on-scroll" as const,
    once: true,
  };

  const patchAnim = (p: Partial<typeof anim>, key?: string) => {
    ctx.commit(
      "Edit animation",
      (d) =>
        updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
          ...curAb,
          elements: curAb.elements.map((cur) =>
            targetIds.has(cur.id) ? { ...cur, anim: { ...anim, ...p } } : cur
          ),
        })),
      key
    );
  };

  const filtered = ANIMATION_CATALOG.filter((a) => a.category === cat);

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <DrawerSectionLabel>30 Motion & 3D Animations</DrawerSectionLabel>
        {anim.type !== "none" && (
          <DrawerPillButton
            label="Clear"
            danger
            onPress={() => patchAnim({ type: "none" })}
          />
        )}
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <DrawerPillButton
            key={c.id}
            label={c.label}
            active={cat === c.id}
            onPress={() => setCat(c.id)}
          />
        ))}
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        {filtered.map((item) => (
          <DrawerPillButton
            key={item.id}
            label={item.label}
            active={anim.type === item.id}
            onPress={() =>
              patchAnim({
                type: item.id,
                duration: item.defaultDuration,
                loop: item.defaultLoop,
              })
            }
          />
        ))}
      </View>

      {anim.type !== "none" && (
        <>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Duration"
                value={anim.duration ?? 600}
                min={100}
                max={5000}
                step={100}
                unit="ms"
                onChange={(duration) => patchAnim({ duration }, `an_du_${el.id}`)}
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Delay"
                value={anim.delay ?? 0}
                min={0}
                max={3000}
                step={50}
                unit="ms"
                onChange={(delay) => patchAnim({ delay }, `an_d_${el.id}`)}
              />
            </View>
          </View>

          <DrawerSectionLabel>Trigger & Loop</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {(
              [
                { id: "on-load", label: "On Load" },
                { id: "on-scroll", label: "On Scroll" },
                { id: "on-hover", label: "On Hover" },
              ] as const
            ).map((tr) => (
              <DrawerPillButton
                key={tr.id}
                label={tr.label}
                active={(anim.trigger ?? "on-scroll") === tr.id}
                onPress={() => patchAnim({ trigger: tr.id })}
              />
            ))}
            <DrawerPillButton
              label={anim.loop ? "Loop: Infinite" : "Play Once"}
              active={Boolean(anim.loop)}
              onPress={() => patchAnim({ loop: !anim.loop, once: Boolean(anim.loop) })}
            />
          </View>

          <DrawerSectionLabel>Easing Curve</DrawerSectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {EASINGS.map((es) => (
              <DrawerPillButton
                key={es.id}
                label={es.label}
                active={(anim.easing ?? EASINGS[0].id) === es.id}
                onPress={() => patchAnim({ easing: es.id })}
              />
            ))}
          </View>
          <Text className="text-[10px] text-[#94A3B8]">
            Runs smoothly via CSS/WAAPI in both Editor preview & Published live site.
          </Text>
        </>
      )}
    </View>
  );
}

export function GuidesDrawer({ ctx }: DrawerProps) {
  const sec = ctx.selectedSection;
  const ab = ctx.activeArtboard;
  if (!sec || !ab || sec.kind !== "artboard") {
    return (
      <Text className="text-xs text-[#9AA3B2]">
        Select an editable section first.
      </Text>
    );
  }
  const guides = ab.guides ?? { v: [], h: [] };
  const addCenterGuides = () => {
    const cx = Math.round(ab.width / 2);
    const cy = Math.round(ab.height / 2);
    ctx.commit("Add center guides", (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        guides: {
          v: Array.from(new Set([...(cur.guides?.v ?? []), cx])),
          h: Array.from(new Set([...(cur.guides?.h ?? []), cy])),
        },
      }))
    );
  };
  const clearGuides = () => {
    ctx.commit("Clear guides", (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        guides: { v: [], h: [] },
      }))
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Snap Guides & Margins</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <DrawerPillButton label="Add Center Cross" active onPress={addCenterGuides} />
        <DrawerPillButton label="Clear All" danger onPress={clearGuides} />
      </View>
      <Text className="text-[11px] text-[#9AA3B2]">
        Active guides: {guides.v.length} vertical, {guides.h.length} horizontal.
      </Text>
    </View>
  );
}
