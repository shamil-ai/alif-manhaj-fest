import React, { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  applyFooterToHtml,
  applyNavbarToHtml,
  parseHtmlFooter,
  parseHtmlNavbar,
  type HtmlFooterModel,
  type HtmlNavbarModel,
} from "@/lib/siteEditor/htmlBridge";
import {
  BUILTIN_SITE_PAGES,
  getPublicHtmlFilename,
  slugToPublicHtmlPath,
} from "@/lib/siteEditor/pages";
import {
  pullGitHubPageForEditor,
  syncEditorStateToDevCode,
} from "@/lib/siteEditor/siteContentSync";
import {
  ChevronDown,
  ChevronUp,
  Plus,
  SpinningLoader,
  Trash2,
  X,
} from "@/components/editor/icons";

export function HtmlNavFooterDrawer({
  visible,
  initialRegion = "navbar",
  onClose,
  onShowToast,
}: {
  visible: boolean;
  initialRegion?: "navbar" | "footer";
  onClose: () => void;
  onShowToast: (msg: string) => void;
}) {
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const commitHtml = useEditorStore((s) => s.commitHtml);

  const [region, setRegion] = useState<"navbar" | "footer">(initialRegion);
  const [navModel, setNavModel] = useState<HtmlNavbarModel>(() =>
    parseHtmlNavbar(htmlContent)
  );
  const [footerModel, setFooterModel] = useState<HtmlFooterModel>(() =>
    parseHtmlFooter(htmlContent)
  );
  const [applyingAll, setApplyingAll] = useState(false);

  useEffect(() => {
    setRegion(initialRegion);
  }, [initialRegion]);

  useEffect(() => {
    if (!visible || !htmlContent) return;
    setNavModel(parseHtmlNavbar(htmlContent));
    setFooterModel(parseHtmlFooter(htmlContent));
  }, [visible, htmlContent, currentSlug]);

  if (!visible) return null;

  const commitNavbar = (next: HtmlNavbarModel, label = "Edit Navbar") => {
    setNavModel(next);
    const activeHref = getPublicHtmlFilename(currentSlug);
    const updatedHtml = applyNavbarToHtml(
      useEditorStore.getState().htmlContent,
      next,
      activeHref
    );
    commitHtml(label, updatedHtml, undefined, `html-nav-${currentSlug}`);
  };

  const commitFooter = (next: HtmlFooterModel, label = "Edit Footer") => {
    setFooterModel(next);
    const updatedHtml = applyFooterToHtml(
      useEditorStore.getState().htmlContent,
      next
    );
    commitHtml(label, updatedHtml, undefined, `html-footer-${currentSlug}`);
  };

  const handleApplyToAllPages = async () => {
    if (applyingAll) return;
    setApplyingAll(true);
    let updatedCount = 0;
    try {
      const targets = BUILTIN_SITE_PAGES;
      for (const pg of targets) {
        const activeHref = pg.htmlFile;
        let pageHtml: string | undefined;
        if (pg.slug === currentSlug) {
          pageHtml = useEditorStore.getState().htmlContent;
        } else {
          const pulled = await pullGitHubPageForEditor(pg.slug);
          if (pulled.ok && pulled.html) {
            pageHtml = pulled.html;
          }
        }
        if (!pageHtml) continue;
        let nextHtml = applyNavbarToHtml(pageHtml, navModel, activeHref);
        nextHtml = applyFooterToHtml(nextHtml, footerModel);

        if (pg.slug === currentSlug) {
          commitHtml("Apply Nav & Footer to page", nextHtml);
        }
        await syncEditorStateToDevCode(
          pg.slug,
          { schema: 1, sections: [] },
          undefined,
          { htmlContent: nextHtml, baseHtml: pageHtml }
        );
        updatedCount += 1;
      }
      onShowToast(`Applied Navbar & Footer to ${updatedCount} pages`);
    } catch (err) {
      onShowToast(
        err instanceof Error ? err.message : "Failed applying across pages"
      );
    } finally {
      setApplyingAll(false);
    }
  };

  return (
    <View
      style={{
        backgroundColor: "#0A0A0A",
        borderTopWidth: 1,
        borderTopColor: "#262626",
        maxHeight: 380,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between px-3 py-2 border-b border-[#262626] gap-2">
        <View className="flex-row items-center gap-1.5">
          {(["navbar", "footer"] as const).map((r) => {
            const active = region === r;
            return (
              <Pressable
                key={r}
                onPress={() => setRegion(r)}
                style={{
                  paddingHorizontal: 10,
                  height: 30,
                  borderRadius: 8,
                  backgroundColor: active ? "#FFFFFF" : "#18181B",
                  borderWidth: 1,
                  borderColor: active ? "#FFFFFF" : "#333333",
                }}
                className="items-center justify-center"
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "800",
                    color: active ? "#000000" : "#FFFFFF",
                  }}
                >
                  {r === "navbar" ? "Navbar" : "Footer"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="flex-row items-center gap-1.5">
          <Pressable
            onPress={() => void handleApplyToAllPages()}
            disabled={applyingAll}
            style={{
              height: 30,
              paddingHorizontal: 10,
              borderRadius: 8,
              backgroundColor: "#0038FF",
            }}
            className="flex-row items-center gap-1 justify-center"
          >
            {applyingAll && <SpinningLoader size={11} color="#FFFFFF" />}
            <Text className="text-[10px] font-extrabold text-white">
              {applyingAll ? "Applying..." : "Apply to All Pages"}
            </Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            className="min-h-[30px] px-2.5 rounded-lg bg-[#FFFFFF] flex-row items-center gap-1 justify-center"
          >
            <X size={12} color="#000000" />
            <Text className="text-[10px] font-extrabold text-[#000000]">Done</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={{ maxHeight: 325 }}
        contentContainerStyle={{ padding: 12, gap: 12 }}
        keyboardShouldPersistTaps="handled"
      >
        {region === "navbar" ? (
          <>
            <View className="flex-row gap-2">
              <View className="flex-1 gap-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Brand Text
                </Text>
                <TextInput
                  value={navModel.brandText}
                  onChangeText={(val) =>
                    commitNavbar({ ...navModel, brandText: val }, "Edit Navbar brand")
                  }
                  placeholder="Alif 2k26"
                  placeholderTextColor="#64748B"
                  style={{
                    minHeight: 36,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    color: "#FFFFFF",
                    paddingHorizontal: 10,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                />
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Brand URL
                </Text>
                <TextInput
                  value={navModel.brandHref}
                  onChangeText={(val) =>
                    commitNavbar({ ...navModel, brandHref: val }, "Edit Brand link")
                  }
                  placeholder="index.html"
                  placeholderTextColor="#64748B"
                  autoCapitalize="none"
                  style={{
                    minHeight: 36,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    color: "#FFFFFF",
                    paddingHorizontal: 10,
                    fontSize: 12,
                  }}
                />
              </View>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                Navbar Links ({navModel.links.length})
              </Text>
              <Pressable
                onPress={() =>
                  commitNavbar(
                    {
                      ...navModel,
                      links: [
                        ...navModel.links,
                        { label: "New Link", href: "programs.html" },
                      ],
                    },
                    "Add Navbar link"
                  )
                }
                className="min-h-[28px] px-2.5 rounded-lg bg-[#10B981] flex-row items-center gap-1"
              >
                <Plus size={12} color="#000000" />
                <Text className="text-[10px] font-extrabold text-[#000000]">
                  Add Link
                </Text>
              </Pressable>
            </View>

            <View className="gap-2">
              {navModel.links.map((link, idx) => (
                <View
                  key={`nav-${idx}`}
                  className="flex-row items-center gap-1.5 p-2 rounded-xl border border-[#262626] bg-[#121212]"
                >
                  <TextInput
                    value={link.label}
                    onChangeText={(val) => {
                      const next = [...navModel.links];
                      next[idx] = { ...next[idx], label: val };
                      commitNavbar({ ...navModel, links: next }, "Rename Nav link");
                    }}
                    placeholder="Label"
                    placeholderTextColor="#64748B"
                    style={{
                      flex: 1,
                      minHeight: 32,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#0A0A0A",
                      color: "#FFFFFF",
                      paddingHorizontal: 8,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  />
                  <TextInput
                    value={link.href}
                    onChangeText={(val) => {
                      const next = [...navModel.links];
                      next[idx] = { ...next[idx], href: val };
                      commitNavbar({ ...navModel, links: next }, "Edit Nav URL");
                    }}
                    placeholder="page.html"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    style={{
                      flex: 1,
                      minHeight: 32,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#0A0A0A",
                      color: "#38BDF8",
                      paddingHorizontal: 8,
                      fontSize: 11,
                    }}
                  />
                  <Pressable
                    disabled={idx === 0}
                    onPress={() => {
                      if (idx === 0) return;
                      const next = [...navModel.links];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      commitNavbar({ ...navModel, links: next }, "Reorder Nav link");
                    }}
                    style={{ opacity: idx === 0 ? 0.35 : 1 }}
                    className="p-1.5 rounded-lg bg-[#18181B]"
                  >
                    <ChevronUp size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    disabled={idx === navModel.links.length - 1}
                    onPress={() => {
                      if (idx >= navModel.links.length - 1) return;
                      const next = [...navModel.links];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      commitNavbar({ ...navModel, links: next }, "Reorder Nav link");
                    }}
                    style={{ opacity: idx === navModel.links.length - 1 ? 0.35 : 1 }}
                    className="p-1.5 rounded-lg bg-[#18181B]"
                  >
                    <ChevronDown size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const next = navModel.links.filter((_, i) => i !== idx);
                      commitNavbar({ ...navModel, links: next }, "Remove Nav link");
                    }}
                    className="p-1.5 rounded-lg bg-[#2A1215]"
                  >
                    <Trash2 size={13} color="#FCA5A5" />
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        ) : (
          <>
            <View className="gap-2">
              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Organization Heading
                </Text>
                <TextInput
                  value={footerModel.orgName}
                  onChangeText={(val) =>
                    commitFooter({ ...footerModel, orgName: val }, "Edit Footer heading")
                  }
                  style={{
                    minHeight: 36,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    color: "#FFFFFF",
                    paddingHorizontal: 10,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                />
              </View>

              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Campus Address
                </Text>
                <TextInput
                  value={footerModel.address}
                  onChangeText={(val) =>
                    commitFooter({ ...footerModel, address: val }, "Edit Footer address")
                  }
                  style={{
                    minHeight: 36,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    color: "#FFFFFF",
                    paddingHorizontal: 10,
                    fontSize: 12,
                  }}
                />
              </View>

              <View className="flex-row gap-2">
                <View className="flex-1 gap-1">
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                    Phone
                  </Text>
                  <TextInput
                    value={footerModel.phone}
                    onChangeText={(val) =>
                      commitFooter({ ...footerModel, phone: val }, "Edit Footer phone")
                    }
                    style={{
                      minHeight: 36,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      paddingHorizontal: 10,
                      fontSize: 12,
                    }}
                  />
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                    Email
                  </Text>
                  <TextInput
                    value={footerModel.email}
                    onChangeText={(val) =>
                      commitFooter({ ...footerModel, email: val }, "Edit Footer email")
                    }
                    autoCapitalize="none"
                    style={{
                      minHeight: 36,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#121212",
                      color: "#FFFFFF",
                      paddingHorizontal: 10,
                      fontSize: 12,
                    }}
                  />
                </View>
              </View>

              <View className="gap-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                  Copyright Notice
                </Text>
                <TextInput
                  value={footerModel.copyright}
                  onChangeText={(val) =>
                    commitFooter(
                      { ...footerModel, copyright: val },
                      "Edit Footer copyright"
                    )
                  }
                  style={{
                    minHeight: 36,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    color: "#FFFFFF",
                    paddingHorizontal: 10,
                    fontSize: 12,
                  }}
                />
              </View>
            </View>

            <View className="flex-row items-center justify-between pt-1">
              <Text className="text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA]">
                Footer Navigation Links ({footerModel.links.length})
              </Text>
              <Pressable
                onPress={() =>
                  commitFooter(
                    {
                      ...footerModel,
                      links: [
                        ...footerModel.links,
                        { label: "New Link", href: "index.html" },
                      ],
                    },
                    "Add Footer link"
                  )
                }
                className="min-h-[28px] px-2.5 rounded-lg bg-[#14B8A6] flex-row items-center gap-1"
              >
                <Plus size={12} color="#000000" />
                <Text className="text-[10px] font-extrabold text-[#000000]">
                  Add Link
                </Text>
              </Pressable>
            </View>

            <View className="gap-2">
              {footerModel.links.map((link, idx) => (
                <View
                  key={`foot-${idx}`}
                  className="flex-row items-center gap-1.5 p-2 rounded-xl border border-[#262626] bg-[#121212]"
                >
                  <TextInput
                    value={link.label}
                    onChangeText={(val) => {
                      const next = [...footerModel.links];
                      next[idx] = { ...next[idx], label: val };
                      commitFooter(
                        { ...footerModel, links: next },
                        "Rename Footer link"
                      );
                    }}
                    placeholder="Label"
                    placeholderTextColor="#64748B"
                    style={{
                      flex: 1,
                      minHeight: 32,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#0A0A0A",
                      color: "#FFFFFF",
                      paddingHorizontal: 8,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  />
                  <TextInput
                    value={link.href}
                    onChangeText={(val) => {
                      const next = [...footerModel.links];
                      next[idx] = { ...next[idx], href: val };
                      commitFooter(
                        { ...footerModel, links: next },
                        "Edit Footer URL"
                      );
                    }}
                    placeholder="page.html"
                    placeholderTextColor="#64748B"
                    autoCapitalize="none"
                    style={{
                      flex: 1,
                      minHeight: 32,
                      borderRadius: 7,
                      borderWidth: 1,
                      borderColor: "#262626",
                      backgroundColor: "#0A0A0A",
                      color: "#38BDF8",
                      paddingHorizontal: 8,
                      fontSize: 11,
                    }}
                  />
                  <Pressable
                    disabled={idx === 0}
                    onPress={() => {
                      if (idx === 0) return;
                      const next = [...footerModel.links];
                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                      commitFooter(
                        { ...footerModel, links: next },
                        "Reorder Footer link"
                      );
                    }}
                    style={{ opacity: idx === 0 ? 0.35 : 1 }}
                    className="p-1.5 rounded-lg bg-[#18181B]"
                  >
                    <ChevronUp size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    disabled={idx === footerModel.links.length - 1}
                    onPress={() => {
                      if (idx >= footerModel.links.length - 1) return;
                      const next = [...footerModel.links];
                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                      commitFooter(
                        { ...footerModel, links: next },
                        "Reorder Footer link"
                      );
                    }}
                    style={{ opacity: idx === footerModel.links.length - 1 ? 0.35 : 1 }}
                    className="p-1.5 rounded-lg bg-[#18181B]"
                  >
                    <ChevronDown size={13} color="#FFFFFF" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const next = footerModel.links.filter((_, i) => i !== idx);
                      commitFooter(
                        { ...footerModel, links: next },
                        "Remove Footer link"
                      );
                    }}
                    className="p-1.5 rounded-lg bg-[#2A1215]"
                  >
                    <Trash2 size={13} color="#FCA5A5" />
                  </Pressable>
                </View>
              ))}
            </View>
          </>
        )}
        <Text className="text-[10px] text-[#71717A] pb-1">
          Edits update the active HTML page immediately (`{slugToPublicHtmlPath(currentSlug)}`). Use Apply to All Pages to sync Navbar &amp; Footer across every public HTML file.
        </Text>
      </ScrollView>
    </View>
  );
}
