import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { getEditorIconMeta } from "@/components/editor/editorIcons";
import { useEditorStore } from "@/components/editor/useEditorStore";

const EMPTY_BRAND_COLORS: string[] = [];
import { isValidColor } from "@/lib/siteEditor/validate";

const THEME_SWATCHES = [
  "#0038FF",
  "#FFD100",
  "#E6007E",
  "#FF5500",
  "#00A878",
  "#0F172A",
  "#FFFFFF",
  "#475569",
] as const;

let sessionRecentColors: string[] = [];

function pushRecentColor(color: string): void {
  const norm = color.trim();
  sessionRecentColors = [
    norm,
    ...sessionRecentColors.filter((c) => c.toLowerCase() !== norm.toLowerCase()),
  ].slice(0, 8);
}

function parseColorAndAlpha(value: string): { hex: string; alpha: number } {
  const v = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) {
    return { hex: v, alpha: 1 };
  }
  const rgba = v.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*(0|1|0?\.\d+))?\s*\)$/
  );
  if (rgba) {
    const toHex = (n: string) =>
      Math.min(255, Math.max(0, Number(n)))
        .toString(16)
        .padStart(2, "0");
    return {
      hex: `#${toHex(rgba[1])}${toHex(rgba[2])}${toHex(rgba[3])}`,
      alpha: rgba[4] !== undefined ? Number(rgba[4]) : 1,
    };
  }
  return { hex: "#0038FF", alpha: 1 };
}

function formatColorWithAlpha(hex: string, alpha: number): string {
  if (alpha >= 0.999) return hex;
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${Math.round(alpha * 100) / 100})`;
}

export function ColorPickerField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (nextColor: string) => void;
}) {
  const [draftHex, setDraftHex] = useState(value);
  const parsed = parseColorAndAlpha(value);
  const [recents, setRecents] = useState<string[]>(() => sessionRecentColors);
  const rawBrandColors = useEditorStore((s) => s.doc.brandKit?.colors);
  const brandColors = rawBrandColors ?? EMPTY_BRAND_COLORS;
  const eyeMeta = getEditorIconMeta("action.eyedropper");
  const EyeIcon = eyeMeta.icon;

  const handleEyedropper = async () => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const EyeDropperCtor = (
      window as unknown as {
        EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
      }
    ).EyeDropper;
    if (EyeDropperCtor) {
      try {
        const res = await new EyeDropperCtor().open();
        if (res?.sRGBHex) applyColor(res.sRGBHex);
      } catch {
        // User cancelled eyedropper
      }
    }
  };

  useEffect(() => {
    setDraftHex(value);
  }, [value]);

  const applyColor = (next: string) => {
    if (!isValidColor(next)) return;
    pushRecentColor(next);
    setRecents([...sessionRecentColors]);
    setDraftHex(next);
    onChange(next);
  };

  return (
    <View className="gap-2">
      <Text className="text-[10px] font-extrabold uppercase text-[#A1A1AA]">
        {label}
      </Text>

      <View className="flex-row items-center gap-2">
        {Platform.OS === "web" && (
          <input
            type="color"
            aria-label={label}
            value={parsed.hex}
            onChange={(e) =>
              applyColor(formatColorWithAlpha(e.target.value, parsed.alpha))
            }
            style={{
              width: 44,
              height: 44,
              border: "1px solid #262626",
              borderRadius: 10,
              padding: 2,
              backgroundColor: "#0A0A0A",
              cursor: "pointer",
            }}
          />
        )}

        <TextInput
          value={draftHex}
          onChangeText={(txt) => {
            setDraftHex(txt);
            if (isValidColor(txt)) {
              pushRecentColor(txt);
              setRecents([...sessionRecentColors]);
              onChange(txt.trim());
            }
          }}
          onBlur={() => setDraftHex(value)}
          placeholder="#0038FF"
          placeholderTextColor="#71717A"
          className="flex-1 min-h-[44px] rounded-xl border border-[#262626] bg-[#0A0A0A] px-3 text-xs font-bold text-[#FFFFFF]"
        />

        {Platform.OS === "web" &&
          typeof window !== "undefined" &&
          "EyeDropper" in window && (
            <Pressable
              onPointerDown={(e) => e.stopPropagation()}
              onPress={(e) => {
                e.stopPropagation();
                void handleEyedropper();
              }}
              accessibilityLabel="Eyedropper pick color from canvas"
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#333333",
                backgroundColor: "#121212",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <EyeIcon size={16} color="#FFFFFF" />
            </Pressable>
          )}
      </View>

      {Platform.OS === "web" && (
        <View className="flex-row items-center gap-2">
          <View className="flex-row items-center gap-1 min-w-[68px]">
            <Text className="text-[10px] font-bold text-[#A1A1AA]">Alpha</Text>
            <EditableNumberValue
              value={Math.round(parsed.alpha * 100)}
              min={0}
              max={100}
              step={1}
              unit="%"
              ariaLabel="Color alpha percentage"
              onChange={(nextPct) =>
                applyColor(formatColorWithAlpha(parsed.hex, nextPct / 100))
              }
            />
          </View>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(parsed.alpha * 100)}
            onChange={(e) =>
              applyColor(
                formatColorWithAlpha(parsed.hex, Number(e.target.value) / 100)
              )
            }
            style={{ flex: 1, accentColor: "#FFFFFF" }}
          />
        </View>
      )}

      <View className="flex-row flex-wrap gap-1">
        {THEME_SWATCHES.map((sw) => (
          <Pressable
            key={sw}
            onPress={() => applyColor(sw)}
            accessibilityLabel={`Color ${sw}`}
            className="min-h-[44px] min-w-[44px] items-center justify-center"
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: sw,
                borderWidth: 1,
                borderColor: sw === "#FFFFFF" ? "#CBD5E1" : "rgba(0,0,0,0.08)",
              }}
            />
          </Pressable>
        ))}
        {brandColors.map((sw) => (
          <Pressable
            key={`bk-${sw}`}
            onPress={() => applyColor(sw)}
            accessibilityLabel={`Brand color ${sw}`}
            className="min-h-[44px] min-w-[44px] items-center justify-center"
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: sw,
                borderWidth: 2,
                borderColor: "#EAB308",
              }}
            />
          </Pressable>
        ))}
        {recents.map((sw) => (
          <Pressable
            key={`rec-${sw}`}
            onPress={() => applyColor(sw)}
            accessibilityLabel={`Recent color ${sw}`}
            className="min-h-[44px] min-w-[44px] items-center justify-center"
          >
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: sw,
                borderWidth: 1.5,
                borderColor: "#FFFFFF",
              }}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}
