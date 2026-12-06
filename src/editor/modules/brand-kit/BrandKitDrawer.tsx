import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { FONT_ALLOW_LIST } from "@/lib/siteEditor/fonts";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "@/components/editor/tools/drawers/DrawerPrimitives";

/**
 * Brand Kit & Global Theme Defaults Drawer (Saved Brand Swatches, Favorite Fonts, Global Palette & SEO).
 */
export function BrandKitDrawer({ ctx }: DrawerProps) {
  const [newSwatch, setNewSwatch] = useState("#0038FF");
  const bk = ctx.doc.brandKit ?? {
    colors: ["#0038FF", "#E6007E", "#00A878", "#FFD100", "#0F172A"],
    fonts: ["plus-jakarta", "manjari"],
    primaryColor: "#0038FF",
    accentColor: "#E6007E",
    containerWidth: 1280,
  };
  const seo = ctx.doc.seo ?? { title: "", description: "", ogImage: "" };

  const patchBrandKit = (patch: Partial<NonNullable<typeof ctx.doc.brandKit>>) => {
    ctx.commit("Update Brand Kit", (d) => ({
      ...d,
      brandKit: {
        ...(d.brandKit ?? { colors: bk.colors, fonts: bk.fonts }),
        ...patch,
      },
    }));
  };

  const patchSeo = (patch: Partial<NonNullable<typeof ctx.doc.seo>>) => {
    ctx.commit(
      "Update SEO Meta",
      (d) => ({
        ...d,
        seo: { ...(d.seo ?? {}), ...patch },
      }),
      "seo_meta"
    );
  };

  return (
    <View className="gap-4">
      <DrawerSectionLabel>Brand Color Swatches</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {bk.colors.map((c) => (
          <View
            key={c}
            className="flex-row items-center gap-1.5 rounded-xl border border-[#262B36] bg-[#0F1115] px-2 py-1.5"
          >
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 6,
                backgroundColor: c,
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.25)",
              }}
            />
            <Text className="text-[11px] font-bold text-[#E5E7EB]">{c}</Text>
            <Pressable
              onPress={() =>
                patchBrandKit({ colors: bk.colors.filter((x) => x !== c) })
              }
              className="ml-1 px-1"
            >
              <Text className="text-[11px] font-black text-[#EF4444]">×</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View className="gap-2 p-3 rounded-xl border border-[#262B36] bg-[#0F1115]">
        <ColorPickerField
          label="Add Brand Swatch"
          value={newSwatch}
          onChange={setNewSwatch}
        />
        <DrawerPillButton
          label={`+ Save ${newSwatch} to Brand Kit`}
          active
          onPress={() => {
            if (!bk.colors.includes(newSwatch)) {
              patchBrandKit({ colors: [...bk.colors, newSwatch].slice(0, 24) });
            }
          }}
        />
      </View>

      <DrawerSectionLabel>Favorite Brand Fonts</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {FONT_ALLOW_LIST.slice(0, 10).map((f) => {
          const fav = bk.fonts.includes(f.id);
          return (
            <DrawerPillButton
              key={f.id}
              label={`${fav ? "★ " : ""}${f.label}`}
              active={fav}
              onPress={() =>
                patchBrandKit({
                  fonts: fav
                    ? bk.fonts.filter((x) => x !== f.id)
                    : [...bk.fonts, f.id].slice(0, 12),
                })
              }
            />
          );
        })}
      </View>

      <DrawerSectionLabel>Global Theme & Container</DrawerSectionLabel>
      <ColorPickerField
        label="Primary Brand Color"
        value={bk.primaryColor ?? "#0038FF"}
        onChange={(primaryColor) => patchBrandKit({ primaryColor })}
      />
      <ColorPickerField
        label="Accent Color"
        value={bk.accentColor ?? "#E6007E"}
        onChange={(accentColor) => patchBrandKit({ accentColor })}
      />
      <DrawerStepper
        label="Desktop Container Max Width"
        value={bk.containerWidth ?? 1280}
        min={768}
        max={1600}
        step={40}
        unit="px"
        onChange={(containerWidth) => patchBrandKit({ containerWidth })}
      />

      <DrawerSectionLabel>SEO & Social Meta Preview</DrawerSectionLabel>
      <View className="gap-2 p-3 rounded-xl border border-[#262B36] bg-[#0F1115]">
        <Text className="text-[10px] font-bold uppercase text-[#94A3B8]">
          Page Meta Title
        </Text>
        <TextInput
          value={seo.title ?? ""}
          onChangeText={(title) => patchSeo({ title })}
          placeholder="Alif 2K26 • Manhaj Art Fiesta"
          placeholderTextColor="#64748B"
          className="px-3 py-2 rounded-lg border border-[#262B36] bg-[#181B22] text-xs font-bold text-[#F8FAFC]"
        />
        <Text className="text-[10px] font-bold uppercase text-[#94A3B8]">
          Meta Description
        </Text>
        <TextInput
          value={seo.description ?? ""}
          onChangeText={(description) => patchSeo({ description })}
          placeholder="Official live results, festival schedule & art showcase."
          placeholderTextColor="#64748B"
          multiline
          className="px-3 py-2 rounded-lg border border-[#262B36] bg-[#181B22] text-xs font-semibold text-[#F8FAFC]"
        />
        {Boolean(seo.title || seo.description) && (
          <View className="mt-1 p-2.5 rounded-lg bg-[#1E293B] border border-[#334155]">
            <Text className="text-[12px] font-bold text-[#60A5FA]" numberOfLines={1}>
              {seo.title || "Site Page Title"}
            </Text>
            <Text className="text-[10px] text-[#34D399]" numberOfLines={1}>
              alif2k26.org
            </Text>
            <Text className="text-[11px] text-[#CBD5E1] mt-0.5" numberOfLines={2}>
              {seo.description || "Page description preview..."}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
