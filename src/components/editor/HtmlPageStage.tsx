import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  annotateHtmlForIframePreview,
  applyHtmlMutation,
  applyStyleToDomElement,
  extractElementInfoFromDom,
  materializeFooterIntoHtml,
  readEditableTextWithNewlines,
  writeEditableTextWithNewlines,
  type HtmlElementMutation,
} from "@/lib/siteEditor/htmlBridge";
import {
  ChevronDown,
  ChevronUp,
  Copy,
  EditIcon,
  ImageIcon,
  LinkIcon,
  Lock,
  MoveIcon,
  SlidersHorizontal,
  Trash2,
  Unlock,
  X,
} from "@/components/editor/icons";

const HOME_STAGE_STOPS = [
  { id: 1, label: "Hero", progress: 0 },
  { id: 2, label: "About", progress: 0.29 },
  { id: 3, label: "Programs", progress: 0.56 },
  { id: 4, label: "Results", progress: 0.81 },
  { id: 5, label: "Footer", progress: 0.98 },
] as const;

const IGNORE_HIT_IDS = new Set([
  "scene-backdrop",
  "scene-canvas",
  "portrait-bg",
  "scroll-container",
]);

const IGNORE_HIT_TAGS = new Set(["HTML", "BODY", "MAIN"]);

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

function isElementVisuallySelectable(el: Element, win: Window): boolean {
  if (el.id && IGNORE_HIT_IDS.has(el.id)) return false;
  if (IGNORE_HIT_TAGS.has(el.tagName.toUpperCase())) return false;
  if (el.classList.contains("stage") || el.classList.contains("stage-scrim")) {
    return false;
  }

  let cur: Element | null = el;
  while (cur && cur.tagName.toUpperCase() !== "BODY") {
    const cs = win.getComputedStyle(cur);
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    if (parseFloat(cs.opacity || "1") <= 0.12) return false;
    cur = cur.parentElement;
  }
  return true;
}

function findDeepestSelectableAtPoint(
  doc: Document,
  win: Window,
  clientX: number,
  clientY: number
): HTMLElement | null {
  const candidates = doc.querySelectorAll("[data-alif-eid]");
  let best: HTMLElement | null = null;
  let bestArea = Infinity;
  let bestDepth = -1;

  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i] as HTMLElement;
    if (!isElementVisuallySelectable(el, win)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) continue;
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      const area = rect.width * rect.height;
      let depth = 0;
      let p: Element | null = el.parentElement;
      while (p) {
        depth += 1;
        p = p.parentElement;
      }
      if (
        area < bestArea * 0.92 ||
        (Math.abs(area - bestArea) <= bestArea * 0.08 && depth > bestDepth)
      ) {
        best = el;
        bestArea = area;
        bestDepth = depth;
      }
    }
  }
  return best;
}

function applyMutationToLiveDomElement(
  liveEl: HTMLElement,
  mut: HtmlElementMutation
): void {
  if (mut.type === "set-text") {
    writeEditableTextWithNewlines(liveEl, mut.text);
  } else if (mut.type === "set-image") {
    if (liveEl.tagName.toUpperCase() === "IMG") {
      liveEl.setAttribute("src", mut.src);
      if (mut.alt !== undefined) liveEl.setAttribute("alt", mut.alt);
      liveEl.removeAttribute("hidden");
    } else {
      liveEl.style.backgroundImage = `url("${mut.src.replace(/"/g, '\\"')}")`;
      liveEl.style.backgroundSize = "cover";
      liveEl.style.backgroundPosition = "center";
    }
  } else if (mut.type === "set-style") {
    applyStyleToDomElement(liveEl, mut.style);
  } else if (mut.type === "set-attr") {
    if (mut.locked !== undefined) {
      if (mut.locked) liveEl.setAttribute("data-alif-locked", "true");
      else liveEl.removeAttribute("data-alif-locked");
    }
    if (mut.href !== undefined && (liveEl.tagName.toUpperCase() === "A" || liveEl.hasAttribute("href"))) {
      liveEl.setAttribute("href", mut.href);
    }
    if (mut.target !== undefined && liveEl.tagName.toUpperCase() === "A") {
      if (mut.target) liveEl.setAttribute("target", mut.target);
      else liveEl.removeAttribute("target");
    }
    if (mut.alt !== undefined && liveEl.tagName.toUpperCase() === "IMG") {
      liveEl.setAttribute("alt", mut.alt);
    }
    if (mut.hidden !== undefined) {
      liveEl.style.display = mut.hidden ? "none" : "";
    }
  }
}

