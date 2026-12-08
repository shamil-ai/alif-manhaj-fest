import type { HomeDataContextValue } from "@/components/home/HomeDataContext";
import {
  classifyViewportBreakpoint,
  getCanonicalArtboardWidth,
} from "@/components/editor/responsiveDevices";
import { makeEditorId, type EditorBreakpoint } from "@/components/editor/useEditorStore";
import { convertBuiltinSection } from "@/lib/siteEditor/convert";
import type {
  Artboard,
  ResponsiveBreakpointKey,
  ResponsiveElementOverride,
  SiteDocument,
  SiteElement,
  SiteSection,
} from "@/lib/siteEditor/types";
import { sanitizeElementProps } from "@/lib/siteEditor/validate";
import {
  getContextualIconAndColor,
  makeDefaultProStyle,
} from "@/lib/siteEditor/elementIcons";

export function getActiveArtboard(
  section: SiteSection | undefined,
  breakpoint: EditorBreakpoint
): Artboard | undefined {
  if (!section || section.kind !== "artboard" || !section.artboards) {
    return undefined;
  }
  if (breakpoint === "desktop") {
    return section.artboards.desktop ?? section.artboards.tablet ?? section.artboards.mobile;
  }
  if (breakpoint === "tablet") {
    return section.artboards.tablet ?? section.artboards.desktop ?? section.artboards.mobile;
  }
  return section.artboards.mobile;
}

export function getEditableBreakpointKey(
  section: SiteSection | undefined,
  breakpoint: EditorBreakpoint
): ResponsiveBreakpointKey {
  if (!section || section.kind !== "artboard" || !section.artboards) {
    return "mobile";
  }
  if (breakpoint === "desktop") {
    return section.artboards.desktop ? "desktop" : "mobile";
  }
  if (breakpoint === "tablet") {
    return section.artboards.tablet
      ? "tablet"
      : section.artboards.desktop
      ? "desktop"
      : "mobile";
  }
  return "mobile";
}

function buildElementOverrideSnapshot(
  el: SiteElement
): ResponsiveElementOverride {
  const ov: ResponsiveElementOverride = {
    x: el.x,
    y: el.y,
    w: el.w,
    h: el.h,
    rotation: el.rotation,
    opacity: el.opacity,
    hidden: el.hidden,
  };
  if (typeof el.props?.fontSize === "number" && Number.isFinite(el.props.fontSize)) {
    ov.fontSize = el.props.fontSize;
  }
  if (typeof el.props?.color === "string" && el.props.color.startsWith("#")) {
    ov.color = el.props.color;
  }
  return ov;
}

export function cloneAndScaleArtboard(
  source: Artboard,
  targetWidth: number
): Artboard {
  const cloned = JSON.parse(JSON.stringify(source)) as Artboard;
  const srcW = Math.max(1, cloned.width);
  const dstW = Math.max(240, Math.round(targetWidth));
  if (Math.abs(srcW - dstW) <= 1) {
    return cloned;
  }
  const sx = dstW / srcW;
  const sy = Math.min(1.4, Math.max(0.7, Math.sqrt(sx)));
  const fontFactor = Math.min(1.35, Math.max(0.78, Math.sqrt(sx)));

  const scaledEls = cloned.elements.map((el) => {
    const nextX = Math.round(el.x * sx);
    const nextW = Math.max(12, Math.round(el.w * sx));
    const nextY = Math.max(0, Math.round(el.y * sy));
    const nextH = Math.max(10, Math.round(el.h * sy));
    let nextProps = el.props;
    if (
      (el.kind === "text" || el.kind === "smart") &&
      typeof el.props?.fontSize === "number" &&
      Number.isFinite(el.props.fontSize)
    ) {
      nextProps = {
        ...el.props,
        fontSize: Math.min(400, Math.max(8, Math.round(el.props.fontSize * fontFactor))),
      };
    }
    return withSyncedPct(
      { ...el, x: nextX, y: nextY, w: nextW, h: nextH, props: nextProps },
      dstW,
      Math.max(120, Math.round(cloned.height * sy))
    );
  });

  const maxBottom = scaledEls.reduce((m, e) => Math.max(m, e.y + e.h), 0);
  const nextHeight = Math.max(
    Math.round(cloned.height * sy),
    Math.round(maxBottom + 16),
    120
  );

  return {
    ...cloned,
    width: dstW,
    height: nextHeight,
    elements: scaledEls.map((e) => withSyncedPct(e, dstW, nextHeight)),
  };
}

