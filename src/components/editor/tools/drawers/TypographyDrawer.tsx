import React from "react";
import { Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { getEditorIcon } from "@/components/editor/editorIcons";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { FONT_ALLOW_LIST } from "@/lib/siteEditor/fonts";
import type { DropCapConfig, TypographyConfig } from "@/lib/siteEditor/types";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

function defaultTypography(elProps: Record<string, unknown>): TypographyConfig {
  return {
    align: (elProps.align as TypographyConfig["align"]) ?? "left",
    textTransform: elProps.uppercase
      ? "uppercase"
      : (elProps.textTransform as TypographyConfig["textTransform"]) ?? "none",
    letterSpacing: Number(elProps.letterSpacing ?? 0),
    lineHeight: Number(elProps.lineHeight ?? 1.3),
    wordSpacing: 0,
    fontWeight: Number(elProps.fontWeight ?? 700),
    italic: Boolean(elProps.italic),
    underline: Boolean(elProps.underline),
    strikethrough: false,
    scriptMode: "normal",
    strokeWidth: Number(elProps.strokeWidth ?? 0),
    strokeColor:
      typeof elProps.strokeColor === "string" ? elProps.strokeColor : "#0F172A",
    highlightColor: undefined,
    curveRadius: Number(elProps.curve ?? 0),
    listStyle: "none",
    dropCap: {
      enabled: false,
      lines: 3,
      color: "#E6007E",
      padding: 4,
      borderRadius: 8,
    },
  };
}

export function TypographyDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "text") return null;

  const typo: TypographyConfig = {
    ...defaultTypography(el.props),
    ...(el.typography ?? {}),
  };
  const dropCap: DropCapConfig = typo.dropCap ?? {
    enabled: false,
    lines: 3,
    color: "#E6007E",
    padding: 4,
    borderRadius: 8,
  };

  const updateTypo = (
    patch: Partial<TypographyConfig>,
    propsPatch: Record<string, unknown> = {},
    coalesceKey?: string
  ) => {
    const nextTypo = { ...typo, ...patch };
    ctx.commit(
      "Edit typography",
      (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          typography: nextTypo,
          props: { ...cur.props, ...propsPatch },
        })),
      coalesceKey
    );
  };

  const alignButtons: {
    id: TypographyConfig["align"];
    label: string;
    iconKey: Parameters<typeof getEditorIcon>[0];
  }[] = [
    { id: "left", label: "Left", iconKey: "text.alignLeft" },
    { id: "center", label: "Center", iconKey: "text.alignCenter" },
    { id: "right", label: "Right", iconKey: "text.alignRight" },
    { id: "justify", label: "Justify", iconKey: "text.alignJustify" },
    { id: "justify-all", label: "Justify All", iconKey: "text.alignJustifyAll" },
  ];

  const caseButtons: {
    id: TypographyConfig["textTransform"];
    label: string;
    iconKey: Parameters<typeof getEditorIcon>[0];
  }[] = [
    { id: "uppercase", label: "UPPER", iconKey: "text.caseUpper" },
    { id: "lowercase", label: "lower", iconKey: "text.caseLower" },
    { id: "capitalize", label: "Title", iconKey: "text.caseTitle" },
    { id: "small-caps", label: "Small Caps", iconKey: "text.dropCap" },
  ];

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Text Alignment (5 Modes)</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {alignButtons.map((btn) => {
          const Icon = getEditorIcon(btn.iconKey);
          const active = typo.align === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() =>
                updateTypo(
                  { align: btn.id },
                  {
                    align:
                      btn.id === "center" || btn.id === "right" ? btn.id : "left",
                  }
                )
              }
              style={{
                minHeight: 36,
                padding: "0 9px",
                borderRadius: 10,
                border: active ? "1px solid #3B82F6" : "1px solid #262B36",
                backgroundColor: active ? "rgba(59,130,246,0.2)" : "#0F1115",
                color: active ? "#93C5FD" : "#E6E9EF",
                display: "flex",
                alignItems: "center",
                gap: 5,
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Icon size={13} color={active ? "#60A5FA" : "#94A3B8"} />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </View>

      <DrawerSectionLabel>Drop Cap</DrawerSectionLabel>
      <View className="gap-2 rounded-xl border border-[#262B36] bg-[#0B1120] p-2.5">
        <View className="flex-row items-center justify-between">
          <DrawerPillButton
            label={dropCap.enabled ? "Drop Cap: ON" : "Enable Drop Cap"}
            active={dropCap.enabled}
            onPress={() =>
              updateTypo({ dropCap: { ...dropCap, enabled: !dropCap.enabled } })
            }
          />
          {dropCap.enabled && (
            <View className="flex-row gap-1">
              {([2, 3, 4] as const).map((ln) => (
                <DrawerPillButton
                  key={ln}
                  label={`${ln}L`}
                  active={dropCap.lines === ln}
                  onPress={() =>
                    updateTypo({ dropCap: { ...dropCap, lines: ln } })
                  }
                />
              ))}
            </View>
          )}
        </View>
        {dropCap.enabled && (
          <>
            <ColorPickerField
              label="Drop Cap Color"
              value={dropCap.color ?? "#E6007E"}
              onChange={(color) =>
                updateTypo({ dropCap: { ...dropCap, color } }, {}, `dc_c_${el.id}`)
              }
            />
            <ColorPickerField
              label="Drop Cap Badge Fill"
              value={dropCap.background ?? "#1E293B"}
              onChange={(background) =>
                updateTypo(
                  { dropCap: { ...dropCap, background } },
                  {},
                  `dc_bg_${el.id}`
                )
              }
            />
            <View className="flex-row gap-2">
              <View className="flex-1">
                <DrawerStepper
                  label="Pad"
                  value={dropCap.padding ?? 4}
                  min={0}
                  max={24}
                  step={2}
                  unit="px"
                  onChange={(padding) =>
                    updateTypo(
                      { dropCap: { ...dropCap, padding } },
                      {},
                      `dc_p_${el.id}`
                    )
                  }
                />
              </View>
              <View className="flex-1">
                <DrawerStepper
                  label="Radius"
                  value={dropCap.borderRadius ?? 8}
                  min={0}
                  max={32}
                  step={2}
                  unit="px"
                  onChange={(borderRadius) =>
                    updateTypo(
                      { dropCap: { ...dropCap, borderRadius } },
                      {},
                      `dc_r_${el.id}`
                    )
                  }
                />
              </View>
            </View>
            <View className="flex-row flex-wrap gap-1">
              {FONT_ALLOW_LIST.slice(0, 5).map((f) => (
                <DrawerPillButton
                  key={f.id}
                  label={f.label}
                  active={dropCap.fontFamily === f.id}
                  onPress={() =>
                    updateTypo({ dropCap: { ...dropCap, fontFamily: f.id } })
                  }
                />
              ))}
            </View>
          </>
        )}
      </View>

      <DrawerSectionLabel>Case, Format, Script & Lists</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {caseButtons.map((c) => {
          const active = typo.textTransform === c.id;
          return (
            <DrawerPillButton
              key={c.id}
              label={c.label}
              active={active}
              onPress={() =>
                updateTypo(
                  { textTransform: active ? "none" : c.id },
                  { uppercase: !active && c.id === "uppercase" }
                )
              }
            />
          );
        })}
      </View>

      <View className="flex-row flex-wrap gap-1.5">
        <DrawerPillButton
          label="Italic"
          active={typo.italic}
          onPress={() =>
            updateTypo({ italic: !typo.italic }, { italic: !typo.italic })
          }
        />
        <DrawerPillButton
          label="Underline"
          active={typo.underline}
          onPress={() =>
            updateTypo(
              { underline: !typo.underline },
              { underline: !typo.underline }
            )
          }
        />
        <DrawerPillButton
          label="Strike"
          active={typo.strikethrough}
          onPress={() => updateTypo({ strikethrough: !typo.strikethrough })}
        />
        <DrawerPillButton
          label="Sup"
          active={typo.scriptMode === "sup"}
          onPress={() =>
            updateTypo({
              scriptMode: typo.scriptMode === "sup" ? "normal" : "sup",
            })
          }
        />
        <DrawerPillButton
          label="Sub"
          active={typo.scriptMode === "sub"}
          onPress={() =>
            updateTypo({
              scriptMode: typo.scriptMode === "sub" ? "normal" : "sub",
            })
          }
        />
        <DrawerPillButton
          label="Bullets"
          active={typo.listStyle === "bullet"}
          onPress={() =>
            updateTypo({
              listStyle: typo.listStyle === "bullet" ? "none" : "bullet",
            })
          }
        />
        <DrawerPillButton
          label="1. 2. 3."
          active={typo.listStyle === "numbered"}
          onPress={() =>
            updateTypo({
              listStyle: typo.listStyle === "numbered" ? "none" : "numbered",
            })
          }
        />
      </View>

      <DrawerSectionLabel>Weight, Spacing & Arc</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Weight"
            value={typo.fontWeight}
            min={100}
            max={900}
            step={100}
            onChange={(fontWeight) =>
              updateTypo(
                { fontWeight },
                { fontWeight: String(fontWeight) },
                `tw_${el.id}`
              )
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Line Height"
            value={Math.round(typo.lineHeight * 10)}
            min={8}
            max={35}
            step={1}
            unit="×.1"
            onChange={(v) =>
              updateTypo(
                { lineHeight: v / 10 },
                { lineHeight: v / 10 },
                `tlh_${el.id}`
              )
            }
          />
        </View>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Letter Spc"
            value={typo.letterSpacing}
            min={-4}
            max={28}
            step={1}
            unit="px"
            onChange={(letterSpacing) =>
              updateTypo({ letterSpacing }, { letterSpacing }, `tls_${el.id}`)
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Word Spc"
            value={typo.wordSpacing}
            min={-4}
            max={32}
            step={1}
            unit="px"
            onChange={(wordSpacing) =>
              updateTypo({ wordSpacing }, {}, `tws_${el.id}`)
            }
          />
        </View>
      </View>

      <View className="flex-row gap-2">
        <View className="flex-1">
          <DrawerStepper
            label="Stroke Width"
            value={typo.strokeWidth ?? 0}
            min={0}
            max={12}
            step={1}
            unit="px"
            onChange={(strokeWidth) =>
              updateTypo({ strokeWidth }, { strokeWidth }, `tsw_${el.id}`)
            }
          />
        </View>
        <View className="flex-1">
          <DrawerStepper
            label="Curve Arc"
            value={typo.curveRadius ?? 0}
            min={-100}
            max={100}
            step={5}
            onChange={(curveRadius) =>
              updateTypo({ curveRadius }, { curve: curveRadius }, `tcr_${el.id}`)
            }
          />
        </View>
      </View>

      <ColorPickerField
        label="Text Stroke Color"
        value={typo.strokeColor ?? "#0F172A"}
        onChange={(strokeColor) =>
          updateTypo({ strokeColor }, { strokeColor }, `tsc_${el.id}`)
        }
      />

      <ColorPickerField
        label="Gradient Accent Fill"
        value={typo.gradientFill ?? "#3B82F6"}
        onChange={(gradientFill) =>
          updateTypo({ gradientFill }, {}, `tgr_${el.id}`)
        }
      />
      <Text className="text-[10px] text-[#94A3B8]">
        Drop Cap, Justify All, Small Caps, Word Spacing, and Stroke render identically on Editor & Published Live page.
      </Text>
    </View>
  );
}
