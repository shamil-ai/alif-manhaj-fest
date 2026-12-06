import React, { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  createBlankArtboardSection,
  createDefaultElement,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { makeEditorId, useEditorStore } from "@/components/editor/useEditorStore";
import { makeDefaultProStyle } from "@/lib/siteEditor/elementIcons";
import { BUILTIN_SITE_PAGES } from "@/lib/siteEditor/pages";
import type { ProStyleConfig, SiteElement } from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import {
  DrawerPillButton,
  DrawerSectionLabel,
} from "@/components/editor/tools/drawers/DrawerPrimitives";

function addElementPairToSection(
  mobileEls: SiteElement[],
  desktopEls: SiteElement[],
  name: string,
  heightM = 460,
  heightD = 420,
  bg = "#FFFFFF"
) {
  const sec = createBlankArtboardSection(name);
  if (sec.artboards) {
    sec.artboards.mobile.height = heightM;
    sec.artboards.mobile.background = { color: bg };
    sec.artboards.mobile.elements = mobileEls;
    if (sec.artboards.desktop) {
      sec.artboards.desktop.height = heightD;
      sec.artboards.desktop.background = { color: bg };
      sec.artboards.desktop.elements = desktopEls;
    }
  }
  return sec;
}

/**
 * WordPress/Elementor Section & Column Presets Builder (+ Add Section).
 */
export function SectionPresetsDrawer({ ctx }: DrawerProps) {
  const makeSection = (presetId: string) => {
    const id1 = makeEditorId("el");
    const id2 = makeEditorId("el");
    const id3 = makeEditorId("el");
    const id4 = makeEditorId("el");

    if (presetId === "cols-2" || presetId === "cols-3" || presetId === "cols-4") {
      const cols = presetId === "cols-2" ? 2 : presetId === "cols-3" ? 3 : 4;
      const makeColCards = (wCanvas: number): SiteElement[] => {
        const pad = wCanvas >= 768 ? 48 : 16;
        const gap = wCanvas >= 768 ? 20 : 10;
        const count = wCanvas >= 768 ? cols : Math.min(2, cols);
        const colW = Math.floor((wCanvas - pad * 2 - gap * (count - 1)) / count);
        return Array.from({ length: cols }).map((_, idx) => {
          const row = Math.floor(idx / count);
          const col = idx % count;
          const colors = ["#0038FF", "#E6007E", "#00A878", "#FF5500"];
          const icons = ["sparkles", "award", "calendar", "compass"];
          return {
            id: makeEditorId("el"),
            kind: "smart",
            name: `Column Card ${idx + 1}`,
            x: pad + col * (colW + gap),
            y: 36 + row * 170,
            w: colW,
            h: 150,
            rotation: 0,
            opacity: 1,
            z: idx + 1,
            locked: false,
            hidden: false,
            proStyle: makeDefaultProStyle({
              icon: {
                name: icons[idx % icons.length],
                position: "top",
                size: 20,
                color: colors[idx % colors.length],
                badgeBg: "rgba(59,130,246,0.12)",
              },
            }),
            props: sanitizeElementProps("smart", {
              type: "icon-box",
              label: `Feature ${idx + 1}`,
              subtitle: "Tap to edit card title & icon",
              color: colors[idx % colors.length],
              backgroundColor: "#FFFFFF",
              borderColor: colors[idx % colors.length],
              radius: 20,
            }),
          };
        });
      };
      const sec = addElementPairToSection(
        makeColCards(390),
        makeColCards(1280),
        `${cols}-Column Grid`,
        cols > 2 ? 380 : 240,
        240,
        "#F8FAFC"
      );
      ctx.commit(`Add ${cols}-column layout`, (d) => ({
        ...d,
        sections: [...d.sections, sec],
      }));
      ctx.selectSection(sec.id);
      ctx.closeDrawer(true);
      return;
    }

    if (presetId === "hero-banner") {
      const build = (w: number): SiteElement[] => {
        const cx = Math.round(w / 2);
        const bw = w >= 768 ? 720 : 340;
        return [
          {
            id: id1,
            kind: "text",
            name: "Hero Title",
            x: cx - Math.round(bw / 2),
            y: 72,
            w: bw,
            h: 64,
            rotation: 0,
            opacity: 1,
            z: 2,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("text", {
              text: "Celebrate Culture & Art",
              fontSize: w >= 768 ? 46 : 30,
              fontWeight: "900",
              color: "#FFFFFF",
              align: "center",
            }),
          },
          {
            id: id2,
            kind: "text",
            name: "Hero Subtitle",
            x: cx - Math.round(bw / 2),
            y: 148,
            w: bw,
            h: 48,
            rotation: 0,
            opacity: 0.92,
            z: 3,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("text", {
              text: "Experience stages, literary battles & live scores.",
              fontSize: w >= 768 ? 18 : 14,
              fontWeight: "600",
              color: "#E2E8F0",
              align: "center",
            }),
          },
          {
            id: id3,
            kind: "smart",
            name: "Hero CTA",
            x: cx - 105,
            y: 222,
            w: 210,
            h: 48,
            rotation: 0,
            opacity: 1,
            z: 4,
            locked: false,
            hidden: false,
            proStyle: makeDefaultProStyle({
              bgColor: "#0038FF",
              borderColor: "#38BDF8",
              borderWidth: 1,
              icon: { name: "medal", position: "left", size: 16, color: "#FFFFFF" },
            }),
            props: sanitizeElementProps("smart", {
              type: "cta-button",
              label: "View Results",
              href: "/results",
              variant: "filled",
              fillColor: "#0038FF",
              textColor: "#FFFFFF",
              radius: 22,
              fontSize: 15,
            }),
          },
        ];
      };
      const sec = addElementPairToSection(build(390), build(1280), "Hero Banner", 330, 340, "#0F172A");
      ctx.commit("Add Hero Banner", (d) => ({ ...d, sections: [...d.sections, sec] }));
      ctx.selectSection(sec.id);
      ctx.closeDrawer(true);
      return;
    }

    if (presetId === "faq") {
      const build = (w: number): SiteElement[] => [
        {
          id: id1,
          kind: "smart",
          name: "FAQ Accordion",
          x: w >= 768 ? 180 : 16,
          y: 24,
          w: w >= 768 ? 920 : 358,
          h: 290,
          rotation: 0,
          opacity: 1,
          z: 2,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("smart", {
            type: "accordion",
            color: "#0038FF",
            backgroundColor: "#FFFFFF",
            borderColor: "#E2E8F0",
            radius: 18,
            accordionItems: [
              {
                question: "How do participants check their chest card & results?",
                answer: "Use the Find Me directory or Live Results section from the top menu.",
              },
              {
                question: "Where are stage schedules updated?",
                answer: "All stage times & venues sync automatically in the Schedule Hub.",
              },
              {
                question: "Can judges score directly from tablets?",
                answer: "Yes — open the Judge Portal using your assigned token.",
              },
            ],
          }),
        },
      ];
      const sec = addElementPairToSection(build(390), build(1280), "FAQ Accordion", 340, 340, "#F8FAFC");
      ctx.commit("Add FAQ Accordion section", (d) => ({ ...d, sections: [...d.sections, sec] }));
      ctx.selectSection(sec.id);
      ctx.closeDrawer(true);
      return;
    }

    if (presetId === "gallery") {
      const build = (w: number): SiteElement[] => [
        {
          id: id1,
          kind: "smart",
          name: "Photo Carousel",
          x: w >= 768 ? 140 : 16,
          y: 24,
          w: w >= 768 ? 1000 : 358,
          h: 280,
          rotation: 0,
          opacity: 1,
          z: 2,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("smart", {
            type: "carousel",
            radius: 22,
            slides: [
              { title: "Grand Stage Finale", caption: "Main Auditorium", bgColor: "#0038FF" },
              { title: "Literary & Art Exhibition", caption: "Pavilion Hall", bgColor: "#E6007E" },
              { title: "Prize Distribution", caption: "Center Lawn", bgColor: "#00A878" },
            ],
          }),
        },
      ];
      const sec = addElementPairToSection(build(390), build(1280), "Photo Carousel Gallery", 330, 330, "#FFFFFF");
      ctx.commit("Add Photo Gallery section", (d) => ({ ...d, sections: [...d.sections, sec] }));
      ctx.selectSection(sec.id);
      ctx.closeDrawer(true);
      return;
    }

    // Default structured presets: Image + Text Split, Schedule/Table, CTA Banner, Contact & Map
    const buildPreset = (w: number): SiteElement[] => {
      const isD = w >= 768;
      if (presetId === "split") {
        return [
          {
            id: id1,
            kind: "smart",
            name: "Visual Glass Frame",
            x: isD ? 80 : 16,
            y: 30,
            w: isD ? 520 : 358,
            h: isD ? 260 : 180,
            rotation: 0,
            opacity: 1,
            z: 2,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("smart", {
              type: "glass-card",
              label: "Festival Showcase",
              subtitle: "Replace with featured photo or highlight",
              color: "#0038FF",
              radius: 24,
            }),
          },
          {
            id: id2,
            kind: "text",
            name: "Split Heading",
            x: isD ? 640 : 16,
            y: isD ? 56 : 230,
            w: isD ? 520 : 358,
            h: 48,
            rotation: 0,
            opacity: 1,
            z: 3,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("text", {
              text: "Discover Our Creative Categories",
              fontSize: isD ? 30 : 22,
              fontWeight: "900",
              color: "#0F172A",
            }),
          },
          {
            id: id3,
            kind: "smart",
            name: "Split Action CTA",
            x: isD ? 640 : 16,
            y: isD ? 180 : 292,
            w: 190,
            h: 46,
            rotation: 0,
            opacity: 1,
            z: 4,
            locked: false,
            hidden: false,
            proStyle: makeDefaultProStyle({
              bgColor: "#E6007E",
              borderColor: "#E6007E",
              icon: { name: "list-checks", position: "left", size: 15, color: "#FFFFFF" },
            }),
            props: sanitizeElementProps("smart", {
              type: "cta-button",
              label: "Browse Programs",
              href: "/programs",
              fillColor: "#E6007E",
              textColor: "#FFFFFF",
              radius: 20,
            }),
          },
        ];
      }

      if (presetId === "cta-banner") {
        return [
          {
            id: id1,
            kind: "shape",
            name: "Banner Backdrop",
            x: isD ? 80 : 16,
            y: 24,
            w: isD ? 1120 : 358,
            h: 180,
            rotation: 0,
            opacity: 1,
            z: 1,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("shape", {
              shape: "rect",
              fill: "#0038FF",
              radius: 26,
            }),
          },
          {
            id: id2,
            kind: "text",
            name: "Banner Headline",
            x: isD ? 120 : 32,
            y: 54,
            w: isD ? 680 : 326,
            h: 46,
            rotation: 0,
            opacity: 1,
            z: 2,
            locked: false,
            hidden: false,
            props: sanitizeElementProps("text", {
              text: "Ready to Explore Live Scores?",
              fontSize: isD ? 30 : 20,
              fontWeight: "900",
              color: "#FFFFFF",
            }),
          },
          {
            id: id3,
            kind: "smart",
            name: "Banner CTA",
            x: isD ? 920 : 32,
            y: isD ? 86 : 126,
            w: 200,
            h: 48,
            rotation: 0,
            opacity: 1,
            z: 3,
            locked: false,
            hidden: false,
            proStyle: makeDefaultProStyle({
              bgColor: "#FFD100",
              borderColor: "#FFD100",
              icon: { name: "trophy", position: "left", size: 16, color: "#0F172A" },
            }),
            props: sanitizeElementProps("smart", {
              type: "cta-button",
              label: "Open Scoreboard",
              href: "/leaderboard",
              fillColor: "#FFD100",
              textColor: "#0F172A",
              radius: 22,
            }),
          },
        ];
      }

      // Schedule / Table or Contact & Map
      return [
        {
          id: id1,
          kind: "smart",
          name: presetId === "contact" ? "Venue & Map Card" : "Schedule Block",
          x: isD ? 80 : 16,
          y: 28,
          w: isD ? 540 : 358,
          h: 220,
          rotation: 0,
          opacity: 1,
          z: 2,
          locked: false,
          hidden: false,
          proStyle: makeDefaultProStyle({
            icon: {
              name: presetId === "contact" ? "map-pin" : "calendar",
              position: "top",
              size: 20,
              color: presetId === "contact" ? "#FF5500" : "#00A878",
              badgeBg: "rgba(0,168,120,0.12)",
            },
          }),
          props: sanitizeElementProps("smart", {
            type: "icon-box",
            label: presetId === "contact" ? "Contact & Festival Venue" : "Stage Schedule & Slots",
            subtitle:
              presetId === "contact"
                ? "Tap below to open WhatsApp or Google Maps"
                : "Morning, Afternoon & Evening Cultural Sessions",
            color: presetId === "contact" ? "#FF5500" : "#00A878",
            backgroundColor: "#FFFFFF",
            radius: 22,
          }),
        },
        {
          id: id4,
          kind: "smart",
          name: presetId === "contact" ? "Interactive Map" : "Stage Countdown",
          x: isD ? 660 : 16,
          y: isD ? 28 : 264,
          w: isD ? 540 : 358,
          h: 220,
          rotation: 0,
          opacity: 1,
          z: 3,
          locked: false,
          hidden: false,
          props: sanitizeElementProps("smart", {
            type: presetId === "contact" ? "embed" : "countdown-unit",
            label: presetId === "contact" ? "Campus Map Embed" : "Next Stage",
            embedUrl: "https://www.openstreetmap.org/export/embed.html?bbox=75.7,11.2,75.85,11.35&layer=mapnik",
            color: "#0038FF",
            radius: 22,
          }),
        },
      ];
    };

    const labelMap: Record<string, string> = {
      split: "Image + Text Split",
      schedule: "Schedule / Table",
      "cta-banner": "CTA Banner",
      contact: "Contact & Map Block",
    };
    const hM = presetId === "cta-banner" ? 230 : presetId === "split" ? 370 : 510;
    const hD = presetId === "cta-banner" ? 230 : 320;
    const sec = addElementPairToSection(
      buildPreset(390),
      buildPreset(1280),
      labelMap[presetId] ?? "Section",
      hM,
      hD,
      "#FFFDF7"
    );
    ctx.commit(`Add ${labelMap[presetId] ?? "Section"}`, (d) => ({
      ...d,
      sections: [...d.sections, sec],
    }));
    ctx.selectSection(sec.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Elementor Columns & Grid</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton label="2 Columns" onPress={() => makeSection("cols-2")} />
        <DrawerPillButton label="3 Columns" onPress={() => makeSection("cols-3")} />
        <DrawerPillButton label="4 Columns" onPress={() => makeSection("cols-4")} />
      </View>

      <DrawerSectionLabel>8 Ready-Made Section Presets</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton label="Hero Banner" onPress={() => makeSection("hero-banner")} />
        <DrawerPillButton label="Feature Cards Grid" onPress={() => makeSection("cols-3")} />
        <DrawerPillButton label="Image + Text Split" onPress={() => makeSection("split")} />
        <DrawerPillButton label="Photo Gallery" onPress={() => makeSection("gallery")} />
        <DrawerPillButton label="Schedule / Table" onPress={() => makeSection("schedule")} />
        <DrawerPillButton label="FAQ Accordion" onPress={() => makeSection("faq")} />
        <DrawerPillButton label="CTA Banner" onPress={() => makeSection("cta-banner")} />
        <DrawerPillButton label="Contact & Map" onPress={() => makeSection("contact")} />
      </View>
    </View>
  );
}

/**
 * Insertable Website Widgets (Button, Icon Box, Glass Card, Carousel, Accordion, Divider, Countdown, Marquee, Embed).
 */
export function WidgetsDrawer({ ctx }: DrawerProps) {
  const resolved = ctx.ensureEditableArtboard();
  const sec = resolved?.section;
  const ab = resolved?.artboard;
  if (!sec || !ab) return null;

  const insertWidget = (kind: string) => {
    const cx = Math.round(ab.width / 2);
    const cy = Math.round(ab.height / 2);
    const maxZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    let el: SiteElement;

    if (kind === "cta-button" || kind === "countdown-unit") {
      el = createDefaultElement(kind, ab);
    } else if (kind === "marquee") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Marquee Ticker",
        x: 16,
        y: Math.max(20, cy - 22),
        w: Math.max(260, ab.width - 32),
        h: 44,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "marquee",
          backgroundColor: "#0038FF",
          color: "#FFFFFF",
          speed: 24,
          items: ["DER ZENIX", "LO GLIFIX", "AL COGNIX", "EL CLARIX", "LA COSMIX"],
        }),
      };
    } else if (kind === "icon-box") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Icon Box",
        x: Math.max(16, cx - 140),
        y: Math.max(20, cy - 75),
        w: 280,
        h: 150,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        proStyle: makeDefaultProStyle({
          icon: {
            name: "sparkles",
            position: "top",
            size: 20,
            color: "#0038FF",
            badgeBg: "rgba(0,56,255,0.12)",
          },
        }),
        props: sanitizeElementProps("smart", {
          type: "icon-box",
          label: "Icon Feature Box",
          subtitle: "Edit icon, colors & click actions in inspector",
          color: "#0038FF",
          backgroundColor: "#FFFFFF",
          radius: 22,
        }),
      };
    } else if (kind === "glass-card") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Glass Card",
        x: Math.max(16, cx - 150),
        y: Math.max(20, cy - 90),
        w: 300,
        h: 180,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        fx: {
          glass: {
            enabled: true,
            blur: 18,
            transparency: 24,
            bevelShine: 70,
            glareAngle: 135,
            glareIntensity: 45,
            refraction: 0,
            prismEdge: 30,
            tintColor: "#E0F2FE",
            causticShadow: 35,
          },
        },
        props: sanitizeElementProps("smart", {
          type: "glass-card",
          label: "Frosted Glass Card",
          subtitle: "Isolated glass blur & crisp specular edge",
          color: "#0F172A",
          radius: 24,
        }),
      };
    } else if (kind === "carousel") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Image Carousel",
        x: Math.max(16, cx - 165),
        y: Math.max(20, cy - 110),
        w: 330,
        h: 220,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "carousel",
          radius: 22,
          slides: [
            { title: "Festival Highlight 1", caption: "Stage A", bgColor: "#0038FF" },
            { title: "Festival Highlight 2", caption: "Fine Arts", bgColor: "#E6007E" },
            { title: "Festival Highlight 3", caption: "Grand Finale", bgColor: "#00A878" },
          ],
        }),
      };
    } else if (kind === "accordion") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Accordion / FAQ",
        x: Math.max(16, cx - 165),
        y: Math.max(20, cy - 110),
        w: 330,
        h: 220,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "accordion",
          color: "#0038FF",
          backgroundColor: "#FFFFFF",
          radius: 18,
          accordionItems: [
            { question: "Event Rules & Eligibility", answer: "Open to all registered house teams." },
            { question: "Judging Criteria", answer: "Scored blind by code letter on 100-point rubric." },
          ],
        }),
      };
    } else if (kind === "divider") {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Divider / Spacer",
        x: 24,
        y: Math.max(20, cy - 12),
        w: Math.max(200, ab.width - 48),
        h: 24,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "divider",
          color: "#CBD5E1",
          dividerStyle: "solid",
          dividerThickness: 2,
        }),
      };
    } else {
      el = {
        id: makeEditorId("el"),
        kind: "smart",
        name: "Video / Map Embed",
        x: Math.max(16, cx - 165),
        y: Math.max(20, cy - 105),
        w: 330,
        h: 210,
        rotation: 0,
        opacity: 1,
        z: maxZ,
        locked: false,
        hidden: false,
        props: sanitizeElementProps("smart", {
          type: "embed",
          label: "Map / Media Embed",
          embedUrl: "https://www.openstreetmap.org/export/embed.html?bbox=75.7,11.2,75.85,11.35&layer=mapnik",
          radius: 20,
        }),
      };
    }

    ctx.commit(`Insert ${el.name}`, (d) =>
      updateArtboardInDoc(d, sec.id, ctx.breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, el],
      }))
    );
    ctx.selectElement(sec.id, el.id);
    ctx.closeDrawer(true);
  };

  return (
    <View className="gap-2.5">
      <DrawerSectionLabel>Elementor Website Widgets</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton label="Button CTA" onPress={() => insertWidget("cta-button")} />
        <DrawerPillButton label="Icon Box" onPress={() => insertWidget("icon-box")} />
        <DrawerPillButton label="Glass Card" onPress={() => insertWidget("glass-card")} />
        <DrawerPillButton label="Image Carousel" onPress={() => insertWidget("carousel")} />
        <DrawerPillButton label="Accordion / Tabs" onPress={() => insertWidget("accordion")} />
        <DrawerPillButton label="Divider / Spacer" onPress={() => insertWidget("divider")} />
        <DrawerPillButton label="Countdown Timer" onPress={() => insertWidget("countdown-unit")} />
        <DrawerPillButton label="Marquee Ticker" onPress={() => insertWidget("marquee")} />
        <DrawerPillButton label="Video / Map Embed" onPress={() => insertWidget("embed")} />
      </View>
    </View>
  );
}

