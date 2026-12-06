import React from "react";
import { Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import {
  createDefaultElement,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

function updateTextProps(
  ctx: DrawerProps["ctx"],
  label: string,
  patch: Record<string, unknown>,
  coalesceKey?: string
) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "text") return;
  ctx.commit(
    label,
    (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
        cur.kind === "text"
          ? { ...cur, props: { ...cur.props, ...patch } }
          : cur
      ),
    coalesceKey
  );
}

const QUOTE_SNIPPETS = [
  "Celebrate the Spirit of Art & Culture",
  "Live Music • Workshops • Food",
  "Register Now — Limited Seats",
  "Join Us This Weekend",
  "കലയുടെ ഉത്സവം",
];

export function TextQuotesDrawer({ ctx }: DrawerProps) {
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;
  if (!sec || !ab) return null;

  const insertQuote = (quote: string) => {
    const el = createDefaultElement("subheading", ab);
    el.props.text = quote;
    ctx.commit("Insert quote", (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (curAb) => ({
        ...curAb,
        elements: [...curAb.elements, el],
      }))
    );
    ctx.selectElement(sec.id, el.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Festival Quote Snippets</DrawerSectionLabel>
      <View className="gap-2">
        {QUOTE_SNIPPETS.map((q) => (
          <DrawerPillButton
            key={q}
            label={q}
            onPress={() => insertQuote(q)}
          />
        ))}
      </View>
    </View>
  );
}

export function TextPaddingDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const padL = Number(el.props.padL ?? 0);
  const padR = Number(el.props.padR ?? 0);

  return (
    <View className="flex-row gap-2">
      <View className="flex-1">
        <DrawerStepper
          label="Pad Left"
          value={padL}
          min={0}
          max={120}
          step={4}
          unit="px"
          onChange={(v) => updateTextProps(ctx, "Pad left", { padL: v }, `pl_${el.id}`)}
        />
      </View>
      <View className="flex-1">
        <DrawerStepper
          label="Pad Right"
          value={padR}
          min={0}
          max={120}
          step={4}
          unit="px"
          onChange={(v) => updateTextProps(ctx, "Pad right", { padR: v }, `pr_${el.id}`)}
        />
      </View>
    </View>
  );
}

export function TextHighlightDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const hl = (el.props.highlight as Record<string, unknown> | undefined) ?? {
    color: "#3B82F6",
    padL: 8,
    padR: 8,
    padT: 4,
    padB: 4,
    radius: 6,
  };
  const enabled = Boolean(el.props.highlight);

  const patchHl = (patch: Record<string, unknown>, key?: string) =>
    updateTextProps(
      ctx,
      "Text highlight",
      { highlight: { ...hl, ...patch } },
      key
    );

  return (
    <View className="gap-3">
      <View className="flex-row gap-2">
        <DrawerPillButton
          label={enabled ? "Highlight: ON" : "Enable Highlight"}
          active={enabled}
          onPress={() => {
            if (enabled) updateTextProps(ctx, "Remove highlight", { highlight: undefined });
            else patchHl({});
          }}
        />
      </View>
      {enabled && (
        <>
          <ColorPickerField
            label="Highlight Color"
            value={String(hl.color ?? "#3B82F6")}
            onChange={(color) => patchHl({ color }, `hlc_${el.id}`)}
          />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <DrawerStepper
                label="Pad H"
                value={Number(hl.padL ?? 8)}
                min={0}
                max={40}
                step={2}
                unit="px"
                onChange={(v) => patchHl({ padL: v, padR: v }, `hlh_${el.id}`)}
              />
            </View>
            <View className="flex-1">
              <DrawerStepper
                label="Pad V"
                value={Number(hl.padT ?? 4)}
                min={0}
                max={40}
                step={2}
                unit="px"
                onChange={(v) => patchHl({ padT: v, padB: v }, `hlv_${el.id}`)}
              />
            </View>
          </View>
          <DrawerStepper
            label="Radius"
            value={Number(hl.radius ?? 6)}
            min={0}
            max={40}
            step={2}
            unit="px"
            onChange={(radius) => patchHl({ radius }, `hlr_${el.id}`)}
          />
        </>
      )}
    </View>
  );
}

export function TextCurveDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  if (!el || el.kind !== "text") return null;
  const curve = Number(el.props.curve ?? 0);

  return (
    <View className="gap-3">
      <DrawerStepper
        label="Arc Curve"
        value={curve}
        min={-100}
        max={100}
        step={10}
        unit="%"
        onChange={(v) => updateTextProps(ctx, "Curve text", { curve: v }, `crv_${el.id}`)}
      />
      <View className="flex-row flex-wrap gap-2">
        {[-100, -50, 0, 50, 100].map((v) => (
          <DrawerPillButton
            key={v}
            label={`${v}%`}
            active={curve === v}
            onPress={() => updateTextProps(ctx, "Curve text", { curve: v })}
          />
        ))}
      </View>
      <Text className="text-[11px] text-[#9AA3B2]">
        0% = straight text. Negative curves downward, positive curves upward.
      </Text>
    </View>
  );
}