export function ensureConcreteBreakpointArtboard(
  sec: SiteSection,
  breakpoint: EditorBreakpoint
): SiteSection {
  if (sec.kind !== "artboard" || !sec.artboards) return sec;
  if (sec.artboards[breakpoint]) return sec;

  const source =
    breakpoint === "tablet"
      ? sec.artboards.desktop ?? sec.artboards.mobile
      : sec.artboards.mobile;
  const created = cloneAndScaleArtboard(
    source,
    getCanonicalArtboardWidth(breakpoint)
  );
  return {
    ...sec,
    artboards: {
      ...sec.artboards,
      [breakpoint]: created,
    },
  };
}

export function updateArtboardInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  updater: (ab: Artboard) => Artboard
): SiteDocument {
  return {
    ...doc,
    sections: doc.sections.map((sec) => {
      if (sec.id !== sectionId || sec.kind !== "artboard" || !sec.artboards) {
        return sec;
      }
      const concrete = ensureConcreteBreakpointArtboard(sec, breakpoint);
      const current = concrete.artboards?.[breakpoint];
      if (!current || !concrete.artboards) return sec;
      const updatedAb = updater(current);
      return {
        ...concrete,
        artboards: {
          ...concrete.artboards,
          [breakpoint]: updatedAb,
        },
        responsiveOverrides: {
          ...(concrete.responsiveOverrides ?? {}),
          [breakpoint]: { width: updatedAb.width, height: updatedAb.height },
        },
      };
    }),
  };
}

