import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import {
  createBlankArtboardSection,
  updateArtboardInDoc,
} from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { isBuiltinPageSlug, slugToPublicHtmlPath } from "@/lib/siteEditor/pages";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

export function PagesManagerDrawer({ ctx }: DrawerProps) {
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const pagesList = useEditorStore((s) => s.pagesList);
  const switchPage = useEditorStore((s) => s.switchPage);
  const createCustomPage = useEditorStore((s) => s.createCustomPage);
  const deleteCustomPage = useEditorStore((s) => s.deleteCustomPage);
  const syncFromGitHub = useEditorStore((s) => s.syncFromGitHub);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (creating) return;
    setCreating(true);
    const created = await createCustomPage(newTitle || "Custom Page");
    setCreating(false);
    if (created) {
      setNewTitle("");
      ctx.onShowToast(`Created page "${created.title || created.slug}"`);
      ctx.closeDrawer(true);
    }
  };

  return (
    <View className="gap-3 pb-2">
      <View className="flex-row items-center justify-between gap-2">
        <DrawerSectionLabel>All Editable Pages ({pagesList.length})</DrawerSectionLabel>
        <DrawerPillButton
          label="Sync from GitHub"
          onPress={() => {
            void syncFromGitHub().then(() => {
              ctx.onShowToast("Synced pages from GitHub");
            });
          }}
        />
      </View>
      <View className="gap-1.5">
        {pagesList.map((pg, idx) => {
          const active = pg.slug === currentSlug;
          const isCustom = !isBuiltinPageSlug(pg.slug);
          const htmlPath = slugToPublicHtmlPath(pg.slug);
          return (
            <View
              key={pg.slug}
              className={`flex-row items-center justify-between rounded-xl border px-3 py-2 ${
                active
                  ? "border-[#FFFFFF] bg-[#FFFFFF]"
                  : "border-[#262626] bg-[#121212]"
              }`}
            >
              <Pressable
                onPress={() => {
                  void switchPage(pg.slug);
                  ctx.closeDrawer(true);
                }}
                className="flex-1 min-h-[36px] justify-center"
              >
                <Text
                  className={`text-xs font-extrabold ${
                    active ? "text-[#000000]" : "text-[#FFFFFF]"
                  }`}
                >
                  {idx + 1}. {pg.title || pg.slug}
                </Text>
                <Text className={`text-[10px] ${active ? "text-[#333333]" : "text-[#A1A1AA]"}`}>
                  {isCustom && !pg.id.startsWith("virtual_") ? `/p/${pg.slug}` : htmlPath}
                  {pg.published_version_id ? " • Published" : ""}
                </Text>
              </Pressable>
              {isCustom && !pg.id.startsWith("virtual_") && (
                <DrawerPillButton
                  label="Delete"
                  danger
                  onPress={() => {
                    if (
                      typeof window === "undefined" ||
                      window.confirm(`Delete custom page "${pg.title || pg.slug}"?`)
                    ) {
                      void deleteCustomPage(pg.id, pg.slug);
                    }
                  }}
                />
              )}
            </View>
          );
        })}
      </View>

      <DrawerSectionLabel>Create New Custom Page</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <TextInput
          value={newTitle}
          onChangeText={setNewTitle}
          placeholder="Page title (e.g. Rules, Sponsors)..."
          placeholderTextColor="#64748B"
          className="flex-1 min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
        />
        <DrawerPillButton
          label={creating ? "..." : "+ Create"}
          active
          onPress={() => void handleCreate()}
        />
      </View>
    </View>
  );
}

export function PageRenameDrawer({ ctx }: DrawerProps) {
  const section = ctx.selectedSection;
  if (!section) return null;

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Section Name</DrawerSectionLabel>
      <TextInput
        value={section.name ?? ""}
        onChangeText={(name) => {
          ctx.commit(
            "Rename section",
            (d) => ({
              ...d,
              sections: d.sections.map((s) =>
                s.id === section.id ? { ...s, name } : s
              ),
            }),
            `rename_${section.id}`
          );
        }}
        placeholder="Section name"
        placeholderTextColor="#9AA3B2"
        className="min-h-[44px] rounded-xl border border-[#262B36] bg-[#0F1115] px-3 text-xs font-bold text-[#E6E9EF]"
      />
    </View>
  );
}

export function PageHeightDrawer({ ctx }: DrawerProps) {
  const section = ctx.selectedSection;
  const artboard = ctx.activeArtboard;
  if (!section || section.kind !== "artboard" || !artboard) {
    return (
      <View className="gap-2">
        <Text className="text-xs text-[#A1A1AA]">
          Convert this built-in section to an editable artboard to customize its height.
        </Text>
        <DrawerPillButton
          label="Make Section Editable"
          active
          onPress={() => {
            ctx.ensureEditableArtboard();
          }}
        />
      </View>
    );
  }

  const presets = [320, 480, 640, 844, 1080];

  return (
    <View className="gap-3">
      <DrawerStepper
        label={`Height (${ctx.breakpoint})`}
        value={artboard.height}
        min={120}
        max={4000}
        step={20}
        unit="px"
        onChange={(height) => {
          ctx.commit(
            "Resize section height",
            (d) =>
              updateArtboardInDoc(d, section.id, ctx.breakpoint, (ab) => ({
                ...ab,
                height,
              })),
            `height_${section.id}`
          );
        }}
      />
      <View>
        <DrawerSectionLabel>Presets</DrawerSectionLabel>
        <View className="flex-row flex-wrap gap-2">
          {presets.map((h) => (
            <DrawerPillButton
              key={h}
              label={`${h}px`}
              active={artboard.height === h}
              onPress={() => {
                ctx.commit("Resize section height", (d) =>
                  updateArtboardInDoc(d, section.id, ctx.breakpoint, (ab) => ({
                    ...ab,
                    height: h,
                  }))
                );
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

export function PageAddPresetDrawer({ ctx }: DrawerProps) {
  const presets = [
    { label: "Transparent Layer", height: 480, bg: "transparent" },
    { label: "Blank Section", height: 640, bg: "#FFFFFF" },
    { label: "Hero Banner", height: 520, bg: "#0F172A" },
    { label: "Tall Poster", height: 844, bg: "#FAF8F5" },
    { label: "Compact Strip", height: 280, bg: "#F1F5F9" },
  ];

  const addSection = (label: string, height: number, bg: string) => {
    const newSec = createBlankArtboardSection(label);
    if (newSec.artboards) {
      newSec.artboards.mobile.height = height;
      newSec.artboards.mobile.background = { color: bg };
      if (newSec.artboards.desktop) {
        newSec.artboards.desktop.height = height;
        newSec.artboards.desktop.background = { color: bg };
      }
    }
    ctx.commit(`Add ${label}`, (d) => ({
      ...d,
      sections: [...d.sections, newSec],
    }));
    ctx.selectSection(newSec.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-2">
      <DrawerSectionLabel>Add Section to Current Page</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((p) => (
          <DrawerPillButton
            key={p.label}
            label={`${p.label} (${p.height}px)`}
            onPress={() => addSection(p.label, p.height, p.bg)}
          />
        ))}
      </View>
    </View>
  );
}
