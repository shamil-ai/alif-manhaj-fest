import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
} from "@/components/editor/tools/drawers/DrawerPrimitives";
import {
  CheckCircle,
  Globe,
  LayersIcon,
  PanelBottom,
  PanelTop,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "@/components/editor/icons";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { FOOTER_GROUP_ID, NAVBAR_GROUP_ID } from "@/lib/siteEditor/chromeGroups";
import {
  FOOTER_PRESETS_META,
  NAVBAR_PRESETS_META,
  applyFooterPresetToDoc,
  applyNavbarPresetToDoc,
  type FooterPresetId,
  type NavbarPresetId,
} from "@/lib/siteEditor/chromePresets";

const ACCENT_SWATCHES = ["#1D4ED8", "#2563EB", "#0F296B", "#0284C7", "#059669", "#7C3AED"];

function NavbarThumbnailPreview({
  id,
  accent,
}: {
  id: NavbarPresetId;
  accent: string;
}) {
  if (id === "raised-tab") {
    return (
      <View className="w-full rounded-lg bg-[#0F172A]/60 p-2 gap-1">
        <View
          className="h-6 rounded-md flex-row items-end px-1.5 gap-1"
          style={{ backgroundColor: accent }}
        >
          <View className="px-1.5 py-1">
            <Text style={{ fontSize: 7, color: "#DBEAFE", fontWeight: "700" }}>Company</Text>
          </View>
          <View className="px-1.5 py-1 bg-white rounded-t-md flex-row items-center gap-0.5">
            <View style={{ width: 4, height: 4, borderRadius: 9, backgroundColor: accent }} />
            <Text style={{ fontSize: 7, color: accent, fontWeight: "900" }}>Menu 01</Text>
          </View>
          <View className="px-1.5 py-1">
            <Text style={{ fontSize: 7, color: "#DBEAFE", fontWeight: "700" }}>Menu 02</Text>
          </View>
        </View>
        <View className="bg-white rounded-full px-1.5 py-0.5 flex-row items-center gap-1 self-center">
          <View className="rounded-full px-1.5 py-0.2" style={{ backgroundColor: accent }}>
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800" }}>submenu01</Text>
          </View>
          <Text style={{ fontSize: 6.5, color: "#475569" }}>sub02</Text>
          <Text style={{ fontSize: 6.5, color: "#475569" }}>sub03</Text>
        </View>
      </View>
    );
  }

  if (id === "curved-arch") {
    return (
      <View className="w-full rounded-lg bg-[#0F172A]/60 p-2 gap-0.5">
        <View
          className="h-6 rounded-t-md flex-row items-end px-1.5 gap-1"
          style={{ backgroundColor: accent }}
        >
          <View className="bg-white rounded-t-full px-2 py-0.5 flex-row items-center gap-0.5">
            <View style={{ width: 4, height: 4, borderRadius: 9, backgroundColor: accent }} />
            <Text style={{ fontSize: 7, color: accent, fontWeight: "900" }}>Company</Text>
          </View>
          <View className="bg-white/25 rounded-t-full px-2 py-0.5">
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "700" }}>Menu 01</Text>
          </View>
          <View className="bg-white/25 rounded-t-full px-2 py-0.5">
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "700" }}>Menu 02</Text>
          </View>
        </View>
        <View className="rounded-full px-2 py-0.5 flex-row gap-2 justify-center" style={{ backgroundColor: "#0F296B" }}>
          <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800", textDecorationLine: "underline" }}>
            sub01
          </Text>
          <Text style={{ fontSize: 6.5, color: "#CBD5E1" }}>sub02</Text>
          <Text style={{ fontSize: 6.5, color: "#CBD5E1" }}>sub03</Text>
        </View>
      </View>
    );
  }

  if (id === "metallic-search") {
    return (
      <View className="w-full rounded-lg bg-[#0F172A]/60 p-2 gap-1">
        <View className="h-6 rounded-md bg-slate-200 flex-row items-center justify-between px-1.5 gap-1">
          <View className="flex-row items-center gap-1">
            <View className="rounded px-1.5 py-0.5 bg-slate-300">
              <Text style={{ fontSize: 6.5, color: "#1E293B", fontWeight: "700" }}>Co</Text>
            </View>
            <View className="rounded px-1.5 py-0.5" style={{ backgroundColor: accent }}>
              <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800" }}>Menu 02</Text>
            </View>
          </View>
          <View className="bg-white rounded-full px-1.5 py-0.5 flex-row items-center gap-0.5 border border-slate-300">
            <Text style={{ fontSize: 6, color: "#64748B" }}>Search</Text>
            <Search size={7} color={accent} />
          </View>
        </View>
        <View className="rounded-md px-2 py-0.5 flex-row gap-1.5 justify-center" style={{ backgroundColor: accent }}>
          <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800" }}>sub01</Text>
          <Text style={{ fontSize: 6.5, color: "#DBEAFE" }}>sub02</Text>
          <Text style={{ fontSize: 6.5, color: "#DBEAFE" }}>sub03</Text>
        </View>
      </View>
    );
  }

  if (id === "minimal-pill") {
    return (
      <View className="w-full rounded-lg bg-[#0F172A]/60 p-2 gap-1">
        <View
          className="h-6 rounded-t-md bg-white flex-row items-center justify-around px-1"
          style={{ borderBottomWidth: 2, borderBottomColor: accent }}
        >
          <Text style={{ fontSize: 6.5, color: "#0F296B", fontWeight: "700" }}>Company</Text>
          <Text style={{ fontSize: 6.5, color: "#0F296B", fontWeight: "700" }}>Menu 01</Text>
          <View className="rounded-full px-1.5 py-0.5" style={{ backgroundColor: "#0F296B" }}>
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800" }}>Menu 03</Text>
          </View>
        </View>
        <View className="rounded-full px-2 py-0.5 self-center flex-row gap-2" style={{ backgroundColor: accent }}>
          <Text style={{ fontSize: 6, color: "#FFF" }}>sub01</Text>
          <Text style={{ fontSize: 6, color: "#FFF", fontWeight: "900" }}>sub02</Text>
          <Text style={{ fontSize: 6, color: "#DBEAFE" }}>sub03</Text>
        </View>
      </View>
    );
  }

  if (id === "mega-sidebar") {
    return (
      <View className="w-full rounded-lg bg-white p-1.5 flex-row gap-1.5 border border-slate-200">
        <View className="w-1/2 gap-0.5">
          <View className="rounded px-1.5 py-0.5" style={{ backgroundColor: accent }}>
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "700" }}>Menu 01</Text>
          </View>
          <View className="rounded px-1.5 py-0.5 flex-row justify-between items-center" style={{ backgroundColor: "#0F296B" }}>
            <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "800" }}>Menu 02</Text>
            <Text style={{ fontSize: 6, color: "#FFF" }}>▶</Text>
          </View>
          <View className="rounded px-1.5 py-0.5 border" style={{ borderColor: accent }}>
            <Text style={{ fontSize: 6, color: accent, fontWeight: "800" }}>About Co</Text>
          </View>
        </View>
        <View className="flex-1 rounded bg-slate-50 p-1 border border-slate-200 justify-center">
          <Text style={{ fontSize: 7, color: "#0F296B", fontWeight: "900" }}>Special event</Text>
          <Text style={{ fontSize: 5.5, color: "#64748B" }}>Featured showcase panel</Text>
        </View>
      </View>
    );
  }

  // ribbon-arrow
  return (
    <View className="w-full rounded-lg bg-[#0F172A]/60 p-2 items-center justify-center">
      <View className="w-full h-6 rounded-md overflow-hidden flex-row border border-slate-300">
        <View className="flex-1 bg-slate-200 items-center justify-center border-r border-slate-300">
          <Text style={{ fontSize: 6.5, color: "#1E293B", fontWeight: "700" }}>Menu 01</Text>
        </View>
        <View className="flex-1 items-center justify-center" style={{ backgroundColor: accent }}>
          <Text style={{ fontSize: 6.5, color: "#FFF", fontWeight: "900" }}>Menu 02 ▼</Text>
        </View>
        <View className="flex-1 bg-slate-200 items-center justify-center">
          <Text style={{ fontSize: 6.5, color: "#1E293B", fontWeight: "700" }}>Menu 03</Text>
        </View>
      </View>
    </View>
  );
}