function syncSiblingArtboardFromEdit(
  sibAb: Artboard,
  prevActive: Artboard | undefined,
  nextActive: Artboard,
  activeBp: ResponsiveBreakpointKey
): Artboard {
  const srcW = Math.max(1, nextActive.width);
  const dstW = Math.max(1, sibAb.width);
  const sx = dstW / srcW;
  const sy = Math.min(1.4, Math.max(0.7, Math.sqrt(sx)));
  const fontFactor = Math.min(1.35, Math.max(0.78, Math.sqrt(sx)));

  const prevById = new Map((prevActive?.elements ?? []).map((e) => [e.id, e]));
  const sibById = new Map(sibAb.elements.map((e) => [e.id, e]));

  const nextSibElements: SiteElement[] = [];

  for (const nextEl of nextActive.elements) {
    const prevEl = prevById.get(nextEl.id);
    const existingSib = sibById.get(nextEl.id);

    const activeOverride = buildElementOverrideSnapshot(nextEl);
    const mergedOverrides = {
      ...(existingSib?.responsiveOverrides ?? {}),
      ...(nextEl.responsiveOverrides ?? {}),
      [activeBp]: activeOverride,
    };

    if (!existingSib) {
      // Newly added element -> clone & scale into sibling artboard
      const nextProps: Record<string, unknown> = { ...nextEl.props };
      if (
        (nextEl.kind === "text" || nextEl.kind === "smart") &&
        typeof nextEl.props?.fontSize === "number" &&
        Number.isFinite(nextEl.props.fontSize)
      ) {
        nextProps.fontSize = Math.min(
          400,
          Math.max(8, Math.round(nextEl.props.fontSize * fontFactor))
        );
      }
      nextSibElements.push(
        withSyncedPct(
          {
            ...JSON.parse(JSON.stringify(nextEl)),
            x: Math.round(nextEl.x * sx),
            y: Math.max(0, Math.round(nextEl.y * sy)),
            w: Math.max(12, Math.round(nextEl.w * sx)),
            h: Math.max(10, Math.round(nextEl.h * sy)),
            props: nextProps,
            responsiveOverrides: mergedOverrides,
          },
          dstW,
          sibAb.height
        )
      );
      continue;
    }

    if (prevEl && prevEl === nextEl) {
      nextSibElements.push({
        ...existingSib,
        responsiveOverrides: mergedOverrides,
      });
      continue;
    }

    // Propagate position/size deltas & content/style changes proportionally
    const dx = prevEl ? nextEl.x - prevEl.x : 0;
    const dy = prevEl ? nextEl.y - prevEl.y : 0;
    const dw = prevEl ? nextEl.w - prevEl.w : 0;
    const dh = prevEl ? nextEl.h - prevEl.h : 0;

    const syncedX =
      dx !== 0 ? Math.round(existingSib.x + dx * sx) : existingSib.x;
    const syncedY =
      dy !== 0 ? Math.max(0, Math.round(existingSib.y + dy * sy)) : existingSib.y;
    const syncedW =
      dw !== 0 ? Math.max(12, Math.round(existingSib.w + dw * sx)) : existingSib.w;
    const syncedH =
      dh !== 0 ? Math.max(10, Math.round(existingSib.h + dh * sy)) : existingSib.h;

    const syncedProps: Record<string, unknown> = { ...nextEl.props };
    if (
      typeof prevEl?.props?.fontSize === "number" &&
      typeof nextEl.props?.fontSize === "number" &&
      typeof existingSib.props?.fontSize === "number"
    ) {
      if (nextEl.props.fontSize === prevEl.props.fontSize) {
        syncedProps.fontSize = existingSib.props.fontSize;
      } else {
        const fsRatio = nextEl.props.fontSize / Math.max(6, prevEl.props.fontSize);
        syncedProps.fontSize = Math.min(
          400,
          Math.max(6, Math.round(existingSib.props.fontSize * fsRatio))
        );
      }
    }

    nextSibElements.push(
      withSyncedPct(
        {
          ...existingSib,
          kind: nextEl.kind,
          name: nextEl.name,
          x: syncedX,
          y: syncedY,
          w: syncedW,
          h: syncedH,
          rotation: nextEl.rotation,
          opacity: nextEl.opacity,
          z: nextEl.z,
          locked: nextEl.locked,
          hidden: nextEl.hidden,
          groupId: nextEl.groupId,
          layout: nextEl.layout,
          typography: nextEl.typography,
          proStyle: nextEl.proStyle,
          anim: nextEl.anim,
          fx: nextEl.fx,
          props: syncedProps,
          responsiveOverrides: mergedOverrides,
        },
        dstW,
        sibAb.height
      )
    );
  }

  let nextSibHeight = sibAb.height;
  if (prevActive && nextActive.height !== prevActive.height) {
    nextSibHeight = Math.max(
      120,
      Math.round(sibAb.height + (nextActive.height - prevActive.height) * sy)
    );
  }
  const maxBottom = nextSibElements.reduce((m, e) => Math.max(m, e.y + e.h), 0);
  if (maxBottom > nextSibHeight) {
    nextSibHeight = Math.round(maxBottom + 16);
  }

  const bgChanged = prevActive?.background !== nextActive.background;
  const groupsChanged = prevActive?.groups !== nextActive.groups;

  return {
    ...sibAb,
    height: nextSibHeight,
    background: bgChanged ? nextActive.background : sibAb.background,
    groups: groupsChanged ? nextActive.groups : sibAb.groups,
    elements: nextSibElements.map((e) => withSyncedPct(e, dstW, nextSibHeight)),
  };
}

/**
 * Synchronizes active breakpoint changes to sibling breakpoints when Auto-Sync is ON,
 * or isolates them cleanly & records `responsiveOverrides` when Auto-Sync is OFF.
 */