/**
 * Click & Link Actions Drawer for any selected element.
 */
export function ClickActionsDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const [urlDraft, setUrlDraft] = useState(
    () => el?.proStyle?.link?.url ?? String(el?.props.href ?? "/results")
  );
  const [popupTitle, setPopupTitle] = useState(
    () => el?.proStyle?.link?.popupTitle ?? "Quick Info"
  );
  const [popupBody, setPopupBody] = useState(
    () => el?.proStyle?.link?.popupBody ?? "Add details displayed when visitors tap this element."
  );

  if (!el || !sec) {
    return (
      <Text className="text-xs text-[#9AA3B2]">
        Select any element on the canvas to attach click actions (page link, WhatsApp, Call, Scroll, or Popup).
      </Text>
    );
  }

  const curAction = el.proStyle?.link?.actionType ?? "internal";

  const applyAction = (
    actionType: NonNullable<ProStyleConfig["link"]>["actionType"],
    urlVal = urlDraft,
    openInNewTab = actionType === "external"
  ) => {
    ctx.commit(`Set click action (${actionType})`, (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
        ...cur,
        proStyle: {
          ...(cur.proStyle ?? makeDefaultProStyle()),
          link: {
            url: urlVal.trim(),
            openInNewTab,
            actionType,
            popupTitle: actionType === "popup" ? popupTitle : cur.proStyle?.link?.popupTitle,
            popupBody: actionType === "popup" ? popupBody : cur.proStyle?.link?.popupBody,
          },
        },
        ...(cur.kind === "smart"
          ? { props: { ...cur.props, href: urlVal.trim() } }
          : {}),
      }))
    );
    ctx.onShowToast("Updated click action");
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Click Action Type</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-1.5">
        {(
          [
            { id: "internal", label: "Internal Page" },
            { id: "external", label: "External URL" },
            { id: "whatsapp", label: "WhatsApp" },
            { id: "phone", label: "Phone Call" },
            { id: "email", label: "Email" },
            { id: "scroll", label: "Scroll Section" },
            { id: "popup", label: "Open Popup" },
          ] as const
        ).map((a) => (
          <DrawerPillButton
            key={a.id}
            label={a.label}
            active={curAction === a.id}
            onPress={() => {
              let nextUrl = urlDraft;
              if (a.id === "internal" && !nextUrl.startsWith("/")) nextUrl = "/results";
              if (a.id === "whatsapp" && !nextUrl.includes("wa.me")) nextUrl = "https://wa.me/";
              if (a.id === "phone" && !nextUrl.startsWith("tel:")) nextUrl = "tel:+910000000000";
              if (a.id === "email" && !nextUrl.startsWith("mailto:")) nextUrl = "mailto:hello@example.com";
              if (a.id === "scroll" && !nextUrl.startsWith("#")) nextUrl = `#${sec.id}`;
              if (a.id === "popup") nextUrl = "#popup";
              setUrlDraft(nextUrl);
              applyAction(a.id, nextUrl);
            }}
          />
        ))}
      </View>

      {curAction === "internal" && (
        <View className="flex-row flex-wrap gap-1.5">
          {BUILTIN_SITE_PAGES.map((pg) => (
            <DrawerPillButton
              key={pg.slug}
              label={pg.title}
              active={urlDraft === pg.route}
              onPress={() => {
                setUrlDraft(pg.route);
                applyAction("internal", pg.route, false);
              }}
            />
          ))}
        </View>
      )}

      {curAction === "popup" ? (
        <View className="gap-2">
          <TextInput
            value={popupTitle}
            onChangeText={setPopupTitle}
            placeholder="Popup Title"
            placeholderTextColor="#64748B"
            className="px-3 py-2 rounded-xl border border-[#262B36] bg-[#0F1115] text-xs font-bold text-[#F8FAFC]"
          />
          <TextInput
            value={popupBody}
            onChangeText={setPopupBody}
            placeholder="Popup message displayed when tapped..."
            placeholderTextColor="#64748B"
            multiline
            className="px-3 py-2 rounded-xl border border-[#262B36] bg-[#0F1115] text-xs font-semibold text-[#F8FAFC]"
          />
          <DrawerPillButton
            label="Save Popup Action"
            active
            onPress={() => applyAction("popup", "#popup", false)}
          />
        </View>
      ) : (
        <View className="flex-row items-center gap-2">
          <TextInput
            value={urlDraft}
            onChangeText={setUrlDraft}
            placeholder="/results or https://..."
            placeholderTextColor="#64748B"
            className="flex-1 px-3 py-2 rounded-xl border border-[#262B36] bg-[#0F1115] text-xs font-bold text-[#F8FAFC]"
          />
          <DrawerPillButton
            label="Apply"
            active
            onPress={() => applyAction(curAction, urlDraft)}
          />
        </View>
      )}
    </View>
  );
}