function parseTranslateXY(transform: string | undefined): { x: number; y: number } {
  if (!transform) return { x: 0, y: 0 };
  const m = /translate\(\s*([-\d.]+)px\s*,\s*([-\d.]+)px\s*\)/i.exec(transform);
  if (!m) return { x: 0, y: 0 };
  return {
    x: Number.isFinite(Number(m[1])) ? Number(m[1]) : 0,
    y: Number.isFinite(Number(m[2])) ? Number(m[2]) : 0,
  };
}

export function HtmlPageStage({
  previewMode = false,
  showGrid = false,
  onOpenStyleInspector,
  onOpenReplaceImage,
}: {
  previewMode?: boolean;
  showGrid?: boolean;
  onOpenStyleInspector: () => void;
  onOpenReplaceImage: () => void;
}) {
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const selectedHtmlElement = useEditorStore((s) => s.selectedHtmlElement);
  const selectHtmlElement = useEditorStore((s) => s.selectHtmlElement);
  const commitHtml = useEditorStore((s) => s.commitHtml);
  const mutateSelectedHtmlElement = useEditorStore((s) => s.mutateSelectedHtmlElement);
  const htmlEditTextNonce = useEditorStore((s) => s.htmlEditTextNonce);
  const htmlScrollToEidRequest = useEditorStore((s) => s.htmlScrollToEidRequest);
  const lastHtmlMutation = useEditorStore((s) => s.lastHtmlMutation);
  const viewportWidth = useEditorStore((s) => s.viewportWidth);
  const viewportHeight = useEditorStore((s) => s.viewportHeight);
  const zoom = useEditorStore((s) => s.zoom);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [renderedSrcDoc, setRenderedSrcDoc] = useState<string>("");
  const [activeStageStop, setActiveStageStop] = useState<number>(1);
  const [inlineEditingEid, setInlineEditingEid] = useState<string | null>(null);
  const [selectionRect, setSelectionRect] = useState<BoxRect | null>(null);
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkHrefDraft, setLinkHrefDraft] = useState("");
  const [linkBlankDraft, setLinkBlankDraft] = useState(false);

  const liveSyncedHtmlRef = useRef<string>("");
  const liveSlugRef = useRef<string>("");
  const livePreviewModeRef = useRef<boolean>(previewMode);
  const pendingScrollTopRef = useRef<number>(0);
  const cleanupListenersRef = useRef<(() => void) | null>(null);
  const activeInlineElRef = useRef<HTMLElement | null>(null);

  const originUrl =
    typeof window !== "undefined" ? window.location.origin : "http://localhost";

  const stageLogicalW = Math.max(320, viewportWidth || 390);
  const stageLogicalH = Math.max(480, viewportHeight || 844);
  const scaledW = Math.max(180, Math.round(stageLogicalW * zoom));
  const scaledH = Math.max(240, Math.round(stageLogicalH * zoom));

  const isHomeScrollPage = useMemo(
    () => currentSlug === "home" && htmlContent.includes("scroll-container"),
    [currentSlug, htmlContent]
  );

  useEffect(() => {
    if (!selectedHtmlElement) {
      setSelectionRect(null);
      setLinkPopoverOpen(false);
      return;
    }
    setLinkHrefDraft(selectedHtmlElement.href || "");
    setLinkBlankDraft(selectedHtmlElement.target === "_blank");
  }, [selectedHtmlElement?.eid, selectedHtmlElement?.href, selectedHtmlElement?.target]);

  const measureSelectedBox = useCallback(() => {
    if (previewMode) {
      setSelectionRect(null);
      return;
    }
    const eid = useEditorStore.getState().selectedHtmlElement?.eid;
    const doc = iframeRef.current?.contentDocument;
    if (!eid || !doc) {
      setSelectionRect(null);
      return;
    }
    const el = doc.querySelector(`[data-alif-eid="${eid}"]`) as HTMLElement | null;
    if (!el) {
      setSelectionRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) {
      setSelectionRect(null);
      return;
    }
    setSelectionRect({
      left: r.left * zoom,
      top: r.top * zoom,
      width: r.width * zoom,
      height: r.height * zoom,
    });
  }, [previewMode, zoom]);

  // Refresh srcDoc only when HTML changes externally (page switch, undo/redo, structural mutation, previewMode)
  useEffect(() => {
    if (!htmlContent) return;
    const slugChanged = liveSlugRef.current !== currentSlug;
    const previewChanged = livePreviewModeRef.current !== previewMode;
    const alreadySyncedInLiveDom =
      !slugChanged && !previewChanged && liveSyncedHtmlRef.current === htmlContent;

    if (alreadySyncedInLiveDom) {
      requestAnimationFrame(measureSelectedBox);
      return;
    }

    // Apply non-structural mutations directly to the live iframe DOM with zero reload
    if (
      !slugChanged &&
      !previewChanged &&
      lastHtmlMutation &&
      lastHtmlMutation.html === htmlContent &&
      iframeRef.current?.contentDocument &&
      iframeRef.current?.contentWindow
    ) {
      const iDoc = iframeRef.current.contentDocument;
      const iWin = iframeRef.current.contentWindow;
      const liveEl = iDoc.querySelector(
        `[data-alif-eid="${lastHtmlMutation.eid}"]`
      ) as HTMLElement | null;
      if (liveEl) {
        applyMutationToLiveDomElement(liveEl, lastHtmlMutation.mutation);
        liveSyncedHtmlRef.current = htmlContent;
        selectHtmlElement(extractElementInfoFromDom(liveEl, iWin));
        requestAnimationFrame(measureSelectedBox);
        return;
      }
    }

    if (!slugChanged && iframeRef.current?.contentWindow && iframeRef.current?.contentDocument) {
      const doc = iframeRef.current.contentDocument;
      pendingScrollTopRef.current =
        doc.documentElement?.scrollTop ||
        doc.body?.scrollTop ||
        iframeRef.current.contentWindow.scrollY ||
        0;
    } else {
      pendingScrollTopRef.current = 0;
    }

    liveSlugRef.current = currentSlug;
    livePreviewModeRef.current = previewMode;
    liveSyncedHtmlRef.current = htmlContent;
    setInlineEditingEid(null);
    setRenderedSrcDoc(annotateHtmlForIframePreview(htmlContent, originUrl, previewMode));
  }, [
    htmlContent,
    currentSlug,
    previewMode,
    originUrl,
    lastHtmlMutation,
    selectHtmlElement,
    measureSelectedBox,
  ]);

  const applyLiveDomMutation = useCallback(
    (eid: string, label: string, mutation: HtmlElementMutation, coalesceKey?: string) => {
      const st = useEditorStore.getState();
      const result = applyHtmlMutation(st.htmlContent, eid, mutation);
      if (result.html === st.htmlContent) return;

      const iframeDoc = iframeRef.current?.contentDocument;
      const iframeWin = iframeRef.current?.contentWindow;
      const liveEl = iframeDoc?.querySelector(`[data-alif-eid="${eid}"]`) as HTMLElement | null;

      if (!result.structural && liveEl && iframeWin) {
        applyMutationToLiveDomElement(liveEl, mutation);
        liveSyncedHtmlRef.current = result.html;
        const nextInfo = extractElementInfoFromDom(liveEl, iframeWin);
        commitHtml(label, result.html, nextInfo, coalesceKey);
        requestAnimationFrame(measureSelectedBox);
      } else {
        commitHtml(
          label,
          result.html,
          mutation.type === "delete" ? null : undefined,
          coalesceKey
        );
      }
    },
    [commitHtml, measureSelectedBox]
  );

  // Sync selection outline in iframe when selectedHtmlElement changes
  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;
    doc.querySelectorAll('[data-alif-selected="true"]').forEach((el) => {
      el.removeAttribute("data-alif-selected");
    });
    if (selectedHtmlElement?.eid && !previewMode) {
      const target = doc.querySelector(`[data-alif-eid="${selectedHtmlElement.eid}"]`);
      if (target) {
        target.setAttribute("data-alif-selected", "true");
      }
    }
    requestAnimationFrame(measureSelectedBox);
  }, [selectedHtmlElement?.eid, previewMode, measureSelectedBox]);

  const beginInlineEditOnEl = useCallback(
    (el: HTMLElement) => {
      const doc = iframeRef.current?.contentDocument;
      const win = iframeRef.current?.contentWindow;
      if (!doc || !win) return;

      const eid = el.getAttribute("data-alif-eid") || "";
      if (!eid) return;
      const info = extractElementInfoFromDom(el, win);
      if (!info.isTextEditable || info.locked) return;

      const originalText = readEditableTextWithNewlines(el);
      activeInlineElRef.current = el;
      setInlineEditingEid(eid);
      el.setAttribute("contenteditable", "true");
      el.focus();

      try {
        const range = doc.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        const sel = win.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      } catch {
        // Ignore selection range errors
      }

      const cleanupEdit = () => {
        el.removeEventListener("keydown", onKeyDown);
        el.removeEventListener("blur", onBlur);
      };

      const commitOrCancel = (cancel: boolean) => {
        cleanupEdit();
        el.removeAttribute("contenteditable");
        if (activeInlineElRef.current === el) {
          activeInlineElRef.current = null;
        }
        setInlineEditingEid(null);

        if (cancel) {
          writeEditableTextWithNewlines(el, originalText);
          return;
        }

        const nextText = readEditableTextWithNewlines(el);
        if (nextText !== originalText) {
          applyLiveDomMutation(eid, "Edit text", { type: "set-text", text: nextText });
        } else {
          selectHtmlElement(extractElementInfoFromDom(el, win));
        }
      };

      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === "Escape") {
          ev.preventDefault();
          ev.stopPropagation();
          commitOrCancel(true);
        } else if (
          (ev.key === "Enter" && !ev.shiftKey && el.tagName.toUpperCase() !== "P") ||
          ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter")
        ) {
          ev.preventDefault();
          ev.stopPropagation();
          el.blur();
        }
      };

      const onBlur = () => {
        commitOrCancel(false);
      };

      el.addEventListener("keydown", onKeyDown);
      el.addEventListener("blur", onBlur);
    },
    [applyLiveDomMutation, selectHtmlElement]
  );

  useEffect(() => {
    if (!htmlEditTextNonce || previewMode) return;
    const eid = useEditorStore.getState().selectedHtmlElement?.eid;
    const doc = iframeRef.current?.contentDocument;
    if (!eid || !doc) return;
    const el = doc.querySelector(`[data-alif-eid="${eid}"]`) as HTMLElement | null;
    if (el) {
      beginInlineEditOnEl(el);
    }
  }, [htmlEditTextNonce, previewMode, beginInlineEditOnEl]);

  // Scroll iframe to element requested from Layers drawer
  useEffect(() => {
    if (!htmlScrollToEidRequest) return;
    const doc = iframeRef.current?.contentDocument;
    const win = iframeRef.current?.contentWindow;
    if (!doc || !win) return;
    const el = doc.querySelector(`[data-alif-eid="${htmlScrollToEidRequest.eid}"]`) as HTMLElement | null;
    if (!el) return;

    const stageParent = el.closest(".stage[data-stage]") as HTMLElement | null;
    if (stageParent) {
      const stageNum = Number(stageParent.getAttribute("data-stage") || "1");
      const stop = HOME_STAGE_STOPS.find((s) => s.id === stageNum);
      if (stop) {
        const maxScroll = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
        win.scrollTo({ top: Math.round(maxScroll * stop.progress), behavior: "smooth" });
        setActiveStageStop(stageNum);
      }
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    selectHtmlElement(extractElementInfoFromDom(el, win));
    setTimeout(measureSelectedBox, 260);
  }, [htmlScrollToEidRequest, selectHtmlElement, measureSelectedBox]);

  const attachIframeListeners = useCallback(() => {
    cleanupListenersRef.current?.();
    cleanupListenersRef.current = null;

    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;

    // Ensure dynamically injected footer nodes on subpages get clickable markers too
    const ensureDynamicFooterMarkers = () => {
      const host = doc.getElementById("site-footer");
      if (!host) return;
      const footerNodes = host.querySelectorAll("*");
      footerNodes.forEach((node) => {
        if (!node.hasAttribute("data-alif-eid")) {
          node.setAttribute("data-alif-dyn-footer", "1");
        }
      });
    };
    const dynTimer = setTimeout(ensureDynamicFooterMarkers, 280);

    if (pendingScrollTopRef.current > 0) {
      const targetY = pendingScrollTopRef.current;
      pendingScrollTopRef.current = 0;
      requestAnimationFrame(() => {
        win.scrollTo(0, targetY);
        requestAnimationFrame(measureSelectedBox);
      });
    }

    const onScrollTrack = () => {
      requestAnimationFrame(measureSelectedBox);
      if (!isHomeScrollPage) return;
      const maxScroll = Math.max(1, doc.documentElement.scrollHeight - win.innerHeight);
      const p = Math.min(1, Math.max(0, win.scrollY / maxScroll));
      if (p < 0.18) setActiveStageStop(1);
      else if (p < 0.44) setActiveStageStop(2);
      else if (p < 0.70) setActiveStageStop(3);
      else if (p < 0.90) setActiveStageStop(4);
      else setActiveStageStop(5);
    };

    win.addEventListener("scroll", onScrollTrack, { passive: true });
    win.addEventListener("resize", measureSelectedBox, { passive: true });

    if (previewMode) {
      cleanupListenersRef.current = () => {
        clearTimeout(dynTimer);
        win.removeEventListener("scroll", onScrollTrack);
        win.removeEventListener("resize", measureSelectedBox);
      };
      return;
    }

    let lastHoverEl: Element | null = null;

    const resolveHit = (ev: MouseEvent): HTMLElement | null => {
      const raw = ev.target as Element | null;
      const dynFooterTarget = raw?.closest?.("[data-alif-dyn-footer]") as HTMLElement | null;
      if (dynFooterTarget) {
        return dynFooterTarget;
      }
      return findDeepestSelectableAtPoint(doc, win, ev.clientX, ev.clientY);
    };

    const materializeDynamicFooterIfNeeded = (hit: HTMLElement): boolean => {
      if (!hit.hasAttribute("data-alif-dyn-footer")) return false;
      const host = doc.getElementById("site-footer");
      if (!host) return false;
      const st = useEditorStore.getState();
      const nextHtml = materializeFooterIntoHtml(st.htmlContent, host.innerHTML);
      if (nextHtml !== st.htmlContent) {
        st.commitHtml("Enable footer editing", nextHtml);
      }
      return true;
    };

    const onMouseMove = (ev: MouseEvent) => {
      if (activeInlineElRef.current) return;
      const hit = resolveHit(ev);
      if (hit !== lastHoverEl) {
        lastHoverEl?.removeAttribute("data-alif-hover");
        if (hit) hit.setAttribute("data-alif-hover", "true");
        lastHoverEl = hit;
      }
    };

    const onClick = (ev: MouseEvent) => {
      const activeEdit = activeInlineElRef.current;
      if (activeEdit && (ev.target === activeEdit || activeEdit.contains(ev.target as Node))) {
        return;
      }
      if (activeEdit) {
        activeEdit.blur();
      }

      const rawTarget = ev.target as Element | null;
      if (rawTarget?.closest("a, button")) {
        ev.preventDefault();
      }

      const hit = resolveHit(ev);
      if (!hit) {
        selectHtmlElement(null);
        return;
      }

      ev.preventDefault();
      ev.stopPropagation();

      if (materializeDynamicFooterIfNeeded(hit)) {
        return;
      }
      selectHtmlElement(extractElementInfoFromDom(hit, win));
    };

    const onDblClick = (ev: MouseEvent) => {
      const hit = resolveHit(ev);
      if (!hit) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (materializeDynamicFooterIfNeeded(hit)) return;

      const info = extractElementInfoFromDom(hit, win);
      selectHtmlElement(info);
      if (info.isTextEditable && !info.locked) {
        beginInlineEditOnEl(hit);
      } else if ((info.isImage || info.bgImageUrl) && !info.locked) {
        onOpenReplaceImage();
      }
    };

    doc.addEventListener("mousemove", onMouseMove, true);
    doc.addEventListener("click", onClick, true);
    doc.addEventListener("dblclick", onDblClick, true);

    cleanupListenersRef.current = () => {
      clearTimeout(dynTimer);
      win.removeEventListener("scroll", onScrollTrack);
      win.removeEventListener("resize", measureSelectedBox);
      doc.removeEventListener("mousemove", onMouseMove, true);
      doc.removeEventListener("click", onClick, true);
      doc.removeEventListener("dblclick", onDblClick, true);
      lastHoverEl?.removeAttribute("data-alif-hover");
    };
  }, [
    beginInlineEditOnEl,
    isHomeScrollPage,
    measureSelectedBox,
    onOpenReplaceImage,
    previewMode,
    selectHtmlElement,
  ]);

  useEffect(() => {
    return () => {
      cleanupListenersRef.current?.();
    };
  }, []);

  const jumpToHomeStage = (stageId: number, progress: number) => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;
    const maxScroll = Math.max(0, doc.documentElement.scrollHeight - win.innerHeight);
    const targetY = Math.round(maxScroll * progress);
    win.scrollTo({ top: targetY, behavior: "smooth" });
    setActiveStageStop(stageId);
    setTimeout(measureSelectedBox, 350);
  };

  // Interactive Drag-to-Move on Selection Bounding Box
  const startMoveGesture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!selectedHtmlElement || selectedHtmlElement.locked) return;
    e.preventDefault();
    e.stopPropagation();
    const doc = iframeRef.current?.contentDocument;
    const win = iframeRef.current?.contentWindow;
    const el = doc?.querySelector(
      `[data-alif-eid="${selectedHtmlElement.eid}"]`
    ) as HTMLElement | null;
    if (!el || !win) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const base = parseTranslateXY(el.style.transform);
    let lastDx = 0;
    let lastDy = 0;

    const onMove = (ev: PointerEvent) => {
      lastDx = Math.round((ev.clientX - startX) / zoom);
      lastDy = Math.round((ev.clientY - startY) / zoom);
      el.style.transform = `translate(${base.x + lastDx}px, ${base.y + lastDy}px)`;
      measureSelectedBox();
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (lastDx !== 0 || lastDy !== 0) {
        applyLiveDomMutation(selectedHtmlElement.eid, "Move element", {
          type: "set-style",
          style: {
            transform: `translate(${base.x + lastDx}px, ${base.y + lastDy}px)`,
          },
        });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Interactive Corner Resize Gesture on Selection Bounding Box
  const startResizeGesture = (
    corner: "nw" | "ne" | "sw" | "se",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!selectedHtmlElement || selectedHtmlElement.locked) return;
    e.preventDefault();
    e.stopPropagation();
    const doc = iframeRef.current?.contentDocument;
    const el = doc?.querySelector(
      `[data-alif-eid="${selectedHtmlElement.eid}"]`
    ) as HTMLElement | null;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startW = Math.max(24, Math.round(rect.width));
    const startH = Math.max(20, Math.round(rect.height));
    let finalW = startW;
    let finalH = startH;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / zoom;
      const dy = (ev.clientY - startY) / zoom;
      finalW = Math.max(
        24,
        Math.round(startW + (corner.includes("e") ? dx : -dx))
      );
      finalH = Math.max(
        20,
        Math.round(startH + (corner.includes("s") ? dy : -dy))
      );
      el.style.width = `${finalW}px`;
      el.style.height = `${finalH}px`;
      measureSelectedBox();
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (finalW !== startW || finalH !== startH) {
        applyLiveDomMutation(selectedHtmlElement.eid, "Resize element", {
          type: "set-style",
          style: { width: `${finalW}px`, height: `${finalH}px` },
        });
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        width: "100%",
      }}
    >
      {/* Floating Selection Bar when an HTML element is selected */}
      {!previewMode && selectedHtmlElement && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            width: Math.max(scaledW, 300),
            maxWidth: "100%",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            padding: "6px 10px",
            borderRadius: 12,
            backgroundColor: "#0A0A0A",
            border: "1px solid #262626",
            boxShadow: "0 10px 25px rgba(0,0,0,0.45)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  color: "#38BDF8",
                  backgroundColor: "rgba(56,189,248,0.14)",
                  padding: "2px 7px",
                  borderRadius: 6,
                  maxWidth: 160,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {selectedHtmlElement.label}
              </span>
              {selectedHtmlElement.locked && (
                <span style={{ fontSize: 10, fontWeight: 700, color: "#F59E0B" }}>
                  Locked
                </span>
              )}
              {inlineEditingEid === selectedHtmlElement.eid && (
                <span style={{ fontSize: 10, fontWeight: 700, color: "#FACC15" }}>
                  Editing inline...
                </span>
              )}
            </div>

            <View className="flex-row items-center gap-1 flex-wrap">
              {selectedHtmlElement.isTextEditable && !selectedHtmlElement.locked && (
                <Pressable
                  onPress={() => {
                    const doc = iframeRef.current?.contentDocument;
                    const el = doc?.querySelector(
                      `[data-alif-eid="${selectedHtmlElement.eid}"]`
                    ) as HTMLElement | null;
                    if (el) beginInlineEditOnEl(el);
                  }}
                  className="min-h-[30px] px-2.5 rounded-lg bg-[#FFFFFF] flex-row items-center gap-1"
                >
                  <EditIcon size={12} color="#000000" />
                  <Text className="text-[10px] font-extrabold text-[#000000]">Edit Text</Text>
                </Pressable>
              )}
              {selectedHtmlElement.tagName === "A" && !selectedHtmlElement.locked && (
                <Pressable
                  onPress={() => setLinkPopoverOpen((v) => !v)}
                  style={{
                    borderColor: linkPopoverOpen ? "#0EA5E9" : "#333333",
                    backgroundColor: linkPopoverOpen ? "rgba(14,165,233,0.18)" : "#18181B",
                  }}
                  className="min-h-[30px] px-2.5 rounded-lg border flex-row items-center gap-1"
                >
                  <LinkIcon size={12} color="#0EA5E9" />
                  <Text className="text-[10px] font-bold text-[#FFFFFF]">Link</Text>
                </Pressable>
              )}
              <Pressable
                onPress={onOpenStyleInspector}
                className="min-h-[30px] px-2.5 rounded-lg bg-[#18181B] border border-[#333333] flex-row items-center gap-1"
              >
                <SlidersHorizontal size={12} color="#F59E0B" />
                <Text className="text-[10px] font-bold text-[#FFFFFF]">Style</Text>
              </Pressable>
              {(selectedHtmlElement.isImage || selectedHtmlElement.bgImageUrl) &&
                !selectedHtmlElement.locked && (
                  <Pressable
                    onPress={onOpenReplaceImage}
                    className="min-h-[30px] px-2.5 rounded-lg bg-[#18181B] border border-[#333333] flex-row items-center gap-1"
                  >
                    <ImageIcon size={12} color="#06B6D4" />
                    <Text className="text-[10px] font-bold text-[#FFFFFF]">Replace</Text>
                  </Pressable>
                )}
              {selectedHtmlElement.canMoveUp && !selectedHtmlElement.locked && (
                <Pressable
                  onPress={() =>
                    mutateSelectedHtmlElement("Move up", {
                      type: "move-sibling",
                      direction: "up",
                    })
                  }
                  className="min-h-[30px] px-1.5 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
                  accessibilityLabel="Move element up"
                >
                  <ChevronUp size={12} color="#38BDF8" />
                </Pressable>
              )}
              {selectedHtmlElement.canMoveDown && !selectedHtmlElement.locked && (
                <Pressable
                  onPress={() =>
                    mutateSelectedHtmlElement("Move down", {
                      type: "move-sibling",
                      direction: "down",
                    })
                  }
                  className="min-h-[30px] px-1.5 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
                  accessibilityLabel="Move element down"
                >
                  <ChevronDown size={12} color="#3B82F6" />
                </Pressable>
              )}
              <Pressable
                onPress={() =>
                  applyLiveDomMutation(
                    selectedHtmlElement.eid,
                    selectedHtmlElement.locked ? "Unlock element" : "Lock element",
                    { type: "set-attr", locked: !selectedHtmlElement.locked }
                  )
                }
                className="min-h-[30px] px-2 rounded-lg bg-[#18181B] border border-[#333333] items-center justify-center"
                accessibilityLabel={selectedHtmlElement.locked ? "Unlock" : "Lock"}
              >
                {selectedHtmlElement.locked ? (
                  <Unlock size={12} color="#FBBF24" />
                ) : (
                  <Lock size={12} color="#A1A1AA" />
                )}
              </Pressable>
              {!selectedHtmlElement.isProtected && !selectedHtmlElement.locked && (
                <>
                  <Pressable
                    onPress={() => {
                      mutateSelectedHtmlElement("Duplicate element", { type: "duplicate" });
                    }}
                    className="min-h-[30px] px-2 rounded-lg bg-[#18181B] border border-[#333333] flex-row items-center justify-center"
                    accessibilityLabel="Duplicate element"
                  >
                    <Copy size={12} color="#818CF8" />
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      mutateSelectedHtmlElement("Delete element", { type: "delete" });
                    }}
                    className="min-h-[30px] px-2 rounded-lg bg-[#2A1215] border border-[#7F1D1D] flex-row items-center justify-center"
                    accessibilityLabel="Delete element"
                  >
                    <Trash2 size={12} color="#FCA5A5" />
                  </Pressable>
                </>
              )}
              <Pressable
                onPress={() => selectHtmlElement(null)}
                className="min-h-[30px] px-2 rounded-lg bg-[#121212] border border-[#262626] items-center justify-center"
                accessibilityLabel="Deselect"
              >
                <X size={12} color="#A1A1AA" />
              </Pressable>
            </View>
          </div>

          {/* Inline Link (href & target) Quick Editor */}
          {linkPopoverOpen && selectedHtmlElement.tagName === "A" && (
            <View className="flex-row items-center gap-2 pt-1.5 border-t border-[#262626]">
              <Text className="text-[10px] font-bold text-[#94A3B8]">URL:</Text>
              <TextInput
                value={linkHrefDraft}
                onChangeText={(val) => {
                  setLinkHrefDraft(val);
                  applyLiveDomMutation(
                    selectedHtmlElement.eid,
                    "Update link URL",
                    { type: "set-attr", href: val },
                    `html-href-${selectedHtmlElement.eid}`
                  );
                }}
                placeholder="results.html or https://..."
                placeholderTextColor="#64748B"
                autoCapitalize="none"
                style={{
                  flex: 1,
                  minHeight: 30,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: "#334155",
                  backgroundColor: "#121212",
                  color: "#FFFFFF",
                  paddingHorizontal: 8,
                  fontSize: 11,
                }}
              />
              <Pressable
                onPress={() => {
                  const next = !linkBlankDraft;
                  setLinkBlankDraft(next);
                  applyLiveDomMutation(selectedHtmlElement.eid, "Toggle link target", {
                    type: "set-attr",
                    target: next ? "_blank" : "",
                  });
                }}
                style={{
                  minHeight: 30,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: linkBlankDraft ? "#38BDF8" : "#333333",
                  backgroundColor: linkBlankDraft ? "rgba(56,189,248,0.16)" : "#18181B",
                }}
                className="items-center justify-center"
              >
                <Text className="text-[10px] font-bold text-white">
                  {linkBlankDraft ? "New Tab" : "Same Tab"}
                </Text>
              </Pressable>
            </View>
          )}
        </div>
      )}

      {/* Scaled Live Iframe Frame + Selection Bounding Box & Handles */}
      <div
        style={{
          position: "relative",
          width: scaledW,
          height: scaledH,
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid #262626",
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
          backgroundColor: "#0b0d1f",
          margin: "0 auto",
        }}
      >
        <iframe
          ref={iframeRef}
          title={`Live Editor Stage (${currentSlug})`}
          srcDoc={renderedSrcDoc}
          onLoad={attachIframeListeners}
          style={{
            width: stageLogicalW,
            height: stageLogicalH,
            border: "none",
            display: "block",
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: "top left",
            backgroundColor: "#0b0d1f",
          }}
        />

        {/* Grid Overlay when Grid toggle is active */}
        {!previewMode && showGrid && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              backgroundImage:
                "linear-gradient(to right, rgba(56,189,248,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.14) 1px, transparent 1px)",
              backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
            }}
          />
        )}

        {/* Interactive Selection Bounding Box + Move & Corner Resize Handles */}
        {!previewMode &&
          selectedHtmlElement &&
          selectionRect &&
          inlineEditingEid !== selectedHtmlElement.eid && (
            <div
              style={{
                position: "absolute",
                left: selectionRect.left,
                top: selectionRect.top,
                width: selectionRect.width,
                height: selectionRect.height,
                border: `2px solid ${selectedHtmlElement.locked ? "#F59E0B" : "#38BDF8"}`,
                borderRadius: 4,
                pointerEvents: "none",
                boxSizing: "border-box",
                zIndex: 20,
              }}
            >
              {!selectedHtmlElement.locked && !selectedHtmlElement.isProtected && (
                <>
                  {/* Top Move Handle */}
                  <div
                    onPointerDown={startMoveGesture}
                    title="Drag to move element"
                    style={{
                      position: "absolute",
                      top: -12,
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: 24,
                      height: 18,
                      borderRadius: 999,
                      backgroundColor: "#38BDF8",
                      color: "#090d16",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "grab",
                      pointerEvents: "auto",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.45)",
                    }}
                  >
                    <MoveIcon size={11} color="#090d16" />
                  </div>

                  {/* 4 Corner Resize Handles */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                    <div
                      key={corner}
                      onPointerDown={(ev) => startResizeGesture(corner, ev)}
                      title={`Drag to resize (${corner})`}
                      style={{
                        position: "absolute",
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        backgroundColor: "#FFFFFF",
                        border: "2px solid #38BDF8",
                        pointerEvents: "auto",
                        cursor:
                          corner === "nw" || corner === "se"
                            ? "nwse-resize"
                            : "nesw-resize",
                        ...(corner.includes("n") ? { top: -5 } : { bottom: -5 }),
                        ...(corner.includes("w") ? { left: -5 } : { right: -5 }),
                      }}
                    />
                  ))}
                </>
              )}
            </div>
          )}
      </div>

      {/* Stage Quick-Jump Bar for index.html 5 scroll stages */}
      {isHomeScrollPage && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: 4,
            padding: "4px 8px",
            borderRadius: 999,
            backgroundColor: "#0A0A0A",
            border: "1px solid #262626",
          }}
        >
          {HOME_STAGE_STOPS.map((stop) => {
            const active = activeStageStop === stop.id;
            return (
              <Pressable
                key={stop.id}
                onPress={() => jumpToHomeStage(stop.id, stop.progress)}
                style={{
                  paddingHorizontal: 9,
                  height: 26,
                  borderRadius: 999,
                  backgroundColor: active ? "#FFFFFF" : "transparent",
                }}
                className="items-center justify-center"
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: active ? "800" : "600",
                    color: active ? "#000000" : "#A1A1AA",
                  }}
                >
                  {stop.id}. {stop.label}
                </Text>
              </Pressable>
            );
          })}
        </div>
      )}
    </div>
  );
}