export function reconcileResponsiveDoc(
  prevDoc: SiteDocument,
  nextDoc: SiteDocument,
  activeBp: EditorBreakpoint,
  syncEnabled: boolean
): SiteDocument {
  if (nextDoc === prevDoc) return nextDoc;
  const prevBySec = new Map(prevDoc.sections.map((s) => [s.id, s]));
  let mutated = false;

  const nextSections = nextDoc.sections.map((nextSec) => {
    if (nextSec.kind !== "artboard" || !nextSec.artboards) return nextSec;
    const prevSec = prevBySec.get(nextSec.id);
    const prevActive = prevSec?.artboards?.[activeBp];
    const nextActive = nextSec.artboards[activeBp];
    if (!nextActive || prevActive === nextActive) return nextSec;

    // Attach breakpoint override metadata onto active artboard elements cleanly
    const nextActiveStamped: Artboard = {
      ...nextActive,
      elements: nextActive.elements.map((el) => ({
        ...el,
        responsiveOverrides: {
          ...(el.responsiveOverrides ?? {}),
          [activeBp]: buildElementOverrideSnapshot(el),
        },
      })),
    };

    const nextArtboards: NonNullable<SiteSection["artboards"]> = {
      ...nextSec.artboards,
      [activeBp]: nextActiveStamped,
    };

    if (syncEnabled) {
      const siblingKeys: ResponsiveBreakpointKey[] = (
        ["mobile", "tablet", "desktop"] as const
      ).filter((k) => {
        if (k === activeBp) return false;
        if (k === "mobile" || k === "desktop") return true;
        return Boolean(nextSec.artboards?.[k]);
      });

      for (const sibKey of siblingKeys) {
        const existingSib =
          nextSec.artboards[sibKey] ??
          cloneAndScaleArtboard(
            nextActiveStamped,
            getCanonicalArtboardWidth(sibKey)
          );
        nextArtboards[sibKey] = syncSiblingArtboardFromEdit(
          existingSib,
          prevActive,
          nextActiveStamped,
          activeBp
        );
      }
    }

    mutated = true;
    return {
      ...nextSec,
      artboards: nextArtboards,
      responsiveOverrides: {
        ...(nextSec.responsiveOverrides ?? {}),
        [activeBp]: { width: nextActiveStamped.width, height: nextActiveStamped.height },
      },
    };
  });

  if (!mutated) return nextDoc;
  return {
    ...nextDoc,
    sections: nextSections,
  };
}

export function copyBreakpointLayoutInDoc(
  doc: SiteDocument,
  fromBp: EditorBreakpoint,
  toBp: EditorBreakpoint
): SiteDocument {
  if (fromBp === toBp) return doc;
  const targetWidth = getCanonicalArtboardWidth(toBp);
  return {
    ...doc,
    sections: doc.sections.map((sec) => {
      if (sec.kind !== "artboard" || !sec.artboards) return sec;
      const srcAb = getActiveArtboard(sec, fromBp);
      if (!srcAb) return sec;
      const copied = cloneAndScaleArtboard(srcAb, targetWidth);
      const nextOverrides = { ...(sec.responsiveOverrides ?? {}) };
      delete nextOverrides[toBp];
      return {
        ...sec,
        artboards: {
          ...sec.artboards,
          [toBp]: copied,
        },
        ...(Object.keys(nextOverrides).length > 0
          ? { responsiveOverrides: nextOverrides }
          : { responsiveOverrides: undefined }),
      };
    }),
  };
}

export function resetBreakpointLayoutInDoc(
  doc: SiteDocument,
  targetBp: EditorBreakpoint
): SiteDocument {
  const sourceBp: EditorBreakpoint =
    targetBp === "mobile" ? "desktop" : "mobile";
  return copyBreakpointLayoutInDoc(doc, sourceBp, targetBp);
}