/**
 * Responsive Breakpoint Preview Drawer (Mobile 390px / Tablet 768px / Desktop 1280px).
 */
export function ResponsiveViewDrawer({ ctx }: DrawerProps) {
  const previewViewport = useEditorStore((s) => s.previewViewport);
  const setPreviewViewport = useEditorStore((s) => s.setPreviewViewport);
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;

  const visM = el?.proStyle?.visibility?.mobile !== false;
  const visD = el?.proStyle?.visibility?.desktop !== false;

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Viewport Scaling Preview</DrawerSectionLabel>
      <View className="flex-row gap-2">
        <DrawerPillButton
          label="Mobile (390px)"
          active={previewViewport === "mobile"}
          onPress={() => setPreviewViewport("mobile")}
        />
        <DrawerPillButton
          label="Tablet (768px)"
          active={previewViewport === "tablet"}
          onPress={() => setPreviewViewport("tablet")}
        />
        <DrawerPillButton
          label="Desktop (1280px)"
          active={previewViewport === "desktop"}
          onPress={() => setPreviewViewport("desktop")}
        />
      </View>

      {el && sec && (
        <>
          <DrawerSectionLabel>Element Visibility per Breakpoint</DrawerSectionLabel>
          <View className="flex-row gap-2">
            <DrawerPillButton
              label={visM ? "Mobile: Visible" : "Mobile: Hidden"}
              active={visM}
              onPress={() =>
                ctx.commit("Toggle mobile visibility", (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
                    const base = cur.proStyle ?? makeDefaultProStyle();
                    return {
                      ...cur,
                      proStyle: {
                        ...base,
                        visibility: { ...base.visibility, mobile: !visM },
                      },
                    };
                  })
                )
              }
            />
            <DrawerPillButton
              label={visD ? "Desktop: Visible" : "Desktop: Hidden"}
              active={visD}
              onPress={() =>
                ctx.commit("Toggle desktop visibility", (d) =>
                  updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
                    const base = cur.proStyle ?? makeDefaultProStyle();
                    return {
                      ...cur,
                      proStyle: {
                        ...base,
                        visibility: { ...base.visibility, desktop: !visD },
                      },
                    };
                  })
                )
              }
            />
          </View>
        </>
      )}
    </View>
  );
}
