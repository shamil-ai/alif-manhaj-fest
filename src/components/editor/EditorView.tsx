import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  Eye,
  Monitor,
  Redo2,
  Save,
  Share2,
  Smartphone,
  Undo2,
  ZoomIn,
} from "@/components/ui/Icons";
import { SuperAdminGateCard } from "@/components/auth/SuperAdminGateCard";
import { EDITOR_THEME_VARS } from "@/components/editor/editorTheme";
import { EditorStage } from "@/components/editor/EditorStage";
import {
  ChevronLeft,
  ChevronRight,
} from "@/components/editor/icons";
import { PropertyDrawer } from "@/components/editor/PropertyDrawer";

const LazyAssetsPanel = lazy(() =>
  import("@/components/editor/AssetsPanel").then((m) => ({ default: m.AssetsPanel }))
);
const LazyHistoryModal = lazy(() =>
  import("@/components/editor/HistoryModal").then((m) => ({ default: m.HistoryModal }))
);
const LazyLayersPanel = lazy(() =>
  import("@/components/editor/LayersPanel").then((m) => ({ default: m.LayersPanel }))
);
const LazyPublishDialog = lazy(() =>
  import("@/components/editor/PublishDialog").then((m) => ({ default: m.PublishDialog }))
);
const LazyUploadCompressionModal = lazy(() =>
  import("@/components/editor/UploadCompressionModal").then((m) => ({
    default: m.UploadCompressionModal,
  }))
);
import { registerAllTools } from "@/components/editor/tools/registerAllTools";
import {
  getToolById,
  getToolsFor,
  type AssetPickerMode,
  type EditorIconComponent,
  type EditorTab,
  type ToolContext,
} from "@/components/editor/tools/registry";
import {
  cloneElementWithOffset,
  createDefaultElement,
  getActiveArtboard,
  resolveOrConvertEditableSection,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { makeEditorId, useEditorStore } from "@/components/editor/useEditorStore";
import { usePointerGestures } from "@/components/editor/usePointerGestures";
import {
  computeArtboardFxWeight,
  computeElementFxWeight,
} from "@/components/site/fx/buildFxStyle";
import { useHomeData } from "@/components/home/HomeDataContext";
import { HomeDataLoader } from "@/components/home/HomeDataLoader";
import { adminListVersions } from "@/lib/api/siteEditorApi";
import type { BuiltinAssetEntry } from "@/lib/siteEditor/builtinAssets";
import type {
  SiteAssetRow,
  SiteDocument,
  SiteElement,
} from "@/lib/siteEditor/types";
import {
  EDITOR_ICONS,
  assertUniqueEditorIcons,
  getEditorIcon,
  getEditorIconMeta,
  hexToRgbaTint,
} from "@/components/editor/editorIcons";
import type { EditorIconKey } from "@/components/editor/editorIcons";
import {
  getPageDisplayTitle,
  getPageRoute,
} from "@/lib/siteEditor/pages";
import {
  sanitizeElementProps,
  validateSiteDocument,
} from "@/lib/siteEditor/validate";
import {
  isLocalDevHost,
  isSuperAdminRole,
  useAuthStore,
} from "@/stores/useAuthStore";

const TAB_STORAGE_KEY = "fest-editor-active-tab";

const TABS: {
  id: EditorTab;
  label: string;
  iconKey: EditorIconKey;
}[] = [
  { id: "pages", label: "Pages", iconKey: "tab.pages" },
  { id: "text", label: "Text", iconKey: "tab.text" },
  { id: "elements", label: "Elements", iconKey: "tab.elements" },
  { id: "canvas", label: "Canvas", iconKey: "tab.canvas" },
  { id: "adjust", label: "Adjust", iconKey: "tab.adjust" },
  { id: "blend", label: "Blend", iconKey: "tab.blend" },
];

export default function EditorView() {
  return (
    <HomeDataLoader>
      <EditorWorkspace />
    </HomeDataLoader>
  );
}

function EditorWorkspace() {
  registerAllTools();

  const router = useRouter();
  const { width } = useWindowDimensions();
  const profile = useAuthStore((s) => s.profile);
  const isDevBypass = useAuthStore((s) => s.isDevBypass);
  const initialized = useAuthStore((s) => s.initialized);
  const homeData = useHomeData();

  const loading = useEditorStore((s) => s.loading);
  const loadError = useEditorStore((s) => s.loadError);
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const pagesList = useEditorStore((s) => s.pagesList);
  const pageId = useEditorStore((s) => s.pageId);
  const publishedVersionId = useEditorStore((s) => s.publishedVersionId);
  const doc = useEditorStore((s) => s.doc);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const zoom = useEditorStore((s) => s.zoom);
  const dirty = useEditorStore((s) => s.dirty);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);
  const saveError = useEditorStore((s) => s.saveError);
  const conflict = useEditorStore((s) => s.conflict);
  const clipboard = useEditorStore((s) => s.clipboard);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const undoLabel = useEditorStore((s) => s.undoLabel);
  const redoLabel = useEditorStore((s) => s.redoLabel);

  const loadDraft = useEditorStore((s) => s.loadDraft);
  const switchPage = useEditorStore((s) => s.switchPage);
  const createCustomPage = useEditorStore((s) => s.createCustomPage);
  const commit = useEditorStore((s) => s.commit);
  const preview = useEditorStore((s) => s.preview);
  const sliderDragging = useEditorStore((s) => s.sliderDragging);
  const beginTransaction = useEditorStore((s) => s.beginTransaction);
  const endTransaction = useEditorStore((s) => s.endTransaction);
  const cancelTransaction = useEditorStore((s) => s.cancelTransaction);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElement = useEditorStore((s) => s.selectElement);
  const setBreakpoint = useEditorStore((s) => s.setBreakpoint);
  const previewViewport = useEditorStore((s) => s.previewViewport);
  const setPreviewViewport = useEditorStore((s) => s.setPreviewViewport);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const setSnapEnabled = useEditorStore((s) => s.setSnapEnabled);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setClipboard = useEditorStore((s) => s.setClipboard);
  const saveDraft = useEditorStore((s) => s.saveDraft);
  const overwriteDraftAfterConflict = useEditorStore(
    (s) => s.overwriteDraftAfterConflict
  );
  const reloadLatestDraft = useEditorStore((s) => s.reloadLatestDraft);
  const markPublished = useEditorStore((s) => s.markPublished);

  const [activeTab, setActiveTab] = useState<EditorTab>(() => {
    if (typeof sessionStorage === "undefined") return "pages";
    const saved = sessionStorage.getItem(TAB_STORAGE_KEY) as EditorTab | null;
    return saved && TABS.some((t) => t.id === saved) ? saved : "pages";
  });
  const [selectedChromeItemId, setSelectedChromeItemId] = useState<string | null>(
    null
  );
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);

  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [keepRatio, setKeepRatio] = useState(false);
  const [shiftHeld, setShiftHeld] = useState(false);
  const [gestureActive, setGestureActive] = useState(false);
  const [editingElementId, setEditingElementId] = useState<string | null>(null);
  const [cropElementId, setCropElementId] = useState<string | null>(null);
  const [assetPickerMode, setAssetPickerMode] =
    useState<AssetPickerMode | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [publishedDoc, setPublishedDoc] = useState<SiteDocument | null>(null);
  const [toast, setToast] = useState<{ text: string; href?: string } | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const manualTabTsRef = useRef<number>(0);
  const manualZoomRef = useRef(false);
  const swipeTrackRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
    cancelled: boolean;
  } | null>(null);
  const pointerDownInsideDrawerRef = useRef(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxWaitStartRef = useRef<number | null>(null);
  const backoffAttemptRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollInteractingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isWide = width >= 900;
  const isSuperAdmin =
    isSuperAdminRole(profile?.role_key) && profile?.is_active !== false;

  const selectedSection = useMemo(
    () => doc.sections.find((s) => s.id === selectedSectionId),
    [doc.sections, selectedSectionId]
  );
  const activeArtboard = useMemo(
    () => getActiveArtboard(selectedSection, breakpoint),
    [selectedSection, breakpoint]
  );
  const selectedElement = useMemo(
    () => activeArtboard?.elements.find((e) => e.id === selectedElementId),
    [activeArtboard, selectedElementId]
  );

  const showToast = useCallback((text: string, href?: string) => {
    setToast({ text, href });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Prevent browser pull-to-refresh on Android Chrome while editor is open
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;
    document.documentElement.style.overscrollBehavior = "contain";
    document.body.style.overscrollBehavior = "contain";
    return () => {
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" && isSuperAdmin) {
      loadDraft("home");
    }
  }, [isSuperAdmin, loadDraft]);

  const refreshPublishedDoc = useCallback(async () => {
    if (!pageId) return;
    try {
      const versions = await adminListVersions(pageId);
      const live = versions.find(
        (v) => v.status === "published" || v.id === publishedVersionId
      );
      setPublishedDoc(live?.document ?? null);
    } catch {
      // Non-fatal
    }
  }, [pageId, publishedVersionId]);

  useEffect(() => {
    refreshPublishedDoc();
  }, [refreshPublishedDoc]);

  // Persist active tab in sessionStorage
  useEffect(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(TAB_STORAGE_KEY, activeTab);
    }
  }, [activeTab]);
  // Auto-switch tab on element selection unless user manually picked a tab or is in Adjust/Blend/Canvas
  useEffect(() => {
    if (!selectedElement) return;
    if (Date.now() - manualTabTsRef.current < 3000) return;
    if (activeTab === "adjust" || activeTab === "blend" || activeTab === "canvas") {
      return;
    }
    if (selectedElement.kind === "text") {
      setActiveTab("text");
    } else if (
      selectedElement.kind === "image" ||
      selectedElement.kind === "shape" ||
      selectedElement.kind === "smart" ||
      selectedElement.kind === "sticker" ||
      selectedElement.kind === "path" ||
      selectedElement.kind === "draw"
    ) {
      setActiveTab("elements");
    }
  }, [selectedElement?.id, selectedElement?.kind]);

  // Scroll selected element into view when drawer opens (without jumping whole section center)
  useEffect(() => {
    if (!activeToolId || !selectedElement || typeof document === "undefined") return;
    const node = document.querySelector(
      `[data-element-id="${selectedElement.id}"]`
    ) as HTMLElement | null;
    if (node) {
      node.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeToolId, selectedElement?.id]);

  // Soft keyboard detection via visualViewport -> CSS var --kb
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const vv = window.visualViewport;
    if (!vv) return;
    const updateKb = () => {
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--kb", `${Math.round(kb)}px`);
    };
    vv.addEventListener("resize", updateKb, { passive: true });
    vv.addEventListener("scroll", updateKb, { passive: true });
    updateKb();
    return () => {
      vv.removeEventListener("resize", updateKb);
      vv.removeEventListener("scroll", updateKb);
      document.documentElement.style.removeProperty("--kb");
    };
  }, []);

  const fitWidth = useCallback(
    (manual = false) => {
      if (manual) manualZoomRef.current = false;
      const targetAbWidth = breakpoint === "mobile" ? 390 : 1280;
      const avail = isWide
        ? Math.max(320, width - (layersOpen ? 360 : 80))
        : Math.max(280, width - 32);
      setZoom(Math.min(1.5, Math.max(0.25, avail / targetAbWidth)));
    },
    [breakpoint, isWide, layersOpen, width, setZoom]
  );

  useEffect(() => {
    if (!manualZoomRef.current) {
      fitWidth(false);
    }
  }, [width, breakpoint, fitWidth]);

  // Autosave with 2s debounce, 15s maxWait, backoff retry
  useEffect(() => {
    if (
      !dirty ||
      conflict ||
      gestureActive ||
      sliderDragging ||
      editingElementId ||
      cropElementId
    ) {
      if (!dirty || conflict) {
        maxWaitStartRef.current = null;
        backoffAttemptRef.current = 0;
        if (retryTimerRef.current) {
          clearTimeout(retryTimerRef.current);
          retryTimerRef.current = null;
        }
      }
      return;
    }

    let cancelled = false;
    const scheduleRetry = () => {
      if (cancelled) return;
      const delay = Math.min(
        60_000,
        2000 * Math.pow(2, backoffAttemptRef.current)
      );
      backoffAttemptRef.current += 1;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        if (!cancelled) void runSave();
      }, delay);
    };

    const runSave = async () => {
      if (cancelled) return;
      const st = useEditorStore.getState();
      if (!st.dirty || st.conflict) return;
      maxWaitStartRef.current = null;
      const ok = await st.saveDraft();
      if (cancelled) return;
      if (ok) backoffAttemptRef.current = 0;
      else if (!useEditorStore.getState().conflict) scheduleRetry();
    };

    if (!maxWaitStartRef.current) maxWaitStartRef.current = Date.now();
    const elapsed = Date.now() - maxWaitStartRef.current;
    const waitMs = elapsed >= 15_000 ? 0 : Math.min(2000, 15_000 - elapsed);

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      const ric = (
        window as unknown as {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === "function") {
        ric(() => {
          if (!cancelled) void runSave();
        }, { timeout: 1000 });
      } else {
        if (!cancelled) void runSave();
      }
    }, waitMs);

    return () => {
      cancelled = true;
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
    };
  }, [
    doc,
    dirty,
    conflict,
    gestureActive,
    sliderDragging,
    editingElementId,
    cropElementId,
    saveDraft,
  ]);

  const closeAllMenus = useCallback(() => {
    setAddMenuOpen(false);
    setSaveMenuOpen(false);
    setZoomOpen(false);
    setMoreMenuOpen(false);
  }, []);

  const openDrawer = useCallback(
    (toolId: string) => {
      const tool = getToolById(toolId);
      if (!tool || tool.kind !== "drawer") return;
      if (activeToolId && activeToolId !== toolId) {
        endTransaction();
      }
      beginTransaction(tool.label);
      setActiveToolId(toolId);
    },
    [activeToolId, beginTransaction, endTransaction]
  );

  const closeDrawer = useCallback(
    (apply = true) => {
      if (!activeToolId) return;
      if (apply) endTransaction();
      else cancelTransaction();
      setActiveToolId(null);
    },
    [activeToolId, endTransaction, cancelTransaction]
  );



  // Auto-close open drawer if newly selected element doesn't match it
  useEffect(() => {
    if (!activeToolId) return;
    const tool = getToolById(activeToolId);
    if (!tool) return;
    if (Array.isArray(tool.appliesTo)) {
      if (!selectedElement || !tool.appliesTo.includes(selectedElement.kind)) {
        closeDrawer(true);
      }
    } else if (tool.appliesTo === "none" && selectedElement) {
      closeDrawer(true);
    }
  }, [selectedElement?.id, selectedElement?.kind, activeToolId, closeDrawer]);
  // Keyboard shortcuts
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift") setShiftHeld(true);
      const target = e.target as HTMLElement | null;
      const inField = Boolean(
        target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable ||
            target.closest?.('input, textarea, select, [contenteditable="true"]'))
      );

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        saveDraft();
        return;
      }

      if (e.key === "Escape") {
        if (activeToolId) {
          e.preventDefault();
          closeDrawer(false);
          return;
        }
        if (addMenuOpen || saveMenuOpen || zoomOpen || moreMenuOpen || helpOpen) {
          e.preventDefault();
          closeAllMenus();
          setHelpOpen(false);
          return;
        }
        if (!inField) {
          selectElement(selectedSectionId, null);
        }
        return;
      }

      if (inField) return;

      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          const lbl = redo();
          if (lbl) showToast(`Redid: ${lbl}`);
        } else {
          const lbl = undo();
          if (lbl) showToast(`Undid: ${lbl}`);
        }
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        const lbl = redo();
        if (lbl) showToast(`Redid: ${lbl}`);
        return;
      }

      if (!selectedSectionId || !selectedElementId) return;
      const sec = doc.sections.find((s) => s.id === selectedSectionId);
      const ab = getActiveArtboard(sec, breakpoint);
      const el = ab?.elements.find((x) => x.id === selectedElementId);
      if (!sec || !ab || !el) return;

      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown"
      ) {
        e.preventDefault();
        if (el.locked) return;
        const step = e.shiftKey ? 10 : 1;
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        commit(
          "Nudge element",
          (prev) =>
            updateElementInDoc(prev, sec.id, breakpoint, el.id, (cur) => ({
              ...cur,
              x: cur.x + dx,
              y: cur.y + dy,
            })),
          `nudge-${el.id}`
        );
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        commit("Delete element", (prev) =>
          updateArtboardInDoc(prev, sec.id, breakpoint, (curAb) => ({
            ...curAb,
            elements: curAb.elements.filter((x) => x.id !== el.id),
          }))
        );
        selectElement(sec.id, null);
        return;
      }

      if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        const maxZ = ab.elements.reduce((m, x) => Math.max(m, x.z), 0) + 1;
        const dup = cloneElementWithOffset(el, maxZ, 16);
        commit("Duplicate element", (prev) =>
          updateArtboardInDoc(prev, sec.id, breakpoint, (curAb) => ({
            ...curAb,
            elements: [...curAb.elements, dup],
          }))
        );
        selectElement(sec.id, dup.id);
        return;
      }

      if (mod && e.key.toLowerCase() === "c") {
        e.preventDefault();
        setClipboard(el);
        return;
      }

      if (mod && e.key.toLowerCase() === "v" && clipboard) {
        e.preventDefault();
        const maxZ = ab.elements.reduce((m, x) => Math.max(m, x.z), 0) + 1;
        const pasted = cloneElementWithOffset(clipboard, maxZ, 16);
        commit("Paste element", (prev) =>
          updateArtboardInDoc(prev, sec.id, breakpoint, (curAb) => ({
            ...curAb,
            elements: [...curAb.elements, pasted],
          }))
        );
        selectElement(sec.id, pasted.id);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") setShiftHeld(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [
    doc,
    selectedSectionId,
    selectedElementId,
    breakpoint,
    clipboard,
    activeToolId,
    addMenuOpen,
    saveMenuOpen,
    zoomOpen,
    moreMenuOpen,
    helpOpen,
    commit,
    undo,
    redo,
    showToast,
    selectElement,
    setClipboard,
    saveDraft,
    closeDrawer,
    closeAllMenus,
  ]);

  const pointerGestures = usePointerGestures({
    zoom,
    onZoomChange: (z) => {
      manualZoomRef.current = true;
      setZoom(z);
    },
    onDoubleTapEmpty: () => {
      if (Math.abs(zoom - 1) < 0.05) fitWidth(true);
      else {
        manualZoomRef.current = true;
        setZoom(1);
      }
    },
  });

  const ensureEditableArtboard = useCallback(() => {
    const curState = useEditorStore.getState();
    const resolved = resolveOrConvertEditableSection(
      curState.doc,
      curState.selectedSectionId,
      homeData
    );
    if (resolved.converted) {
      commit(`Edit ${resolved.section.name}`, () => resolved.doc);
      selectSection(resolved.section.id);
    }
    const ab = getActiveArtboard(resolved.section, curState.breakpoint);
    if (!ab) return null;
    return { section: resolved.section, artboard: ab };
  }, [homeData, commit, selectSection]);

  const currentPageIdx = Math.max(
    0,
    pagesList.findIndex((p) => p.slug === currentSlug)
  );
  const currentPageMeta = pagesList[currentPageIdx];
  const currentPageTitle = getPageDisplayTitle(
    currentSlug,
    currentPageMeta?.title
  );

  const goPageDelta = useCallback(
    (delta: -1 | 1) => {
      if (pagesList.length <= 1) return;
      const nextIdx =
        (currentPageIdx + delta + pagesList.length) % pagesList.length;
      const target = pagesList[nextIdx];
      if (target) {
        void switchPage(target.slug);
      }
    },
    [pagesList, currentPageIdx, switchPage]
  );

  if (Platform.OS !== "web") {
    return (
      <View className="flex-1 items-center justify-center bg-[#0F1115] p-6">
        <Text className="text-base font-extrabold text-[#E6E9EF]">
          The visual page editor is web-only.
        </Text>
      </View>
    );
  }

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0F1115] p-6">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#9AA3B2]">
          Checking editor permissions...
        </Text>
      </View>
    );
  }

  if (initialized && !isSuperAdmin) {
    return <SuperAdminGateCard />;
  }

  const handleAddElement = (
    preset:
      | "text"
      | "heading"
      | "rect"
      | "cta-button"
      | "live-status"
  ) => {
    const resolved = ensureEditableArtboard();
    if (!resolved) return;
    const { section: targetSec, artboard: ab } = resolved;
    const el = createDefaultElement(preset, ab);
    commit(`Add ${preset}`, (prev) =>
      updateArtboardInDoc(prev, targetSec.id, breakpoint, (curAb) => ({
        ...curAb,
        elements: [...curAb.elements, el],
      }))
    );
    selectElement(targetSec.id, el.id);
  };

  const applyPickedSource = (
    source: { assetId?: string; path?: string; builtinId?: string },
    meta: { width?: number | null; height?: number | null; alt?: string | null },
    modeOverride?: AssetPickerMode
  ) => {
    const mode = modeOverride ?? assetPickerMode ?? "insert";
    setAssetPickerMode(null);

    if (mode === "page-bg") {
      commit("Set page background image", (prev) => ({
        ...prev,
        pageBackground: {
          ...(prev.pageBackground ?? {}),
          assetId: source.assetId,
          path: source.path,
          builtinId: source.builtinId,
          fit: prev.pageBackground?.fit ?? "cover",
        },
      }));
      showToast("Page background updated");
      return;
    }

    if (mode === "texture-page-bg") {
      commit("Set page background texture", (prev) => ({
        ...prev,
        pageBackground: {
          ...(prev.pageBackground ?? {}),
          fx: {
            ...(prev.pageBackground?.fx ?? {}),
            texture: {
              source,
              maintainRatio:
                prev.pageBackground?.fx?.texture?.maintainRatio ?? true,
              scale: prev.pageBackground?.fx?.texture?.scale ?? 100,
              offset: prev.pageBackground?.fx?.texture?.offset ?? { x: 0, y: 0 },
              opacity: prev.pageBackground?.fx?.texture?.opacity ?? 100,
              blendMode:
                prev.pageBackground?.fx?.texture?.blendMode ?? "overlay",
            },
          },
        },
      }));
      showToast("Page texture applied");
      return;
    }

    const resolved = ensureEditableArtboard();
    if (!resolved) return;
    const { section: targetSec, artboard: ab } = resolved;

    if (mode === "artboard-bg") {
      commit("Set section background image", (prev) =>
        updateArtboardInDoc(prev, targetSec.id, breakpoint, (cur) => ({
          ...cur,
          background: {
            ...cur.background,
            assetId: source.assetId,
            path: source.path,
            builtinId: source.builtinId,
            fit: cur.background?.fit ?? "cover",
          },
        }))
      );
      showToast("Section background updated");
      return;
    }

    if (mode === "texture-section-bg") {
      commit("Set section texture", (prev) =>
        updateArtboardInDoc(prev, targetSec.id, breakpoint, (cur) => ({
          ...cur,
          background: {
            ...cur.background,
            fx: {
              ...(cur.background?.fx ?? {}),
              texture: {
                source,
                maintainRatio: cur.background?.fx?.texture?.maintainRatio ?? true,
                scale: cur.background?.fx?.texture?.scale ?? 100,
                offset: cur.background?.fx?.texture?.offset ?? { x: 0, y: 0 },
                opacity: cur.background?.fx?.texture?.opacity ?? 100,
                blendMode: cur.background?.fx?.texture?.blendMode ?? "overlay",
              },
            },
          },
        }))
      );
      showToast("Section texture applied");
      return;
    }

    if (mode === "texture-element" && selectedElementId) {
      commit("Apply element texture", (prev) =>
        updateElementInDoc(
          prev,
          targetSec.id,
          breakpoint,
          selectedElementId,
          (cur) => ({
            ...cur,
            fx: {
              ...(cur.fx ?? {}),
              texture: {
                source,
                maintainRatio: cur.fx?.texture?.maintainRatio ?? true,
                scale: cur.fx?.texture?.scale ?? 100,
                offset: cur.fx?.texture?.offset ?? { x: 0, y: 0 },
                opacity: cur.fx?.texture?.opacity ?? 100,
                blendMode:
                  cur.fx?.texture?.blendMode ??
                  (cur.kind === "text" ? "normal" : "overlay"),
              },
            },
          })
        )
      );
      showToast("Texture applied");
      return;
    }

    if (mode === "replace-image" && selectedElementId) {
      commit("Replace image", (prev) =>
        updateElementInDoc(
          prev,
          targetSec.id,
          breakpoint,
          selectedElementId,
          (cur) => ({
            ...cur,
            props: sanitizeElementProps("image", {
              ...cur.props,
              assetId: source.assetId,
              path: source.path,
              builtinId: source.builtinId,
              alt: cur.props.alt || meta.alt || "",
            }),
          })
        )
      );
      showToast("Image replaced");
      return;
    }

    const natW = meta.width || 400;
    const natH = meta.height || 300;
    const maxW = Math.round(ab.width * 0.6);
    const w = Math.min(maxW, natW);
    const h = Math.max(24, Math.round((w * natH) / natW));
    const maxZ = ab.elements.reduce((m, e) => Math.max(m, e.z), 0) + 1;
    const newEl: SiteElement = {
      id: makeEditorId("el"),
      kind: "image",
      name: meta.alt || "Image",
      x: Math.round((ab.width - w) / 2),
      y: Math.round((ab.height - h) / 2),
      w,
      h,
      rotation: 0,
      opacity: 1,
      z: maxZ,
      locked: false,
      hidden: false,
      props: sanitizeElementProps("image", {
        assetId: source.assetId,
        path: source.path,
        builtinId: source.builtinId,
        alt: meta.alt ?? "",
        fit: "cover",
      }),
    };
    commit("Insert image", (prev) =>
      updateArtboardInDoc(prev, targetSec.id, breakpoint, (cur) => ({
        ...cur,
        elements: [...cur.elements, newEl],
      }))
    );
    selectElement(targetSec.id, newEl.id);
  };

  const handleAssetPicked = (
    asset: SiteAssetRow,
    modeOverride?: AssetPickerMode
  ) => {
    applyPickedSource(
      { assetId: asset.id, path: asset.storage_path },
      { width: asset.width, height: asset.height, alt: asset.alt },
      modeOverride
    );
  };

  const handleBuiltinPicked = (
    builtin: BuiltinAssetEntry,
    modeOverride?: AssetPickerMode
  ) => {
    applyPickedSource(
      { builtinId: builtin.id },
      { width: builtin.width, height: builtin.height, alt: builtin.label },
      modeOverride
    );
  };

  const leaveEditorTo = (targetPath: "/" | "/admin", confirmLabel: string) => {
    if (
      dirty &&
      typeof window !== "undefined" &&
      !window.confirm(
        `You have unsaved draft changes. Leave the editor and return to ${confirmLabel}?`
      )
    ) {
      return;
    }
    try {
      router.replace(targetPath as never);
    } catch {
      // Fallback handled below
    }
    if (typeof window !== "undefined") {
      setTimeout(() => {
        if (window.location.pathname.startsWith("/editor")) {
          window.location.assign(targetPath);
        }
      }, 60);
    }
  };

  const handleBackToAdmin = () => leaveEditorTo("/admin", "Admin Dashboard");
  const handleBackToHome = () => leaveEditorTo("/", "Home");

  const handleOpenLiveSite = () => {
    const route = getPageRoute(currentSlug);
    if (typeof window !== "undefined") {
      window.open(route, "_blank", "noopener,noreferrer");
    } else {
      router.push(route as never);
    }
  };

  const statusText =
    saveStatus === "saving"
      ? "Saving..."
      : saveStatus === "conflict"
      ? "Conflict"
      : saveStatus === "invalid"
      ? saveError ?? "Invalid"
      : saveStatus === "offline"
      ? "Offline, will retry"
      : dirty
      ? "Unsaved changes"
      : lastSavedAt
      ? `Saved ${lastSavedAt}`
      : "Saved";

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "site-document.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported JSON");
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const valid = validateSiteDocument(parsed);
      if (!valid.ok) {
        showToast("Invalid JSON document");
        return;
      }
      commit("Import JSON", () => valid.doc);
      showToast("Imported JSON");
    } catch {
      showToast("Failed to import JSON");
    }
  };

  const toolCtx: ToolContext = {
    doc,
    breakpoint,
    selection: {
      sectionId: selectedSectionId,
      elementId: selectedElementId,
    },
    selectedSection,
    selectedElement,
    activeArtboard,
    commit,
    preview,
    selectSection,
    selectElement,
    setClipboard,
    openDrawer,
    closeDrawer,
    onOpenAssetPicker: (mode) => setAssetPickerMode(mode),
    onStartCrop: (elId) => setCropElementId(elId),
    onStartEditText: (elId) => setEditingElementId(elId),
    onShowToast: showToast,
    onOpenLayers: () => setLayersOpen(true),
    keepRatio,
    onToggleKeepRatio: () => setKeepRatio((v) => !v),
    homeData,
    ensureEditableArtboard,
  };

  const subTools = getToolsFor(activeTab, toolCtx);
  const activeTool = activeToolId ? getToolById(activeToolId) : undefined;
  const layerCount = activeArtboard?.elements.length ?? 0;

  return (
    <div
      style={{
        ...EDITOR_THEME_VARS,
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        width: "100%",
        backgroundColor: "var(--ed-bg)",
        color: "var(--ed-text)",
        overflow: "hidden",
        overscrollBehavior: "contain",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
      onPointerDownCapture={() => {
        pointerDownInsideDrawerRef.current = false;
      }}
      onClick={() => {
        if (pointerDownInsideDrawerRef.current) {
          pointerDownInsideDrawerRef.current = false;
          return;
        }
        closeAllMenus();
        if (activeToolId) closeDrawer(true);
      }}
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          manualZoomRef.current = true;
          setZoom(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
        }
      }}
    >
      {/* Minimalist 2-Row Dark Icon Bar (PixelLab Style) */}
        {!previewMode && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#090A0D",
              borderBottom: "1px solid #1C1F26",
              position: "relative",
              zIndex: 60,
            }}
          >
            {/* Row 1: Back to Admin | + | Save | Share/Publish | Quotes | More */}
            <div
              style={{
                height: 44,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-around",
                paddingLeft: 6,
                paddingRight: 6,
              }}
            >
              {/* 0. Back to Admin Dashboard */}
              <Pressable
                onPress={handleBackToAdmin}
                accessibilityLabel="Back to Admin Dashboard"
                style={{
                  borderWidth: 1,
                  borderColor: "rgba(255, 255, 255, 0.25)",
                  backgroundColor: "#14161C",
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  height: 32,
                }}
                className="flex-row items-center gap-1 active:opacity-75"
              >
                <ArrowLeft size={14} color="#FFFFFF" />
                <Text className="text-[11px] font-extrabold text-white">
                  Admin
                </Text>
                {isDevBypass && isLocalDevHost() && (
                  <Text className="text-[9px] font-black text-amber-300 ml-0.5">
                    DEV
                  </Text>
                )}
              </Pressable>

              {/* 1. + Add */}
              <Pressable
                onPress={() => {
                  const next = !addMenuOpen;
                  closeAllMenus();
                  setAddMenuOpen(next);
                }}
                accessibilityLabel="Add element or page"
                className="min-h-[40px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </Pressable>

              {/* 2. Save */}
              <Pressable
                onPress={() => {
                  const next = !saveMenuOpen;
                  closeAllMenus();
                  setSaveMenuOpen(next);
                }}
                accessibilityLabel="Save project"
                className="min-h-[40px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70 relative"
              >
                <Save size={19} color="#FFFFFF" />
                <span
                  style={{
                    position: "absolute",
                    top: 8,
                    right: 10,
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor:
                      saveStatus === "saving"
                        ? "#3B82F6"
                        : dirty
                        ? "#F59E0B"
                        : "#22C55E",
                  }}
                />
              </Pressable>

              {/* 3. Share / Publish */}
              <Pressable
                onPress={() => {
                  const next = !publishOpen;
                  closeAllMenus();
                  setPublishOpen(next);
                }}
                accessibilityLabel="Publish and share"
                className="min-h-[40px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <Share2 size={19} color="#FFFFFF" />
              </Pressable>

              {/* 4. Quotes */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  openDrawer("text.quotes");
                }}
                accessibilityLabel="Insert quote"
                className="min-h-[40px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <svg width={18} height={18} viewBox="0 0 24 24" fill="#FFFFFF">
                  <path d="M10 7H5v6h3v4h2V7zm9 0h-5v6h3v4h2V7z" />
                </svg>
              </Pressable>

              {/* 5. More (3 dots) */}
              <Pressable
                onPress={() => {
                  const next = !moreMenuOpen;
                  closeAllMenus();
                  setMoreMenuOpen(next);
                }}
                accessibilityLabel="More options"
                className="min-h-[40px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <svg width={18} height={18} viewBox="0 0 24 24" fill="#FFFFFF">
                  <circle cx="12" cy="5" r="2" />
                  <circle cx="12" cy="12" r="2" />
                  <circle cx="12" cy="19" r="2" />
                </svg>
              </Pressable>
            </div>

            {/* Row 2: Page Pill | Undo | Zoom | Grid | Layers */}
            <div
              style={{
                height: 42,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-around",
                paddingLeft: 6,
                paddingRight: 6,
                paddingBottom: 2,
              }}
            >
              {/* 1. Sleek Page Pill */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  setActiveTab("pages");
                  openDrawer("pages.switch");
                }}
                accessibilityLabel="Switch page"
                style={{
                  borderWidth: 1,
                  borderColor: "rgba(255, 255, 255, 0.42)",
                  backgroundColor: "#14161C",
                  borderRadius: 999,
                  paddingHorizontal: 12,
                  height: 30,
                }}
                className="items-center justify-center active:opacity-80"
              >
                <Text
                  numberOfLines={1}
                  style={{ maxWidth: 88 }}
                  className="text-[11px] font-extrabold text-white tracking-tight"
                >
                  {pagesList.length > 1
                    ? `${currentPageTitle} ${currentPageIdx + 1}/${pagesList.length}`
                    : currentPageTitle}
                </Text>
              </Pressable>

              {/* 2. Undo */}
              <Pressable
                onPress={() => {
                  const lbl = undo();
                  if (lbl) showToast(`Undid: ${lbl}`);
                }}
                disabled={!canUndo}
                accessibilityLabel={undoLabel ? `Undo: ${undoLabel}` : "Undo"}
                className="min-h-[38px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <Undo2 size={19} color={canUndo ? "#FFFFFF" : "#4B5563"} />
              </Pressable>

              {/* 3. Zoom */}
              <Pressable
                onPress={() => {
                  const next = !zoomOpen;
                  closeAllMenus();
                  setZoomOpen(next);
                }}
                accessibilityLabel="Zoom controls"
                className="min-h-[38px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <ZoomIn size={19} color="#FFFFFF" />
              </Pressable>

              {/* 4. Grid */}
              <Pressable
                onPress={() => setShowGrid((g) => !g)}
                accessibilityLabel="Toggle grid"
                className="min-h-[38px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70"
              >
                <svg
                  width={18}
                  height={18}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={showGrid ? "#60A5FA" : "#FFFFFF"}
                  strokeWidth={2}
                >
                  <rect x="3" y="3" width="18" height="18" rx="1.5" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <line x1="15" y1="3" x2="15" y2="21" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="3" y1="15" x2="21" y2="15" />
                </svg>
              </Pressable>

              {/* 5. Layers */}
              <Pressable
                onPress={() => setLayersOpen((v) => !v)}
                accessibilityLabel="Toggle layers"
                className="min-h-[38px] min-w-[44px] items-center justify-center rounded-lg active:opacity-70 relative"
              >
                <svg
                  width={19}
                  height={19}
                  viewBox="0 0 24 24"
                  fill={layersOpen ? "#60A5FA" : "#FFFFFF"}
                >
                  <polygon points="12 3 2 9 12 15 22 9 12 3" />
                  <polyline
                    points="2 14 12 20 22 14"
                    fill="none"
                    stroke={layersOpen ? "#60A5FA" : "#FFFFFF"}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {layerCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: 5,
                      right: 6,
                      fontSize: 9,
                      fontWeight: 800,
                      color: "#9CA3AF",
                    }}
                  >
                    {layerCount}
                  </span>
                )}
              </Pressable>
            </div>

            {/* Add Menu Popover */}
            {addMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: 46,
                  left: 10,
                  width: 205,
                  backgroundColor: "#14161C",
                  border: "1px solid #262B36",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.55)",
                }}
              >
                {[
                  { label: "Text", action: () => handleAddElement("text") },
                  { label: "Heading", action: () => handleAddElement("heading") },
                  { label: "Shape", action: () => handleAddElement("rect") },
                  {
                    label: "Image upload",
                    action: () => uploadInputRef.current?.click(),
                  },
                  {
                    label: "From gallery",
                    action: () => setAssetPickerMode("insert"),
                  },
                  {
                    label: "Live data",
                    action: () => handleAddElement("live-status"),
                  },
                  {
                    label: "Button",
                    action: () => handleAddElement("cta-button"),
                  },
                  {
                    label: "New custom page",
                    action: () => {
                      void createCustomPage("Custom Page");
                    },
                  },
                ].map((item) => (
                  <Pressable
                    key={item.label}
                    onPress={() => {
                      setAddMenuOpen(false);
                      item.action();
                    }}
                    className="min-h-[40px] px-3 justify-center rounded-lg hover:bg-[#1F2430]"
                  >
                    <Text className="text-xs font-bold text-white">
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </div>
            )}

            {/* Save Menu Popover */}
            {saveMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: 46,
                  left: "20%",
                  width: 185,
                  backgroundColor: "#14161C",
                  border: "1px solid #262B36",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.55)",
                }}
              >
                <View className="px-3 py-1.5 border-b border-[#262B36] mb-1">
                  <Text className="text-[10px] font-bold text-[#9CA3AF]">
                    Status: {statusText}
                  </Text>
                </View>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    void saveDraft();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Save draft
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    handleExportJson();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Export JSON
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    importInputRef.current?.click();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Import JSON
                  </Text>
                </Pressable>
              </div>
            )}

            {/* More Menu Popover */}
            {moreMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: 46,
                  right: 10,
                  width: 200,
                  backgroundColor: "#14161C",
                  border: "1px solid #262B36",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.55)",
                }}
              >
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    handleBackToAdmin();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-extrabold text-[#60A5FA]">
                    Back to Admin Dashboard
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    handleBackToHome();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Back to Home
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setPreviewMode(true);
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Preview mode
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    handleOpenLiveSite();
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Open live site
                  </Text>
                </Pressable>
                {canRedo && (
                  <Pressable
                    onPress={() => {
                      setMoreMenuOpen(false);
                      const lbl = redo();
                      if (lbl) showToast(`Redid: ${lbl}`);
                    }}
                    className="min-h-[40px] px-3 justify-center rounded-lg"
                  >
                    <Text className="text-xs font-bold text-white">
                      Redo
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setSnapEnabled(!snapEnabled);
                    showToast(!snapEnabled ? "Snap enabled" : "Snap disabled");
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Snap: {snapEnabled ? "On" : "Off"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setActiveTab("pages");
                    openDrawer("pages.setup");
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Page settings
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    fitWidth(true);
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Reset zoom
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setHistoryOpen(true);
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    History
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    if (typeof document !== "undefined") {
                      if (!document.fullscreenElement) {
                        void document.documentElement.requestFullscreen?.();
                      } else {
                        void document.exitFullscreen?.();
                      }
                    }
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">
                    Fullscreen
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setHelpOpen(true);
                  }}
                  className="min-h-[40px] px-3 justify-center rounded-lg"
                >
                  <Text className="text-xs font-bold text-white">Help</Text>
                </Pressable>
              </div>
            )}

            {/* Zoom Popover */}
            {zoomOpen && (
              <div
                style={{
                  position: "absolute",
                  top: 88,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: 240,
                  backgroundColor: "#14161C",
                  border: "1px solid #262B36",
                  borderRadius: 12,
                  padding: 12,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.55)",
                }}
              >
                <Text className="text-[11px] font-extrabold text-white mb-2">
                  Zoom ({Math.round(zoom * 100)}%)
                </Text>
                <input
                  type="range"
                  min={25}
                  max={300}
                  step={5}
                  value={Math.round(zoom * 100)}
                  aria-label="Zoom percentage"
                  onChange={(e) => {
                    manualZoomRef.current = true;
                    setZoom(Number(e.target.value) / 100);
                  }}
                  style={{ width: "100%", marginBottom: 10 }}
                />
                <div style={{ display: "flex", gap: 6 }}>
                  <Pressable
                    onPress={() => {
                      fitWidth(true);
                      setZoomOpen(false);
                    }}
                    className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#090A0D] items-center justify-center"
                  >
                    <Text className="text-[11px] font-bold text-white">
                      Fit width
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      manualZoomRef.current = true;
                      setZoom(1);
                      setZoomOpen(false);
                    }}
                    className="flex-1 min-h-[36px] rounded-lg border border-[#262B36] bg-[#090A0D] items-center justify-center"
                  >
                    <Text className="text-[11px] font-bold text-white">
                      100%
                    </Text>
                  </Pressable>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Preview Exit Bar */}
        {previewMode && (
          <div
            style={{
              height: 44,
              backgroundColor: "#090A0D",
              borderBottom: "1px solid #1C1F26",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 12px",
            }}
          >
            <Text className="text-xs font-extrabold text-white">
              Preview Mode
            </Text>
            <View className="flex-row items-center gap-2">
              <Pressable
                onPress={handleBackToAdmin}
                accessibilityLabel="Back to Admin Dashboard"
                className="min-h-[36px] px-3 rounded-lg border border-white/25 bg-[#14161C] flex-row items-center gap-1"
              >
                <ArrowLeft size={13} color="#FFFFFF" />
                <Text className="text-xs font-bold text-white">Admin</Text>
              </Pressable>
              <Pressable
                onPress={() => setPreviewMode(false)}
                accessibilityLabel="Exit preview"
                className="min-h-[36px] px-3 rounded-lg bg-[#3B82F6] items-center justify-center"
              >
                <Text className="text-xs font-extrabold text-white">
                  Back to Edit
                </Text>
              </Pressable>
            </View>
          </div>
        )}

        {/* Conflict / Error Banners */}
        {conflict && (
          <View className="flex-row items-center justify-between bg-[#EF4444]/15 border-b border-[#EF4444]/40 px-3 py-2">
            <Text className="text-xs font-bold text-[#EF4444] flex-1">
              Draft changed in another session.
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => void reloadLatestDraft()}
                className="min-h-[36px] px-3 rounded-lg bg-[#181B22] items-center justify-center"
              >
                <Text className="text-[11px] font-bold text-[#E6E9EF]">
                  Reload
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void overwriteDraftAfterConflict()}
                className="min-h-[36px] px-3 rounded-lg bg-[#EF4444] items-center justify-center"
              >
                <Text className="text-[11px] font-bold text-white">
                  Overwrite
                </Text>
              </Pressable>
            </View>
          </View>
        )}
        {loadError && (
          <View className="bg-[#EF4444]/15 px-3 py-2">
            <Text className="text-xs font-bold text-[#EF4444]">
              {loadError}
            </Text>
          </View>
        )}
        {!previewMode &&
          ((activeArtboard && computeArtboardFxWeight(activeArtboard) > 40) ||
            (selectedElement && computeElementFxWeight(selectedElement) > 10)) && (
            <View className="bg-amber-500/15 border-b border-amber-500/40 px-3 py-1.5">
              <Text className="text-[11px] font-bold text-amber-300">
                High effect complexity on this page — consider simplifying blend/filter effects for 60fps mobile scrolling.
              </Text>
            </View>
          )}

        {/* c) STAGE (flex: 1, scrolls) + optional right-docked Layers on >=900px */}
        <div
          style={{
            flex: 1,
            display: "flex",
            minHeight: 0,
            overflow: "hidden",
            backgroundColor: "var(--ed-stage-bg)",
          }}
        >
          {/* Center Stage */}
          <div
            ref={stageScrollRef}
            onScroll={(e) => {
              const target = e.currentTarget;
              target.classList.add("editor-interacting");
              if (scrollInteractingTimerRef.current) {
                clearTimeout(scrollInteractingTimerRef.current);
              }
              scrollInteractingTimerRef.current = setTimeout(() => {
                target.classList.remove("editor-interacting");
                scrollInteractingTimerRef.current = null;
              }, 100);
            }}
            onPointerDown={(e) => {
              (pointerGestures as { onPointerDown?: (ev: React.PointerEvent<HTMLElement>) => void }).onPointerDown?.(e);
            }}
            onPointerMove={(e) => {
              (pointerGestures as { onPointerMove?: (ev: React.PointerEvent<HTMLElement>) => void }).onPointerMove?.(e);
            }}
            onPointerUp={(e) => {
              (pointerGestures as { onPointerUpOrCancel?: (ev: React.PointerEvent<HTMLElement>, isEmpty?: boolean) => void }).onPointerUpOrCancel?.(e);
            }}
            onPointerCancel={(e) => {
              (pointerGestures as { onPointerUpOrCancel?: (ev: React.PointerEvent<HTMLElement>, isEmpty?: boolean) => void }).onPointerUpOrCancel?.(e);
            }}
            style={{
              flex: 1,
              overflow: "auto",
              touchAction: gestureActive ? "none" : "pan-y pinch-zoom",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              padding: 12,
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: isWide ? 1100 : undefined,
                transform:
                  swipeOffsetX !== 0 ? `translateX(${swipeOffsetX}px)` : undefined,
                transition: swipeOffsetX === 0 ? "transform 180ms ease-out" : "none",
              }}
            >
              {loading ? (
                <View className="p-10 items-center">
                  <Text className="text-xs font-bold text-[#9AA3B2]">
                    Loading page draft...
                  </Text>
                </View>
              ) : (
                <EditorStage
                  keepRatio={keepRatio}
                  shiftHeld={shiftHeld}
                  editingElementId={editingElementId}
                  cropElementId={cropElementId}
                  selectedChromeItemId={selectedChromeItemId}
                  onSelectChromeItem={(region, itemId) => {
                    setSelectedChromeItemId(itemId);
                    openDrawer(region === "navbar" ? "chrome.navbar" : "chrome.footer");
                  }}
                  onStartEditElement={(el: SiteElement) => {
                    if (el.kind === "text") setEditingElementId(el.id);
                    else if (el.kind === "image") setCropElementId(el.id);
                    else if (
                      (el.kind === "draw" ||
                        (el.kind === "path" && el.props.variant === "bezier")) &&
                      selectedSectionId
                    ) {
                      useEditorStore.getState().setInteractiveTool({
                        mode: el.kind === "draw" ? "draw" : "bezier",
                        sectionId: selectedSectionId,
                        elementId: el.id,
                      });
                    }
                  }}
                  onEndEditElement={() => setEditingElementId(null)}
                  onStartCropElement={(elId) => setCropElementId(elId)}
                  onEndCropElement={() => setCropElementId(null)}
                  onOpenReplaceImage={() => setAssetPickerMode("replace-image")}
                  onOpenToolDrawer={(toolId) => openDrawer(toolId)}
                  onGestureStateChange={setGestureActive}
                  sectionRefs={sectionRefs}
                  showGrid={!previewMode && showGrid}
                />
              )}
            </div>
          </div>

          {!previewMode && isWide && layersOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: 280,
                backgroundColor: "#111827",
                borderLeft: "1px solid #1F2937",
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              <View className="min-h-[44px] flex-row items-center justify-between border-b border-[#1F2937] px-3">
                <Text className="text-xs font-extrabold uppercase tracking-wider text-[#9AA3B2]">
                  Layers ({layerCount})
                </Text>
                <Pressable
                  onPress={() => setLayersOpen(false)}
                  accessibilityLabel="Close layers"
                  className="min-h-[36px] px-2 items-center justify-center"
                >
                  <Text className="text-xs font-bold text-[#9AA3B2]">Close</Text>
                </Pressable>
              </View>
              <Suspense fallback={null}>
                <LazyLayersPanel />
              </Suspense>
            </div>
          )}
        </div>

        {/* Narrow-screen Sliding Overlay Layers Drawer */}
        {!previewMode && !isWide && layersOpen && (
          <div
            onClick={() => setLayersOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 70,
              backgroundColor: "rgba(0,0,0,0.45)",
              display: "flex",
              justifyContent: "flex-end",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "82vw",
                maxWidth: 320,
                height: "100%",
                backgroundColor: "#111827",
                borderLeft: "1px solid #1F2937",
                display: "flex",
                flexDirection: "column",
                boxShadow: "-8px 0 32px rgba(0,0,0,0.55)",
              }}
            >
              <View className="min-h-[48px] flex-row items-center justify-between border-b border-[#1F2937] px-3">
                <Text className="text-xs font-extrabold uppercase tracking-wider text-[#9AA3B2]">
                  Layers ({layerCount})
                </Text>
                <Pressable
                  onPress={() => setLayersOpen(false)}
                  accessibilityLabel="Close layers"
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#1F2937] items-center justify-center"
                >
                  <Text className="text-xs font-bold text-[#9AA3B2]">Close</Text>
                </Pressable>
              </View>
              <Suspense fallback={null}>
                <LazyLayersPanel />
              </Suspense>
            </div>
          </div>
        )}

        {!previewMode && (
          <div
            onPointerDownCapture={() => {
              pointerDownInsideDrawerRef.current = true;
            }}
            onTouchStartCapture={() => {
              pointerDownInsideDrawerRef.current = true;
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onPointerCancel={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <PropertyDrawer
              tool={activeTool}
              ctx={toolCtx}
              onCancel={() => closeDrawer(false)}
              onApply={() => closeDrawer(true)}
            />

            {/* Sub-tools strip — Minimalist monochrome icons */}
            {subTools.length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  overflowX: "auto",
                  padding: "6px 8px",
                  backgroundColor: "#0E1015",
                  borderTop: "1px solid #1C1F26",
                  scrollbarWidth: "none",
                }}
              >
                {subTools.map((tool) => {
                  const IconComp = tool.icon;
                  const active = activeToolId === tool.id;
                  return (
                    <Pressable
                      key={tool.id}
                      onPress={() => {
                        if (tool.kind === "action") {
                          tool.run?.(toolCtx);
                        } else if (active) {
                          closeDrawer(true);
                        } else {
                          openDrawer(tool.id);
                        }
                      }}
                      accessibilityLabel={tool.label}
                      style={{
                        minWidth: 58,
                        height: 48,
                        borderRadius: 12,
                        borderWidth: active ? 1 : 0,
                        borderColor: active ? "rgba(255, 255, 255, 0.48)" : "transparent",
                        backgroundColor: active ? "#181B22" : "transparent",
                      }}
                      className="px-2 flex-col items-center justify-center gap-1 shrink-0 active:opacity-70"
                    >
                      <IconComp
                        size={18}
                        color={active ? "#FFFFFF" : "#D1D5DB"}
                      />
                      <Text
                        numberOfLines={1}
                        style={{ color: active ? "#FFFFFF" : "#9CA3AF" }}
                        className="text-[10px] font-semibold"
                      >
                        {tool.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </div>
            )}

            {/* Primary Tab Strip — Minimalist black bar with crisp white icons */}
            <div
              role="tablist"
              aria-label="Editor tool categories"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-around",
                height: 52,
                backgroundColor: "#090A0D",
                borderTop: "1px solid #1C1F26",
                paddingLeft: 6,
                paddingRight: 6,
                marginBottom: "var(--kb, 0px)",
              }}
            >
              {TABS.map((t) => {
                const meta = getEditorIconMeta(t.iconKey);
                const TabIcon = meta.icon;
                const active = activeTab === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      manualTabTsRef.current = Date.now();
                      if (activeToolId) closeDrawer(true);
                      setActiveTab(t.id);
                    }}
                    accessibilityLabel={t.label}
                    style={{
                      height: 36,
                      borderRadius: 999,
                      borderWidth: active ? 1 : 0,
                      borderColor: active ? "rgba(255, 255, 255, 0.52)" : "transparent",
                      backgroundColor: active ? "#14161C" : "transparent",
                    }}
                    className="flex-1 items-center justify-center mx-0.5 active:opacity-70"
                  >
                    <TabIcon size={18} color={active ? "#FFFFFF" : "#7A8291"} />
                  </Pressable>
                );
              })}
            </div>
          </div>
        )}

        <input
          ref={uploadInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/avif"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPendingUploadFile(file);
            e.target.value = "";
          }}
        />
        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImportJson(file);
            e.target.value = "";
          }}
        />

        {publishOpen && (
          <Suspense fallback={null}>
            <LazyPublishDialog
              visible={publishOpen}
              publishedDoc={publishedDoc}
              onClose={() => setPublishOpen(false)}
              onPublished={(verId) => {
                markPublished(verId);
                refreshPublishedDoc();
                showToast("Published live!", getPageRoute(currentSlug));
              }}
              onUnpublished={() => {
                markPublished(null);
                setPublishedDoc(null);
                showToast("Unpublished: reverted to built-in page");
              }}
            />
          </Suspense>
        )}

        {historyOpen && (
          <Suspense fallback={null}>
            <LazyHistoryModal
              visible={historyOpen}
              onClose={() => {
                setHistoryOpen(false);
                refreshPublishedDoc();
              }}
            />
          </Suspense>
        )}

      {assetPickerMode && (
        <View
          style={{
            position: "fixed" as never,
            inset: 0,
            backgroundColor: "rgba(11, 13, 17, 0.75)",
            zIndex: 200,
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View className="w-full max-w-lg h-[560px] max-h-[85vh] rounded-2xl bg-[#111827] border border-[#1F2937] overflow-hidden shadow-2xl">
            <View className="flex-row items-center justify-between border-b border-[#262B36] px-4 py-3">
              <Text className="text-sm font-black text-[#E6E9EF]">
                Select Asset
              </Text>
              <Pressable
                onPress={() => setAssetPickerMode(null)}
                className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-[#0F1115]"
              >
                <Text className="text-xs font-bold text-[#9AA3B2]">Close</Text>
              </Pressable>
            </View>
            <Suspense fallback={null}>
              <LazyAssetsPanel
                pickerLabel={
                  assetPickerMode === "page-bg"
                    ? "Pick full-page background image"
                    : assetPickerMode === "artboard-bg"
                    ? "Pick section background image"
                    : assetPickerMode === "replace-image"
                    ? "Pick replacement image"
                    : assetPickerMode.startsWith("texture")
                    ? "Pick texture image"
                    : "Pick image to insert"
                }
                onSelectAsset={(asset) => handleAssetPicked(asset)}
                onSelectBuiltin={(b) => handleBuiltinPicked(b)}
              />
            </Suspense>
          </View>
        </View>
      )}

      {pendingUploadFile && (
        <Suspense fallback={null}>
          <LazyUploadCompressionModal
            file={pendingUploadFile}
            onCancel={() => setPendingUploadFile(null)}
            onUploaded={(asset, summary) => {
              setPendingUploadFile(null);
              handleAssetPicked(asset, "insert");
              showToast(summary);
            }}
          />
        </Suspense>
      )}

      {helpOpen && (
        <View
          style={{
            position: "fixed" as never,
            inset: 0,
            backgroundColor: "rgba(11, 13, 17, 0.75)",
            zIndex: 210,
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View className="w-full max-w-sm rounded-2xl bg-[#181B22] border border-[#262B36] p-4 gap-3">
            <Text className="text-sm font-black text-[#E6E9EF]">
              Editor Shortcuts & Tips
            </Text>
            <Text className="text-xs text-[#9AA3B2]">
              Tap any element to edit it. Use Ctrl/Cmd+Z to undo, Ctrl/Cmd+D to duplicate, Arrow keys to nudge (Shift+Arrow for 10px), and Escape to cancel a drawer.
            </Text>
            <Pressable
              onPress={() => setHelpOpen(false)}
              className="min-h-[44px] rounded-xl bg-[#3B82F6] items-center justify-center"
            >
              <Text className="text-xs font-extrabold text-white">Got it</Text>
            </Pressable>
          </View>
        </View>
      )}

      {toast && (
        <View
          style={{
            position: "fixed" as never,
            bottom: 128,
            left: "50%" as never,
            transform: "translateX(-50%)" as never,
            zIndex: 250,
          }}
          className="flex-row items-center gap-3 rounded-2xl bg-[#181B22] border border-[#262B36] px-4 py-2.5 shadow-xl"
        >
          <Text className="text-xs font-bold text-[#E6E9EF]">{toast.text}</Text>
          {toast.href && (
            <Pressable
              onPress={() => {
                if (typeof window !== "undefined") {
                  window.open(toast.href, "_blank", "noopener,noreferrer");
                }
              }}
            >
              <Text className="text-xs font-extrabold text-[#3B82F6]">
                View live
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </div>
  );
}