export { classifyViewportBreakpoint, getCanonicalArtboardWidth };

export function withSyncedPct(
  el: SiteElement,
  artboardWidth: number,
  artboardHeight: number
): SiteElement {
  const aw = Math.max(1, artboardWidth);
  const ah = Math.max(1, artboardHeight);
  return {
    ...el,
    pct: {
      x: Math.round((el.x / aw) * 1000) / 10,
      y: Math.round((el.y / ah) * 1000) / 10,
      w: Math.round((el.w / aw) * 1000) / 10,
      h: Math.round((el.h / ah) * 1000) / 10,
    },
    aspectRatio:
      el.aspectRatio ?? Math.round((el.w / Math.max(1, el.h)) * 1000) / 1000,
  };
}

export function updateElementInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  elementId: string,
  updater: (el: SiteElement) => SiteElement
): SiteDocument {
  return updateArtboardInDoc(doc, sectionId, breakpoint, (ab) => ({
    ...ab,
    elements: ab.elements.map((el) =>
      el.id === elementId ? withSyncedPct(updater(el), ab.width, ab.height) : el
    ),
  }));
}

export function createBlankArtboardSection(name = "Blank Section"): SiteSection {
  return {
    id: makeEditorId("sec"),
    name,
    visible: true,
    kind: "artboard",
    artboards: {
      mobile: {
        width: 390,
        height: 480,
        background: { color: "#FFFFFF" },
        elements: [],
      },
      desktop: {
        width: 1280,
        height: 520,
        background: { color: "#FFFFFF" },
        elements: [],
      },
    },
  };
}

export function cloneElementWithOffset(
  el: SiteElement,
  nextZ: number,
  offset = 16
): SiteElement {
  return {
    ...el,
    id: makeEditorId("el"),
    name: `${el.name} Copy`,
    x: Math.round(el.x + offset),
    y: Math.round(el.y + offset),
    z: nextZ,
    props: sanitizeElementProps(el.kind, { ...el.props }),
  };
}

export function cloneSectionWithFreshIds(original: SiteSection): SiteSection {
  const copy = JSON.parse(JSON.stringify(original)) as SiteSection;
  copy.id = makeEditorId("sec");
  copy.name = `${original.name} Copy`;
  if (copy.kind === "artboard" && copy.artboards) {
    copy.artboards.mobile.elements = copy.artboards.mobile.elements.map((el) => ({
      ...el,
      id: makeEditorId("el"),
    }));
    if (copy.artboards.desktop) {
      copy.artboards.desktop.elements = copy.artboards.desktop.elements.map((el) => ({
        ...el,
        id: makeEditorId("el"),
      }));
    }
  }
  return copy;
}

export function duplicateSectionInDoc(
  doc: SiteDocument,
  sectionId: string
): SiteDocument {
  const idx = doc.sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return doc;
  const copy = cloneSectionWithFreshIds(doc.sections[idx]);
  const nextSections = [...doc.sections];
  nextSections.splice(idx + 1, 0, copy);
  return { ...doc, sections: nextSections };
}

/**
 * Ensures there is an editable artboard section available: if the target section is
 * a built-in section, converts it in-place; if missing, picks the first section or
 * creates a blank artboard section.
 */
export function resolveOrConvertEditableSection(
  doc: SiteDocument,
  preferredSectionId: string | null,
  homeData?: HomeDataContextValue
): { doc: SiteDocument; section: SiteSection; converted: boolean } {
  let target = doc.sections.find((s) => s.id === preferredSectionId);
  if (!target) {
    target = doc.sections[0];
  }
  if (!target) {
    const blank = createBlankArtboardSection("Page Section");
    return {
      doc: { ...doc, sections: [...doc.sections, blank] },
      section: blank,
      converted: true,
    };
  }
  if (target.kind === "artboard" && target.artboards) {
    return { doc, section: target, converted: false };
  }
  if (target.kind === "builtin" && homeData) {
    const convertedSec = convertBuiltinSection(target, homeData);
    if (convertedSec.kind === "artboard" && convertedSec.artboards) {
      return {
        doc: {
          ...doc,
          sections: doc.sections.map((s) =>
            s.id === target!.id ? convertedSec : s
          ),
        },
        section: convertedSec,
        converted: true,
      };
    }
  }
  const existingAb = doc.sections.find(
    (s) => s.kind === "artboard" && s.artboards
  );
  if (existingAb) {
    return { doc, section: existingAb, converted: false };
  }
  const blank = createBlankArtboardSection("Custom Layer");
  return {
    doc: { ...doc, sections: [...doc.sections, blank] },
    section: blank,
    converted: true,
  };
}