export function NavbarPresetsDrawer({ ctx }: DrawerProps) {
  const enterGroup = useEditorStore((s) => s.enterGroup);
  const [selectedPreset, setSelectedPreset] = useState<NavbarPresetId>("raised-tab");
  const [brandName, setBrandName] = useState("Company");
  const [accentColor, setAccentColor] = useState("#1D4ED8");
  const [activeTabIndex, setActiveTabIndex] = useState(1);
  const [showSubmenu, setShowSubmenu] = useState(true);

  const applyPreset = (presetId: NavbarPresetId, overrideTabIdx?: number) => {
    setSelectedPreset(presetId);
    let targetSecId = ctx.selectedSection?.id ?? null;
    let firstNavId: string | null = null;
    ctx.commit(`Apply Navbar Preset (${presetId})`, (d) => {
      const res = applyNavbarPresetToDoc(d, targetSecId, presetId, {
        brandName,
        accentColor,
        activeTabIndex: overrideTabIdx ?? activeTabIndex,
        showSubmenu,
      });
      targetSecId = res.sectionId;
      const targetSec = res.doc.sections.find((s) => s.id === res.sectionId);
      const ab = targetSec?.artboards?.[ctx.breakpoint] ?? targetSec?.artboards?.mobile;
      firstNavId = ab?.elements.find((e) => e.groupId === NAVBAR_GROUP_ID)?.id ?? null;
      return res.doc;
    });
    if (targetSecId) ctx.selectSection(targetSecId);
    if (targetSecId && firstNavId) ctx.selectElement(targetSecId, firstNavId);
  };

  return (
    <View className="gap-3 pb-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <PanelTop size={15} color="#FFFFFF" />
          <DrawerSectionLabel>6 Navbar Presets</DrawerSectionLabel>
        </View>
        <Pressable
          onPress={() => enterGroup(NAVBAR_GROUP_ID)}
          className="px-2.5 py-1 rounded-lg bg-[#121212] border border-[#333333] flex-row items-center gap-1"
        >
          <LayersIcon size={12} color="#FFFFFF" />
          <Text className="text-[10px] font-bold text-[#FFFFFF]">Edit Group Layers</Text>
        </Pressable>
      </View>

      <Text className="text-[11px] text-[#9AA3B2]">
        Tap any card below to insert an editable Canvas Navbar Group (works on Mobile & Desktop and syncs to Live Site).
      </Text>

      {/* Quick Config */}
      <View className="rounded-xl border border-[#262B36] bg-[#0F1115] p-2.5 gap-2">
        <View className="flex-row gap-2 items-center">
          <TextInput
            value={brandName}
            onChangeText={setBrandName}
            placeholder="First tab / Brand"
            placeholderTextColor="#64748B"
            className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
          />
          <DrawerPillButton
            label={showSubmenu ? "Submenu: ON" : "Submenu: OFF"}
            icon={SlidersHorizontal}
            active={showSubmenu}
            onPress={() => setShowSubmenu((v) => !v)}
          />
        </View>

        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5">
            {ACCENT_SWATCHES.map((col) => (
              <Pressable
                key={col}
                onPress={() => setAccentColor(col)}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 99,
                  backgroundColor: col,
                  borderWidth: accentColor === col ? 2 : 1,
                  borderColor: accentColor === col ? "#FFFFFF" : "rgba(255,255,255,0.2)",
                }}
              />
            ))}
          </View>
          <View className="flex-row gap-1">
            {[0, 1, 2, 3].map((idx) => (
              <Pressable
                key={idx}
                onPress={() => {
                  setActiveTabIndex(idx);
                  applyPreset(selectedPreset, idx);
                }}
                className={`px-2 py-1 rounded-md border ${
                  activeTabIndex === idx
                    ? "bg-[#FFFFFF] border-[#FFFFFF]"
                    : "bg-[#121212] border-[#262626]"
                }`}
              >
                <Text className={`text-[10px] font-bold ${activeTabIndex === idx ? "text-[#000000]" : "text-white"}`}>T{idx + 1}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>

      {/* 6 Visual Preset Cards */}
      <View className="gap-2.5">
        {NAVBAR_PRESETS_META.map((preset) => {
          const isCur = selectedPreset === preset.id;
          return (
            <Pressable
              key={preset.id}
              onPress={() => applyPreset(preset.id)}
              className={`rounded-2xl border p-2.5 gap-2 ${
                isCur
                  ? "border-[#FFFFFF] bg-[#141414]"
                  : "border-[#262626] bg-[#0A0A0A]"
              }`}
            >
              <NavbarThumbnailPreview id={preset.id} accent={accentColor} />
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 min-w-0">
                  <Text className="text-xs font-extrabold text-white">
                    {preset.title}
                  </Text>
                  <Text className="text-[10px] text-[#A1A1AA]" numberOfLines={2}>
                    {preset.subtitle}
                  </Text>
                </View>
                <View className={`px-2.5 py-1.5 rounded-lg flex-row items-center gap-1 ${isCur ? "bg-[#FFFFFF]" : "bg-[#121212] border border-[#333333]"}`}>
                  {isCur ? (
                    <CheckCircle size={12} color="#000000" />
                  ) : (
                    <Sparkles size={12} color="#FFFFFF" />
                  )}
                  <Text className={`text-[10px] font-extrabold ${isCur ? "text-[#000000]" : "text-white"}`}>
                    {isCur ? "Applied" : "Apply"}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function FooterPresetsDrawer({ ctx }: DrawerProps) {
  const enterGroup = useEditorStore((s) => s.enterGroup);
  const [selectedPreset, setSelectedPreset] = useState<FooterPresetId>("world-map-corporate");
  const [brandLeft, setBrandLeft] = useState("FEST");
  const [brandRight, setBrandRight] = useState("PLATFORM");
  const [hqAddress, setHqAddress] = useState("Campus Cultural Center, Main Block\nKozhikode, Kerala 673001");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [email, setEmail] = useState("hello@myfest.org");
  const [copyrightText, setCopyrightText] = useState("© Copyright 2026 Fest Platform. All Rights Reserved.");
  const [accentColor, setAccentColor] = useState("#1D4ED8");
  const [showWorldMap, setShowWorldMap] = useState(true);
  const [showBadges, setShowBadges] = useState(true);
  const [showCompliance, setShowCompliance] = useState(true);

  const applyFooter = (presetId: FooterPresetId) => {
    setSelectedPreset(presetId);
    let targetSecId = "footer";
    let firstFtrId: string | null = null;
    ctx.commit(`Apply Footer Preset (${presetId})`, (d) => {
      const res = applyFooterPresetToDoc(d, presetId, {
        brandLeft,
        brandRight,
        hqAddress,
        phone,
        email,
        copyrightText,
        accentColor,
        showWorldMap,
        showBadges,
        showCompliance,
      });
      targetSecId = res.sectionId;
      const targetSec = res.doc.sections.find((s) => s.id === res.sectionId);
      const ab = targetSec?.artboards?.[ctx.breakpoint] ?? targetSec?.artboards?.mobile;
      firstFtrId = ab?.elements.find((e) => e.groupId === FOOTER_GROUP_ID)?.id ?? null;
      return res.doc;
    });
    ctx.selectSection(targetSecId);
    if (firstFtrId) ctx.selectElement(targetSecId, firstFtrId);
  };

  return (
    <View className="gap-3 pb-4">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <PanelBottom size={15} color="#FFFFFF" />
          <DrawerSectionLabel>Corporate Footer Presets</DrawerSectionLabel>
        </View>
        <Pressable
          onPress={() => enterGroup(FOOTER_GROUP_ID)}
          className="px-2.5 py-1 rounded-lg bg-[#121212] border border-[#333333] flex-row items-center gap-1"
        >
          <LayersIcon size={12} color="#FFFFFF" />
          <Text className="text-[10px] font-bold text-[#FFFFFF]">Edit Group Layers</Text>
        </Pressable>
      </View>

      {/* Flagship World-Map Card & Variants */}
      <View className="gap-2">
        {FOOTER_PRESETS_META.map((preset) => {
          const isCur = selectedPreset === preset.id;
          return (
            <Pressable
              key={preset.id}
              onPress={() => applyFooter(preset.id)}
              className={`rounded-2xl border p-2.5 gap-2 ${
                isCur
                  ? "border-[#FFFFFF] bg-[#141414]"
                  : "border-[#262626] bg-[#0A0A0A]"
              }`}
            >
              {preset.id === "world-map-corporate" && (
                <View className="w-full rounded-lg bg-[#F7F8FA] p-2 gap-1.5 border border-slate-200">
                  <View className="flex-row justify-between gap-2">
                    <View className="flex-1 gap-0.5">
                      <Text style={{ fontSize: 8, fontWeight: "900", color: accentColor }}>
                        {brandLeft} <Text style={{ color: "#0F172A" }}>{brandRight}</Text>
                      </Text>
                      <Text style={{ fontSize: 6, color: "#64748B" }}>
                        Brand info + 6 circular social badges
                      </Text>
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text style={{ fontSize: 7, fontWeight: "800", color: "#0F172A" }}>
                        Useful Links · Privacy
                      </Text>
                      <Text style={{ fontSize: 6, color: "#64748B" }}>
                        Home, About, Terms, Sitemap
                      </Text>
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text style={{ fontSize: 7, fontWeight: "800", color: "#0F172A" }}>
                        HQ & Contact
                      </Text>
                      <Text style={{ fontSize: 6, color: accentColor }}>
                        Address, Phone, Email
                      </Text>
                    </View>
                  </View>
                  <View className="flex-row justify-between items-center pt-1 border-t border-slate-200">
                    <View className="flex-row items-center gap-1">
                      <Globe size={9} color="#64748B" />
                      <Text style={{ fontSize: 6, fontWeight: "700", color: "#334155" }}>
                        7 Editable Award Badges
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <View className="px-1 py-0.2 rounded bg-emerald-600">
                        <Text style={{ fontSize: 5.5, color: "#FFF", fontWeight: "900" }}>DMCA</Text>
                      </View>
                      <View className="px-1 py-0.2 rounded" style={{ backgroundColor: accentColor }}>
                        <Text style={{ fontSize: 5.5, color: "#FFF", fontWeight: "900" }}>VERIFIED</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1 min-w-0">
                  <Text className="text-xs font-extrabold text-white">{preset.title}</Text>
                  <Text className="text-[10px] text-[#A1A1AA]" numberOfLines={2}>
                    {preset.subtitle}
                  </Text>
                </View>
                <View className={`px-2.5 py-1.5 rounded-lg flex-row items-center gap-1 ${isCur ? "bg-[#FFFFFF]" : "bg-[#121212] border border-[#333333]"}`}>
                  {isCur ? (
                    <CheckCircle size={12} color="#000000" />
                  ) : (
                    <Sparkles size={12} color="#FFFFFF" />
                  )}
                  <Text className={`text-[10px] font-extrabold ${isCur ? "text-[#000000]" : "text-white"}`}>
                    {isCur ? "Applied" : "Apply"}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Customization Controls */}
      <View className="rounded-xl border border-[#262B36] bg-[#0F1115] p-2.5 gap-2">
        <DrawerSectionLabel>Customize World-Map Footer Details</DrawerSectionLabel>
        <View className="flex-row gap-2">
          <TextInput
            value={brandLeft}
            onChangeText={setBrandLeft}
            placeholder="Brand Left"
            placeholderTextColor="#64748B"
            className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
          />
          <TextInput
            value={brandRight}
            onChangeText={setBrandRight}
            placeholder="Brand Right"
            placeholderTextColor="#64748B"
            className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
          />
        </View>
        <TextInput
          value={hqAddress}
          onChangeText={setHqAddress}
          placeholder="Headquarters / Campus Address"
          placeholderTextColor="#64748B"
          className="min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
        />
        <View className="flex-row gap-2">
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Phone"
            placeholderTextColor="#64748B"
            className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
          />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#64748B"
            className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
          />
        </View>
        <TextInput
          value={copyrightText}
          onChangeText={setCopyrightText}
          placeholder="Copyright text"
          placeholderTextColor="#64748B"
          className="min-h-[36px] rounded-lg border border-[#262B36] bg-[#14171F] px-2.5 text-xs font-bold text-white"
        />
        <View className="flex-row flex-wrap gap-1.5">
          <DrawerPillButton
            label={showWorldMap ? "World Map: ON" : "World Map: OFF"}
            icon={Globe}
            active={showWorldMap}
            onPress={() => setShowWorldMap((v) => !v)}
          />
          <DrawerPillButton
            label={showBadges ? "7 Badges: ON" : "7 Badges: OFF"}
            icon={Sparkles}
            active={showBadges}
            onPress={() => setShowBadges((v) => !v)}
          />
          <DrawerPillButton
            label={showCompliance ? "DMCA Pills: ON" : "DMCA Pills: OFF"}
            icon={ShieldCheck}
            active={showCompliance}
            onPress={() => setShowCompliance((v) => !v)}
          />
        </View>
        <View className="flex-row items-center justify-between pt-1">
          <View className="flex-row items-center gap-1.5">
            {ACCENT_SWATCHES.map((col) => (
              <Pressable
                key={col}
                onPress={() => setAccentColor(col)}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: 99,
                  backgroundColor: col,
                  borderWidth: accentColor === col ? 2 : 1,
                  borderColor: accentColor === col ? "#FFFFFF" : "rgba(255,255,255,0.2)",
                }}
              />
            ))}
          </View>
          <Pressable
            onPress={() => applyFooter(selectedPreset)}
            className="px-3 py-2 rounded-xl bg-[#FFFFFF] flex-row items-center gap-1.5"
          >
            <CheckCircle size={13} color="#000000" />
            <Text className="text-xs font-extrabold text-[#000000]">
              Update Footer Group
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