export function deleteSectionFromDoc(
  doc: SiteDocument,
  sectionId: string
): SiteDocument {
  return {
    ...doc,
    sections: doc.sections.filter((s) => s.id !== sectionId),
  };
}

export function moveSectionInDoc(
  doc: SiteDocument,
  sectionId: string,
  direction: "up" | "down"
): SiteDocument {
  const idx = doc.sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return doc;
  if (direction === "up" && idx === 0) return doc;
  if (direction === "down" && idx === doc.sections.length - 1) return doc;

  const nextSections = [...doc.sections];
  const targetIdx = direction === "up" ? idx - 1 : idx + 1;
  const [removed] = nextSections.splice(idx, 1);
  nextSections.splice(targetIdx, 0, removed);
  return { ...doc, sections: nextSections };
}

export function createDefaultElement(
  preset:
    | "text"
    | "heading"
    | "subheading"
    | "body"
    | "caption"
    | "rect"
    | "ellipse"
    | "line"
    | "cta-button"
    | "stat-counter"
    | "countdown-unit"
    | "live-status"
    | "event-date"
    | "event-venue",
  artboard: Artboard
): SiteElement {
  const maxZ = artboard.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
  const baseCx = Math.round(artboard.width / 2);
  const baseCy = Math.round(artboard.height / 2);
  const staggerIdx =
    artboard.elements.filter(
      (e) =>
        Math.abs(e.x + e.w / 2 - baseCx) < 40 &&
        Math.abs(e.y + e.h / 2 - baseCy) < 120
    ).length % 5;
  const cx = baseCx + staggerIdx * 10;
  const cy = Math.min(
    Math.max(60, artboard.height - 60),
    baseCy + staggerIdx * 28
  );

  if (
    preset === "text" ||
    preset === "heading" ||
    preset === "subheading" ||
    preset === "body" ||
    preset === "caption"
  ) {
    const w = Math.min(300, Math.round(artboard.width * 0.78));
    const cfg =
      preset === "heading"
        ? { text: "Festival Heading", fontSize: 32, fontWeight: "900", tag: "h2", h: 52 }
        : preset === "subheading"
        ? { text: "Section Subheading", fontSize: 22, fontWeight: "800", tag: "h3", h: 40 }
        : preset === "caption"
        ? { text: "CAPTION LABEL", fontSize: 12, fontWeight: "800", tag: "p", h: 28 }
        : { text: "Tap to edit text", fontSize: 16, fontWeight: "600", tag: "p", h: 44 };
    return {
      id: makeEditorId("el"),
      kind: "text",
      name: preset === "text" ? "Text" : preset[0].toUpperCase() + preset.slice(1),
      x: Math.round(cx - w / 2),
      y: Math.round(cy - cfg.h / 2),
      w,
      h: cfg.h,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("text", {
        text: cfg.text,
        fontFamily: "default",
        fontSize: cfg.fontSize,
        fontWeight: cfg.fontWeight,
        color: "#0F172A",
        align: "center",
        tag: cfg.tag,
      }),
    };
  }

  if (preset === "rect" || preset === "ellipse" || preset === "line") {
    const w = preset === "line" ? 240 : 160;
    const h = preset === "line" ? 16 : 120;
    return {
      id: makeEditorId("el"),
      kind: "shape",
      name:
        preset === "rect"
          ? "Rectangle"
          : preset === "ellipse"
          ? "Ellipse"
          : "Line",
      x: Math.round(cx - w / 2),
      y: Math.round(cy - h / 2),
      w,
      h,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("shape", {
        shape: preset,
        fill: "#0038FF",
        stroke: "#0038FF",
        strokeWidth: preset === "line" ? 4 : 0,
        radius: preset === "ellipse" ? 999 : 20,
      }),
    };
  }

  if (preset === "stat-counter") {
    return {
      id: makeEditorId("el"),
      kind: "smart",
      name: "Stat Counter",
      x: Math.round(cx - 80),
      y: Math.round(cy - 55),
      w: 160,
      h: 110,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      proStyle: makeDefaultProStyle({
        icon: {
          name: "users",
          position: "top",
          size: 16,
          color: "#00A878",
          badgeBg: "rgba(0, 168, 120, 0.12)",
        },
      }),
      props: sanitizeElementProps("smart", {
        type: "stat-counter",
        field: "teams",
        labelText: "Teams",
        color: "#00A878",
        fontSize: 32,
      }),
    };
  }

  if (preset === "countdown-unit") {
    return {
      id: makeEditorId("el"),
      kind: "smart",
      name: "Countdown Unit",
      x: Math.round(cx - 60),
      y: Math.round(cy - 55),
      w: 120,
      h: 110,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      proStyle: makeDefaultProStyle({
        icon: {
          name: "clock",
          position: "top",
          size: 14,
          color: "#E6007E",
          badgeBg: "rgba(230, 0, 126, 0.12)",
        },
      }),
      props: sanitizeElementProps("smart", {
        type: "countdown-unit",
        field: "days",
        style: "bubble",
        color: "#E6007E",
        fontSize: 28,
      }),
    };
  }

  if (preset === "live-status" || preset === "event-date" || preset === "event-venue") {
    const metaIcon =
      preset === "live-status"
        ? { name: "sparkles", color: "#00A878", badgeBg: "rgba(0, 168, 120, 0.12)" }
        : preset === "event-date"
        ? { name: "calendar", color: "#0038FF", badgeBg: "rgba(0, 56, 255, 0.10)" }
        : { name: "map-pin", color: "#E6007E", badgeBg: "rgba(230, 0, 126, 0.10)" };
    return {
      id: makeEditorId("el"),
      kind: "smart",
      name: preset,
      x: Math.round(cx - 120),
      y: Math.round(cy - 22),
      w: 240,
      h: 44,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      proStyle: makeDefaultProStyle({
        icon: {
          name: metaIcon.name,
          position: "left",
          size: 14,
          color: metaIcon.color,
          badgeBg: metaIcon.badgeBg,
        },
      }),
      props: sanitizeElementProps("smart", {
        type: preset,
        fontSize: 13,
        color: preset === "live-status" ? "#00A878" : "#1E293B",
      }),
    };
  }

  const ctaCtx = getContextualIconAndColor("Check Live Results", "/results");
  return {
    id: makeEditorId("el"),
    kind: "smart",
    name: "Button",
    x: Math.round(cx - 110),
    y: Math.round(cy - 25),
    w: 220,
    h: 50,
    rotation: 0,
    opacity: 1,
    z: maxZ,
    locked: false,
    hidden: false,
    proStyle: makeDefaultProStyle({
      bgColor: ctaCtx.bgColor,
      borderColor: ctaCtx.borderColor,
      icon: {
        name: ctaCtx.iconName,
        position: "left",
        size: 16,
        color: ctaCtx.color,
      },
    }),
    props: sanitizeElementProps("smart", {
      type: "cta-button",
      label: "Check Live Results",
      href: "/results",
      variant: "filled",
      fillColor: "#0038FF",
      textColor: "#FFFFFF",
      radius: 20,
      fontSize: 15,
    }),
  };
}

export function isWholeGroupActive(
  artboard: Artboard | undefined,
  element: SiteElement | undefined,
  enteredGroupId: string | null
): element is SiteElement & { groupId: string } {
  if (!artboard || !element?.groupId) return false;
  return enteredGroupId !== element.groupId;
}

export function getActiveTargetIds(
  artboard: Artboard | undefined,
  element: SiteElement | undefined,
  enteredGroupId: string | null
): string[] {
  if (!element) return [];
  if (isWholeGroupActive(artboard, element, enteredGroupId)) {
    return artboard!.elements
      .filter((e) => e.groupId === element.groupId)
      .map((e) => e.id);
  }
  return [element.id];
}

export function moveTargetElementsInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  targetIds: Set<string>,
  dx: number,
  dy: number
): SiteDocument {
  return updateArtboardInDoc(doc, sectionId, breakpoint, (ab) => {
    const moved = ab.elements.map((cur) => {
      if (!targetIds.has(cur.id) || cur.locked) return cur;
      return {
        ...cur,
        x: Math.round(cur.x + dx),
        y: Math.max(0, Math.round(cur.y + dy)),
      };
    });
    const maxBottom = moved.reduce((m, e) => Math.max(m, e.y + e.h), 0);
    const nextH = maxBottom > ab.height ? Math.round(maxBottom + 16) : ab.height;
    return {
      ...ab,
      height: nextH,
      elements: moved.map((el) => withSyncedPct(el, ab.width, nextH)),
    };
  });
}

export function duplicateGroupInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  groupId: string,
  offset = 20
): { doc: SiteDocument; nextGroupId: string; firstElementId: string | null } {
  const nextGroupId = `grp_${makeEditorId("el")}`;
  let firstElementId: string | null = null;
  const nextDoc = updateArtboardInDoc(doc, sectionId, breakpoint, (ab) => {
    const members = ab.elements.filter((e) => e.groupId === groupId);
    if (members.length === 0) return ab;
    let nextZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const baseName = ab.groups?.[groupId]?.name || "Group";
    const clones = members.map((m) => {
      const cloned = cloneElementWithOffset(m, nextZ++, offset);
      cloned.groupId = nextGroupId;
      cloned.name = m.name;
      if (!firstElementId) firstElementId = cloned.id;
      return cloned;
    });
    const maxBottom = [...ab.elements, ...clones].reduce(
      (maxB, e) => Math.max(maxB, e.y + e.h),
      ab.height
    );
    const nextH = Math.max(ab.height, Math.round(maxBottom + 20));
    return {
      ...ab,
      height: nextH,
      groups: {
        ...(ab.groups ?? {}),
        [nextGroupId]: { name: `${baseName} Copy`, collapsed: true },
      },
      elements: [...ab.elements, ...clones].map((el) =>
        withSyncedPct(el, ab.width, nextH)
      ),
    };
  });
  return { doc: nextDoc, nextGroupId, firstElementId };
}

export function deleteGroupInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  groupId: string
): SiteDocument {
  return updateArtboardInDoc(doc, sectionId, breakpoint, (ab) => {
    const nextGroups = { ...(ab.groups ?? {}) };
    delete nextGroups[groupId];
    return {
      ...ab,
      groups: nextGroups,
      elements: ab.elements.filter((e) => e.groupId !== groupId),
    };
  });
}

export function ungroupInDoc(
  doc: SiteDocument,
  sectionId: string,
  breakpoint: EditorBreakpoint,
  groupId: string
): SiteDocument {
  return updateArtboardInDoc(doc, sectionId, breakpoint, (ab) => {
    const nextGroups = { ...(ab.groups ?? {}) };
    delete nextGroups[groupId];
    return {
      ...ab,
      groups: nextGroups,
      elements: ab.elements.map((e) =>
        e.groupId === groupId ? { ...e, groupId: undefined } : e
      ),
    };
  });
}
