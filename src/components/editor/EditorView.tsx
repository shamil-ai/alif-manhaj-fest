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
  BookOpen,
  Eye,
  Laptop,
  Monitor,
  MonitorSmartphone,
  Redo2,
  Save,
  Shapes,
  Share2,
  Smartphone,
  Tablet,
  Type,
  Undo2,
  ZoomIn,
} from "@/components/ui/Icons";
import { EDITOR_THEME_VARS } from "@/components/editor/editorTheme";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { EditorStage } from "@/components/editor/EditorStage";
import { HtmlNavFooterDrawer } from "@/components/editor/HtmlNavFooterDrawer";
import { HtmlStyleDrawer, type HtmlDrawerSection } from "@/components/editor/HtmlStyleDrawer";
import { AnimationDrawer } from "@/components/editor/AnimationDrawer";
import type { LightroomSubTab } from "@/components/editor/LightroomAdjustPanel";
import {
  computeAutoFitZoom,
  getDeviceBadgeLabel,
} from "@/components/editor/responsiveDevices";
import {
  AlertTriangle,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  GridIcon,
  Home,
  ImageIcon,
  LayersIcon,
  MoreIcon,
  MoveIcon,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  SpinningLoader,
  Square,
  Upload,
  X,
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
const LazyResponsiveViewportPanel = lazy(() =>
  import("@/components/editor/ResponsiveViewportPanel").then((m) => ({
    default: m.ResponsiveViewportPanel,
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
  deleteGroupInDoc,
  duplicateGroupInDoc,
  getActiveArtboard,
  getActiveTargetIds,
  isWholeGroupActive,
  moveTargetElementsInDoc,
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
import {
  adminListVersions,
  autoEnableGitHubDirectSync,
} from "@/lib/api/siteEditorApi";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";
import { getBuiltinAsset, type BuiltinAssetEntry } from "@/lib/siteEditor/builtinAssets";
import { readHtmlElementsTree } from "@/lib/siteEditor/htmlBridge";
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
  { id: "animations", label: "Animations", iconKey: "tab.animations" },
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
  const initialized = useAuthStore((s) => s.initialized);
  const initializeAuth = useAuthStore((s) => s.initialize);
  const enterDevSuperAdmin = useAuthStore((s) => s.enterDevSuperAdmin);
  const homeData = useHomeData();

  useEffect(() => {
    initializeAuth().catch(() => {});
  }, [initializeAuth]);

  const loading = useEditorStore((s) => s.loading);
  const loadError = useEditorStore((s) => s.loadError);
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const pagesList = useEditorStore((s) => s.pagesList);
  const pageId = useEditorStore((s) => s.pageId);
  const publishedVersionId = useEditorStore((s) => s.publishedVersionId);
  const htmlMode = useEditorStore((s) => s.htmlMode);
  const htmlContent = useEditorStore((s) => s.htmlContent);
  const selectedHtmlElement = useEditorStore((s) => s.selectedHtmlElement);
  const selectHtmlElement = useEditorStore((s) => s.selectHtmlElement);
  const mutateSelectedHtmlElement = useEditorStore((s) => s.mutateSelectedHtmlElement);
  const mutateHtmlElementByEid = useEditorStore((s) => s.mutateHtmlElementByEid);
  const requestHtmlTextEdit = useEditorStore((s) => s.requestHtmlTextEdit);
  const requestScrollToHtmlEid = useEditorStore((s) => s.requestScrollToHtmlEid);
  const htmlLayerActionRequest = useEditorStore((s) => s.htmlLayerActionRequest);
  const setHtmlAnimMotionBoxActive = useEditorStore((s) => s.setHtmlAnimMotionBoxActive);
  const doc = useEditorStore((s) => s.doc);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const zoom = useEditorStore((s) => s.zoom);
  const viewportPresetId = useEditorStore((s) => s.viewportPresetId);
  const viewportWidth = useEditorStore((s) => s.viewportWidth);
  const autoFitViewport = useEditorStore((s) => s.autoFitViewport);
  const setAutoFitViewport = useEditorStore((s) => s.setAutoFitViewport);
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
  const tripleSync = useEditorStore((s) => s.tripleSync);
  const githubSyncState = useEditorStore((s) => s.githubSyncState);
  const syncFromGitHub = useEditorStore((s) => s.syncFromGitHub);
  const syncToGitHubNow = useEditorStore((s) => s.syncToGitHubNow);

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
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [htmlStyleSection, setHtmlStyleSection] =
    useState<HtmlDrawerSection | "animations" | null>(null);
  const [lrSubTab, setLrSubTab] = useState<LightroomSubTab>("light");
  const [htmlNavFooterOpen, setHtmlNavFooterOpen] = useState(false);
  const [htmlNavFooterRegion, setHtmlNavFooterRegion] = useState<"navbar" | "footer">("navbar");
  const [responsivePanelOpen, setResponsivePanelOpen] = useState(false);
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
  const nextHtmlTargetEidRef = useRef<string | null>(null);
  const nextHtmlUploadModeRef = useRef<"replace-image" | "insert" | null>(null);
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
  const isSuperAdmin = isSuperAdminRole(profile?.role_key);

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
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Prevent browser pull-to-refresh on Android Chrome while editor is open
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    if (Platform.OS === "web" && isSuperAdmin) {
      autoEnableGitHubDirectSync();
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
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    refreshPublishedDoc();
  }, [refreshPublishedDoc]);

  // Persist active tab in sessionStorage
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(TAB_STORAGE_KEY, activeTab);
    }
  }, [activeTab]);
  // Auto-switch tab on element selection unless user manually picked a tab or is in Adjust/Blend/Canvas
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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

  // Intentionally avoid auto-calling scrollIntoView when opening tool drawers
  // so the canvas/background never jumps unexpectedly on mobile or desktop.

  // Soft keyboard detection via visualViewport -> CSS var --kb
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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
      if (manual) {
        manualZoomRef.current = false;
        setAutoFitViewport(true);
      }
      setZoom(computeAutoFitZoom(viewportWidth, width, isWide, layersOpen));
    },
    [viewportWidth, isWide, layersOpen, width, setZoom, setAutoFitViewport]
  );

  const lastFittedRef = useRef<{ vw: number; w: number } | null>(null);
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    if (gestureActive || manualZoomRef.current || !autoFitViewport) return;
    const prev = lastFittedRef.current;
    if (!prev || prev.vw !== viewportWidth || Math.abs(prev.w - width) > 24) {
      lastFittedRef.current = { vw: viewportWidth, w: width };
      fitWidth(false);
    }
  }, [width, viewportWidth, autoFitViewport, gestureActive, fitWidth]);

  // Autosave & GitHub Auto-Sync with 1.5s debounce, 15s maxWait, backoff retry
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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
    const waitMs = elapsed >= 15_000 ? 0 : Math.min(1500, 15_000 - elapsed);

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
      setResponsivePanelOpen(false);
      if (activeToolId && activeToolId !== toolId) {
        endTransaction();
      }
      beginTransaction(tool?.label ?? "Edit");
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



  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    if (!htmlMode) {
      setHtmlStyleSection(null);
      setHtmlNavFooterOpen(false);
      return;
    }
    if (
      !selectedHtmlElement &&
      htmlStyleSection &&
      htmlStyleSection !== "elements" &&
      htmlStyleSection !== "canvas" &&
      htmlStyleSection !== "page-setup" &&
      htmlStyleSection !== "brand"
    ) {
      setHtmlStyleSection(null);
    }
  }, [htmlMode, selectedHtmlElement?.eid, htmlStyleSection]);

  // Auto-close open drawer if newly selected element doesn't match it
  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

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
        if (htmlStyleSection) {
          e.preventDefault();
          setHtmlStyleSection(null);
          return;
        }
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
          if (htmlMode) {
            selectHtmlElement(null);
          } else {
            selectElement(selectedSectionId, null);
          }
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

      if (htmlMode) {
        if (!selectedHtmlElement) return;
        if ((e.key === "Delete" || e.key === "Backspace") && !selectedHtmlElement.isProtected) {
          e.preventDefault();
          mutateSelectedHtmlElement("Delete element", { type: "delete" });
          return;
        }
        if (mod && e.key.toLowerCase() === "d" && !selectedHtmlElement.isProtected) {
          e.preventDefault();
          mutateSelectedHtmlElement("Duplicate element", { type: "duplicate" });
          return;
        }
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
        const enteredGid = useEditorStore.getState().enteredGroupId;
        const targetIds = new Set(getActiveTargetIds(ab, el, enteredGid));
        const wholeGroup = isWholeGroupActive(ab, el, enteredGid);
        const step = e.shiftKey ? 10 : 1;
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        commit(
          wholeGroup ? "Move group" : "Nudge element",
          (prev) => moveTargetElementsInDoc(prev, sec.id, breakpoint, targetIds, dx, dy),
          `nudge-${wholeGroup ? el.groupId : el.id}`
        );
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        const enteredGid = useEditorStore.getState().enteredGroupId;
        if (isWholeGroupActive(ab, el, enteredGid) && el.groupId) {
          commit("Delete group", (prev) =>
            deleteGroupInDoc(prev, sec.id, breakpoint, el.groupId!)
          );
          selectElement(sec.id, null);
          return;
        }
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
        const enteredGid = useEditorStore.getState().enteredGroupId;
        if (isWholeGroupActive(ab, el, enteredGid) && el.groupId) {
          let firstId: string | null = null;
          commit("Duplicate group", (prev) => {
            const res = duplicateGroupInDoc(prev, sec.id, breakpoint, el.groupId!, 16);
            firstId = res.firstElementId;
            return res.doc;
          });
          if (firstId) selectElement(sec.id, firstId);
          return;
        }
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
    htmlMode,
    htmlStyleSection,
    selectedHtmlElement,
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
    selectHtmlElement,
    mutateSelectedHtmlElement,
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

  const layerCount = useMemo(
    () =>
      htmlMode
        ? readHtmlElementsTree(htmlContent).length
        : doc.sections.reduce(
            (acc, sec) => acc + (getActiveArtboard(sec, breakpoint)?.elements.length ?? 0),
            0
          ),
    [htmlMode, htmlContent, doc.sections, breakpoint]
  );

  if (Platform.OS !== "web") {
    return (
      <View className="flex-1 items-center justify-center bg-[#000000] p-6">
        <Text className="text-base font-extrabold text-[#FFFFFF]">
          The visual page editor is web-only.
        </Text>
      </View>
    );
  }

  if (!initialized) {
    return (
      <View className="flex-1 items-center justify-center bg-[#090d16] p-6 gap-3">
        <SpinningLoader size={24} color="#FFFFFF" />
        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#94A3B8]">
          Checking editor permissions...
        </Text>
      </View>
    );
  }

  if (initialized && !isSuperAdmin) {
    const canLocalDev = isLocalDevHost();
    return (
      <View className="flex-1 items-center justify-center bg-[#090d16] p-6 gap-4">
        <Text className="text-lg font-black text-[#FFFFFF]">
          {profile ? "Super Admin Only" : "Super Admin Sign In Required"}
        </Text>
        <Text className="text-xs text-[#94A3B8] text-center max-w-sm">
          Only Super Admin accounts can access the Visual Site Editor.
        </Text>
        <View className="flex-row flex-wrap items-center justify-center gap-2.5">
          {canLocalDev && (
            <Pressable
              onPress={() => {
                enterDevSuperAdmin();
              }}
              className="min-h-[44px] items-center justify-center rounded-xl bg-[#38BDF8] px-5"
            >
              <Text className="text-xs font-extrabold text-[#090d16]">
                Dev Super Admin (Localhost)
              </Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/login?redirect=%2Feditor";
              } else {
                router.push("/login" as never);
              }
            }}
            className="min-h-[44px] items-center justify-center rounded-xl bg-[#FFFFFF] px-5"
          >
            <Text className="text-xs font-extrabold text-[#090d16]">Sign In</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/index.html";
              } else {
                router.replace("/" as never);
              }
            }}
            className="min-h-[44px] items-center justify-center rounded-xl border border-[#334155] bg-[#111827] px-4"
          >
            <Text className="text-xs font-bold text-[#FFFFFF]">Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const handleAddElement = (
    preset:
      | "text"
      | "heading"
      | "rect"
      | "cta-button"
      | "live-status"
  ) => {
    if (htmlMode) {
      const htmlPreset =
        preset === "heading"
          ? "heading"
          : preset === "cta-button"
          ? "button"
          : "text";
      mutateSelectedHtmlElement(`Insert ${htmlPreset}`, {
        type: "insert-element",
        preset: htmlPreset,
      });
      showToast(`Added ${htmlPreset} to page`);
      return;
    }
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

    if (htmlMode) {
      const resolvedUrl =
        (source.builtinId ? getBuiltinAsset(source.builtinId)?.url : undefined) ||
        (source.path ? resolveUnifiedAssetUrl(source.path) : undefined) ||
        source.path ||
        "";
      if (!resolvedUrl) {
        showToast("Asset URL unavailable");
        return;
      }
      const targetEid = nextHtmlTargetEidRef.current || selectedHtmlElement?.eid || null;
      nextHtmlTargetEidRef.current = null;
      nextHtmlUploadModeRef.current = null;
      if (mode === "replace-image" && targetEid) {
        mutateHtmlElementByEid(targetEid, "Replace image", {
          type: "set-image",
          src: resolvedUrl,
          alt: meta.alt ?? undefined,
        });
        showToast("Image replaced");
      } else {
        mutateSelectedHtmlElement("Insert image", {
          type: "insert-element",
          preset: "image",
          src: resolvedUrl,
          text: meta.alt ?? undefined,
        });
        showToast("Image inserted");
      }
      return;
    }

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
      { width: builtin.width, height: builtin.height, alt: builtin?.label ?? "Artwork" },
      modeOverride
    );
  };

  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  useEffect(() => {
    if (!htmlMode || !htmlLayerActionRequest) return;
    const { action, eid } = htmlLayerActionRequest;
    if (eid) {
      requestScrollToHtmlEid(eid);
    }
    if (!isWide && (action === "adjust" || action === "transform" || action === "edit-text")) {
      setLayersOpen(false);
    }
    if (action === "adjust") {
      setHtmlNavFooterOpen(false);
      setLrSubTab("light");
      setHtmlStyleSection("adjust");
    } else if (action === "transform") {
      setHtmlNavFooterOpen(false);
      setHtmlStyleSection("blend");
    } else if (action === "edit-text") {
      setHtmlNavFooterOpen(false);
      setHtmlStyleSection("text");
      setTimeout(() => requestHtmlTextEdit(), 60);
    } else if (action === "replace-image") {
      nextHtmlTargetEidRef.current = eid ?? selectedHtmlElement?.eid ?? null;
      nextHtmlUploadModeRef.current = "replace-image";
      setAssetPickerMode("replace-image");
    } else if (action === "add-image") {
      nextHtmlTargetEidRef.current = null;
      nextHtmlUploadModeRef.current = "insert";
      setAssetPickerMode("insert");
    }
  }, [htmlLayerActionRequest?.ts]);

  useEffect(() => {
    setHtmlAnimMotionBoxActive(
      Boolean(htmlMode && (htmlStyleSection === "animations" || activeTab === "animations"))
    );
  }, [htmlMode, htmlStyleSection, activeTab, setHtmlAnimMotionBoxActive]);

  const handleBackToHome = () => {
    if (
      dirty &&
      typeof window !== "undefined" &&
      !window.confirm("You have unsaved draft changes. Leave the editor and return Home?")
    ) {
      return;
    }
    try {
      router.replace("/" as never);
    } catch {
      // Fallback handled below
    }
    if (typeof window !== "undefined") {
      setTimeout(() => {
        if (window.location.pathname.startsWith("/editor")) {
          window.location.assign("/");
        }
      }, 60);
    }
  };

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
    htmlMode,
    selectedHtmlElement,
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
    onToggleResponsivePanel: () => {
      if (activeToolId) closeDrawer(true);
      setResponsivePanelOpen((v) => !v);
    },
    keepRatio,
    onToggleKeepRatio: () => setKeepRatio((v) => !v),
    homeData,
    ensureEditableArtboard,
  };

  const subTools = getToolsFor(activeTab, toolCtx).filter(Boolean);
  const activeTool = activeToolId ? getToolById(activeToolId) : undefined;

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
        if (responsivePanelOpen) setResponsivePanelOpen(false);
        if (htmlNavFooterOpen) setHtmlNavFooterOpen(false);
      }}
      onWheel={(e) => {
        if (e.ctrlKey || e.metaKey) {
          e.preventDefault();
          manualZoomRef.current = true;
          setZoom(zoom + (e.deltaY < 0 ? 0.1 : -0.1));
        }
      }}
    >
      {/* Minimalist 2-Row Monochrome Black & White Icon Bar */}
        {!previewMode && (
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "#000000",
              borderBottom: "1px solid #262626",
              position: "relative",
              zIndex: 60,
            }}
          >
            {/* Row 1: Home | + Add | Save | Publish | Quotes | More */}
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
              {/* 0. Home */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  handleBackToHome();
                }}
                accessibilityLabel="Back to Home"
                className="min-h-[38px] min-w-[38px] flex-row items-center gap-1 justify-center rounded-lg px-2 active:opacity-70"
              >
                <Home size={17} color={getEditorIconMeta("nav.home").color} />
              </Pressable>

              {/* 1. + Add */}
              <Pressable
                onPress={() => {
                  const next = !addMenuOpen;
                  closeAllMenus();
                  setAddMenuOpen(next);
                }}
                accessibilityLabel="Add element or page"
                className="min-h-[38px] min-w-[44px] flex-row items-center gap-1 justify-center rounded-lg px-2 active:opacity-70"
              >
                <Plus size={18} color={getEditorIconMeta("action.add").color} />
                <Text className="text-[11px] font-bold text-white">Add</Text>
              </Pressable>

              {/* 2. Save */}
              <Pressable
                onPress={() => {
                  const next = !saveMenuOpen;
                  closeAllMenus();
                  setSaveMenuOpen(next);
                }}
                accessibilityLabel="Save & triple sync"
                className="min-h-[38px] min-w-[44px] flex-row items-center gap-1 justify-center rounded-lg px-2 active:opacity-70 relative"
              >
                {saveStatus === "saving" ? (
                  <SpinningLoader size={16} color={getEditorIconMeta("action.save").color} />
                ) : (
                  <Save size={17} color={getEditorIconMeta("action.save").color} />
                )}
                <Text className="text-[11px] font-bold text-white">Save</Text>
                <span
                  style={{
                    position: "absolute",
                    top: 6,
                    right: 4,
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: dirty ? "#A1A1AA" : "#FFFFFF",
                  }}
                />
              </Pressable>

              {/* 3. Publish (High-contrast inverted White CTA) */}
              <Pressable
                onPress={() => {
                  const next = !publishOpen;
                  closeAllMenus();
                  setPublishOpen(next);
                }}
                accessibilityLabel="Publish and sync"
                style={{
                  height: 32,
                  paddingHorizontal: 10,
                  borderRadius: 8,
                  backgroundColor: "#FFFFFF",
                }}
                className="flex-row items-center gap-1 justify-center active:opacity-80"
              >
                <Upload size={15} color="#000000" />
                <Text className="text-[11px] font-extrabold text-[#000000]">
                  Publish
                </Text>
              </Pressable>

              {/* 4. Quotes */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  if (htmlMode) {
                    setHtmlNavFooterOpen(false);
                    setHtmlStyleSection("elements");
                  } else {
                    openDrawer("text.quotes");
                  }
                }}
                accessibilityLabel="Insert element or quote"
                className="min-h-[38px] min-w-[38px] items-center justify-center rounded-lg active:opacity-70"
              >
                <Quote size={17} color={getEditorIconMeta("text.quotes").color} />
              </Pressable>

              {/* 5. More (3 dots) */}
              <Pressable
                onPress={() => {
                  const next = !moreMenuOpen;
                  closeAllMenus();
                  setMoreMenuOpen(next);
                }}
                accessibilityLabel="More options"
                className="min-h-[38px] min-w-[38px] items-center justify-center rounded-lg active:opacity-70"
              >
                <MoreIcon size={18} color={getEditorIconMeta("action.more").color} />
              </Pressable>
            </div>

            {/* Row 2: Page Pill | Undo | Redo | Next | Move | Zoom | Grid | Layers */}
            <div
              style={{
                minHeight: 44,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 4,
                overflowX: "auto",
                paddingLeft: 6,
                paddingRight: 6,
                paddingBottom: 4,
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
                  borderColor: "#FFFFFF",
                  backgroundColor: "#121212",
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  height: 32,
                }}
                className="items-center justify-center active:opacity-80 shrink-0"
              >
                <Text
                  numberOfLines={1}
                  style={{ maxWidth: 82 }}
                  className="text-[10px] font-extrabold text-white tracking-tight"
                >
                  {pagesList.length > 1
                    ? `${currentPageTitle} ${currentPageIdx + 1}/${pagesList.length}`
                    : currentPageTitle}
                </Text>
              </Pressable>

              {/* Active Device Viewport Badge */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  if (activeToolId) closeDrawer(true);
                  setActiveTab("pages");
                  setResponsivePanelOpen((v) => !v);
                }}
                accessibilityLabel="Active viewport device"
                style={{
                  borderWidth: 1,
                  borderColor: responsivePanelOpen ? "#FFFFFF" : "#262626",
                  backgroundColor: responsivePanelOpen ? "#FFFFFF" : "#121212",
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  height: 30,
                }}
                className="flex-row items-center gap-1 justify-center active:opacity-80 shrink-0"
              >
                {breakpoint === "desktop" ? (
                  <Laptop
                    size={12}
                    color={responsivePanelOpen ? "#000000" : "#FFFFFF"}
                  />
                ) : breakpoint === "tablet" ? (
                  <Tablet
                    size={12}
                    color={responsivePanelOpen ? "#000000" : "#FFFFFF"}
                  />
                ) : (
                  <Smartphone
                    size={12}
                    color={responsivePanelOpen ? "#000000" : "#FFFFFF"}
                  />
                )}
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: responsivePanelOpen ? "#000000" : "#A1A1AA",
                    maxWidth: 96,
                  }}
                >
                  {getDeviceBadgeLabel(viewportPresetId, viewportWidth)}
                </Text>
              </Pressable>

              {/* Live GitHub Two-Way Sync Indicator + Sync from GitHub + Retry */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  flexShrink: 0,
                }}
              >
                <View
                  style={{
                    borderWidth: 1,
                    borderColor:
                      githubSyncState.phase === "error"
                        ? "#EF4444"
                        : githubSyncState.phase === "synced"
                        ? "#22C55E"
                        : "#262626",
                    backgroundColor: "#121212",
                    borderRadius: 999,
                    paddingHorizontal: 8,
                    height: 30,
                  }}
                  className="flex-row items-center gap-1.5 justify-center shrink-0"
                >
                  {githubSyncState.phase === "loading" ||
                  githubSyncState.phase === "syncing" ? (
                    <SpinningLoader size={11} color="#FFFFFF" />
                  ) : githubSyncState.phase === "error" ? (
                    <AlertTriangle size={11} color="#F87171" />
                  ) : (
                    <CheckCircle size={11} color="#4ADE80" />
                  )}
                  <Text
                    numberOfLines={1}
                    style={{ maxWidth: githubSyncState.phase === "error" ? 260 : 165 }}
                    className="text-[10px] font-bold text-white"
                  >
                    {githubSyncState.phase === "loading"
                      ? "Loading page..."
                      : githubSyncState.phase === "syncing"
                      ? "Syncing to GitHub..."
                      : githubSyncState.phase === "error"
                      ? githubSyncState.message || "GitHub Sync Error"
                      : githubSyncState.message || "Synced with GitHub ✓"}
                  </Text>
                </View>

                {githubSyncState.phase === "error" && (
                  <Pressable
                    onPress={() => {
                      closeAllMenus();
                      void syncToGitHubNow().then((ok) => {
                        if (ok) showToast("Synced with GitHub ✓");
                      });
                    }}
                    accessibilityLabel="Retry GitHub Sync"
                    style={{
                      borderWidth: 1,
                      borderColor: "#F87171",
                      backgroundColor: "#2A1215",
                      borderRadius: 999,
                      paddingHorizontal: 8,
                      height: 30,
                    }}
                    className="items-center justify-center active:opacity-80 shrink-0"
                  >
                    <Text className="text-[10px] font-extrabold text-[#FCA5A5]">
                      Retry
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => {
                    closeAllMenus();
                    void syncFromGitHub().then(() => {
                      showToast("Pulled latest from GitHub");
                    });
                  }}
                  accessibilityLabel="Sync from GitHub"
                  style={{
                    borderWidth: 1,
                    borderColor: "#262626",
                    backgroundColor: "#121212",
                    borderRadius: 999,
                    paddingHorizontal: 8,
                    height: 30,
                  }}
                  className="flex-row items-center gap-1 justify-center active:opacity-80 shrink-0"
                >
                  <RefreshCw size={11} color="#FFFFFF" />
                  <Text className="text-[10px] font-bold text-white">
                    Sync from GitHub
                  </Text>
                </Pressable>
              </div>

              {/* 2. Prominent Undo */}
              <Pressable
                onPress={() => {
                  const lbl = undo();
                  if (lbl) showToast(`Undid: ${lbl}`);
                }}
                disabled={!canUndo}
                accessibilityLabel={undoLabel ? `Undo: ${undoLabel}` : "Undo"}
                style={{
                  height: 32,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: canUndo ? "#FFFFFF" : "#262626",
                  backgroundColor: canUndo ? "#141414" : "#0A0A0A",
                  opacity: canUndo ? 1 : 0.4,
                }}
                className="flex-row items-center gap-1 justify-center active:opacity-75 shrink-0"
              >
                <Undo2
                  size={15}
                  color={canUndo ? getEditorIconMeta("action.undo").color : "#71717A"}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "800",
                    color: canUndo ? "#FFFFFF" : "#71717A",
                  }}
                >
                  Undo
                </Text>
              </Pressable>

              {/* 3. Prominent Redo */}
              <Pressable
                onPress={() => {
                  const lbl = redo();
                  if (lbl) showToast(`Redid: ${lbl}`);
                }}
                disabled={!canRedo}
                accessibilityLabel={redoLabel ? `Redo: ${redoLabel}` : "Redo"}
                style={{
                  height: 32,
                  paddingHorizontal: 8,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: canRedo ? "#FFFFFF" : "#262626",
                  backgroundColor: canRedo ? "#141414" : "#0A0A0A",
                  opacity: canRedo ? 1 : 0.4,
                }}
                className="flex-row items-center gap-1 justify-center active:opacity-75 shrink-0"
              >
                <Redo2
                  size={15}
                  color={canRedo ? getEditorIconMeta("action.redo").color : "#71717A"}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "800",
                    color: canRedo ? "#FFFFFF" : "#71717A",
                  }}
                >
                  Redo
                </Text>
              </Pressable>

              {/* 4. Next Page (Inverted high-contrast pill) */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  if (pagesList.length > 1) {
                    goPageDelta(1);
                  } else {
                    setActiveTab("pages");
                    openDrawer("pages.switch");
                  }
                }}
                accessibilityLabel="Next page"
                style={{
                  height: 32,
                  paddingHorizontal: 9,
                  borderRadius: 8,
                  backgroundColor: "#FFFFFF",
                  borderWidth: 1,
                  borderColor: "#FFFFFF",
                }}
                className="flex-row items-center gap-0.5 justify-center active:opacity-80 shrink-0"
              >
                <Text
                  style={{ fontSize: 10, fontWeight: "800", color: "#000000" }}
                >
                  Next
                </Text>
                <ChevronRight size={14} color="#000000" />
              </Pressable>

              {/* 5. Move / Nudge */}
              <Pressable
                onPress={() => {
                  closeAllMenus();
                  if (htmlMode) {
                    if (!selectedHtmlElement) {
                      showToast("Tap an element on the page to edit it");
                      return;
                    }
                    setHtmlStyleSection("box");
                    return;
                  }
                  if (!selectedElement) {
                    showToast("Select an element on the canvas to move it");
                    return;
                  }
                  openDrawer(
                    selectedElement.kind === "text"
                      ? "text.position"
                      : "el.position"
                  );
                }}
                accessibilityLabel="Move or nudge selected element"
                style={{
                  height: 32,
                  paddingHorizontal: 7,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: (htmlMode ? selectedHtmlElement : selectedElement)
                    ? "#FFFFFF"
                    : "#262626",
                  backgroundColor: "#121212",
                  opacity: (htmlMode ? selectedHtmlElement : selectedElement) ? 1 : 0.55,
                }}
                className="flex-row items-center gap-1 justify-center active:opacity-75 shrink-0"
              >
                <MoveIcon size={14} color={getEditorIconMeta("align.nudge").color} />
                <Text
                  style={{ fontSize: 10, fontWeight: "700", color: "#FFFFFF" }}
                >
                  Move
                </Text>
              </Pressable>

              {/* 6. Zoom */}
              <Pressable
                onPress={() => {
                  const next = !zoomOpen;
                  closeAllMenus();
                  setZoomOpen(next);
                }}
                accessibilityLabel="Zoom controls"
                className="min-h-[34px] min-w-[34px] items-center justify-center rounded-lg active:opacity-70 shrink-0"
              >
                <ZoomIn size={17} color={getEditorIconMeta("action.zoom").color} />
              </Pressable>

              {/* 7. Grid */}
              <Pressable
                onPress={() => setShowGrid((g) => !g)}
                accessibilityLabel="Toggle grid"
                style={{
                  backgroundColor: showGrid ? "#FFFFFF" : "transparent",
                }}
                className="min-h-[34px] min-w-[34px] items-center justify-center rounded-lg active:opacity-70 shrink-0"
              >
                <GridIcon
                  size={17}
                  color={showGrid ? "#000000" : getEditorIconMeta("action.grid").color}
                />
              </Pressable>

              {/* 8. Layers */}
              <Pressable
                onPress={() => setLayersOpen((v) => !v)}
                accessibilityLabel="Toggle layers"
                style={{
                  backgroundColor: layersOpen ? "#FFFFFF" : "transparent",
                }}
                className="min-h-[34px] min-w-[36px] items-center justify-center rounded-lg active:opacity-70 relative shrink-0"
              >
                <LayersIcon
                  size={17}
                  color={layersOpen ? "#000000" : getEditorIconMeta("action.layers").color}
                />
                {layerCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: 2,
                      right: 2,
                      fontSize: 9,
                      fontWeight: 800,
                      color: layersOpen ? "#000000" : "#FFFFFF",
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
                  backgroundColor: "#0A0A0A",
                  border: "1px solid #262626",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.7)",
                }}
              >
                {(htmlMode
                  ? [
                      {
                        label: "Heading",
                        icon: Type,
                        color: getEditorIconMeta("text.addHeading").color,
                        action: () => handleAddElement("heading"),
                      },
                      {
                        label: "Paragraph",
                        icon: Type,
                        color: getEditorIconMeta("text.addBody").color,
                        action: () => handleAddElement("text"),
                      },
                      {
                        label: "Button",
                        icon: Square,
                        color: getEditorIconMeta("el.addButton").color,
                        action: () => handleAddElement("cta-button"),
                      },
                      {
                        label: "Glass Card",
                        icon: Shapes,
                        color: getEditorIconMeta("el.glassEffects").color,
                        action: () => {
                          mutateSelectedHtmlElement("Insert glass card", {
                            type: "insert-element",
                            preset: "card",
                          });
                          showToast("Added glass card");
                        },
                      },
                      {
                        label: "Countdown Box",
                        icon: Sparkles,
                        color: getEditorIconMeta("el.addLiveData").color,
                        action: () => {
                          mutateSelectedHtmlElement("Insert countdown", {
                            type: "insert-element",
                            preset: "countdown",
                          });
                          showToast("Added countdown box");
                        },
                      },
                      {
                        label: "Image upload",
                        icon: Upload,
                        color: getEditorIconMeta("el.addImage").color,
                        action: () => uploadInputRef.current?.click(),
                      },
                      {
                        label: "From gallery",
                        icon: ImageIcon,
                        color: getEditorIconMeta("el.gallery").color,
                        action: () => setAssetPickerMode("insert"),
                      },
                      {
                        label: "New custom page",
                        icon: Plus,
                        color: getEditorIconMeta("pages.add").color,
                        action: () => {
                          void createCustomPage("Custom Page");
                        },
                      },
                    ]
                  : [
                      {
                        label: "Text",
                        icon: Type,
                        color: getEditorIconMeta("text.addText").color,
                        action: () => handleAddElement("text"),
                      },
                      {
                        label: "Heading",
                        icon: Type,
                        color: getEditorIconMeta("text.addHeading").color,
                        action: () => handleAddElement("heading"),
                      },
                      {
                        label: "Shape",
                        icon: Shapes,
                        color: getEditorIconMeta("el.addRect").color,
                        action: () => handleAddElement("rect"),
                      },
                      {
                        label: "Image upload",
                        icon: Upload,
                        color: getEditorIconMeta("el.addImage").color,
                        action: () => uploadInputRef.current?.click(),
                      },
                      {
                        label: "From gallery",
                        icon: ImageIcon,
                        color: getEditorIconMeta("el.gallery").color,
                        action: () => setAssetPickerMode("insert"),
                      },
                      {
                        label: "Live data",
                        icon: Sparkles,
                        color: getEditorIconMeta("el.addLiveData").color,
                        action: () => handleAddElement("live-status"),
                      },
                      {
                        label: "Button",
                        icon: Square,
                        color: getEditorIconMeta("el.addButton").color,
                        action: () => handleAddElement("cta-button"),
                      },
                      {
                        label: "New custom page",
                        icon: Plus,
                        color: getEditorIconMeta("pages.add").color,
                        action: () => {
                          void createCustomPage("Custom Page");
                        },
                      },
                    ]
                ).map((item) => {
                  const ItemIcon = item.icon;
                  return (
                    <Pressable
                      key={item.label}
                      onPress={() => {
                        setAddMenuOpen(false);
                        item.action();
                      }}
                      className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                    >
                      <ItemIcon size={15} color={item.color} />
                      <Text className="text-xs font-bold text-white">
                        {item?.label ?? ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </div>
            )}

            {/* Save Menu Popover */}
            {saveMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: 46,
                  left: "14%",
                  width: 224,
                  backgroundColor: "#0A0A0A",
                  border: "1px solid #262626",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.7)",
                }}
              >
                <View className="px-3 py-2 border-b border-[#262626] mb-1 gap-1.5">
                  <Text className="text-[10px] font-bold text-[#A1A1AA]">
                    Status: {statusText}
                  </Text>
                  <View className="flex-row flex-wrap gap-1">
                    {(
                      [
                        { label: "Supabase", st: tripleSync.supabase },
                        { label: "Local", st: tripleSync.localFile },
                        { label: "GitHub", st: tripleSync.github },
                      ] as const
                    ).map(({ label, st }) => (
                      <View
                        key={label}
                        className="flex-row items-center gap-1 rounded-md px-1.5 py-0.5 border border-[#262626]"
                        style={{ backgroundColor: "#121212" }}
                      >
                        {st.state === "ok" ? (
                          <CheckCircle size={10} color="#FFFFFF" />
                        ) : st.state === "error" ? (
                          <AlertTriangle size={10} color="#FFFFFF" />
                        ) : st.state === "syncing" ? (
                          <SpinningLoader size={10} color="#FFFFFF" />
                        ) : (
                          <Clock size={10} color="#A1A1AA" />
                        )}
                        <Text className="text-[9px] font-bold text-[#FFFFFF]">
                          {label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    void saveDraft();
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Save size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Save & Sync to GitHub
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    void syncFromGitHub().then(() => {
                      showToast("Synced from GitHub");
                    });
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <RefreshCw size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Sync from GitHub
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    setPublishOpen(true);
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <SlidersHorizontal size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    GitHub & Publish Settings
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    handleExportJson();
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Download size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Export JSON
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setSaveMenuOpen(false);
                    importInputRef.current?.click();
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Upload size={15} color="#FFFFFF" />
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
                  width: 210,
                  backgroundColor: "#0A0A0A",
                  border: "1px solid #262626",
                  borderRadius: 12,
                  padding: 6,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.7)",
                }}
              >
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    handleBackToHome();
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <ChevronLeft size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Back to Home
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setPreviewMode(true);
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Eye size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Preview mode
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    handleOpenLiveSite();
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <ExternalLink size={15} color="#FFFFFF" />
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
                    className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                  >
                    <Redo2 size={15} color="#FFFFFF" />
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
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <GridIcon size={15} color={snapEnabled ? "#FFFFFF" : "#A1A1AA"} />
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
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <SlidersHorizontal size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Page settings
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    fitWidth(true);
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <RotateCcw size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Reset zoom
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setHistoryOpen(true);
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Clock size={15} color="#FFFFFF" />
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
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Monitor size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    Fullscreen
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    setHelpOpen(true);
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <Sparkles size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">Help</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMoreMenuOpen(false);
                    if (typeof window !== "undefined") {
                      window.open("/docs/Editor-User-Manual.pdf", "_blank", "noopener,noreferrer");
                    }
                  }}
                  className="min-h-[40px] px-3 flex-row items-center gap-2.5 rounded-lg hover:bg-[#141414]"
                >
                  <BookOpen size={15} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-[#FFFFFF]">
                    User Manual (PDF)
                  </Text>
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
                  backgroundColor: "#0A0A0A",
                  border: "1px solid #262626",
                  borderRadius: 12,
                  padding: 12,
                  zIndex: 100,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.7)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 8,
                  }}
                >
                  <Text className="text-[11px] font-extrabold text-white">
                    Zoom
                  </Text>
                  <EditableNumberValue
                    value={Math.round(zoom * 100)}
                    min={12}
                    max={300}
                    step={1}
                    unit="%"
                    ariaLabel="Zoom percentage value"
                    onChange={(nextPct) => {
                      manualZoomRef.current = true;
                      setAutoFitViewport(false);
                      setZoom(nextPct / 100);
                    }}
                  />
                </div>
                <input
                  type="range"
                  min={12}
                  max={300}
                  step={5}
                  value={Math.round(zoom * 100)}
                  aria-label="Zoom percentage"
                  onChange={(e) => {
                    manualZoomRef.current = true;
                    setAutoFitViewport(false);
                    setZoom(Number(e.target.value) / 100);
                  }}
                  style={{ width: "100%", marginBottom: 10, accentColor: "#FFFFFF" }}
                />
                <div style={{ display: "flex", gap: 6 }}>
                  <Pressable
                    onPress={() => {
                      fitWidth(true);
                      setZoomOpen(false);
                    }}
                    className="flex-1 min-h-[36px] rounded-lg border border-[#262626] bg-[#121212] items-center justify-center"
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
                    className="flex-1 min-h-[36px] rounded-lg border border-[#FFFFFF] bg-[#FFFFFF] items-center justify-center"
                  >
                    <Text className="text-[11px] font-extrabold text-[#000000]">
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
              backgroundColor: "#000000",
              borderBottom: "1px solid #262626",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 12px",
            }}
          >
            <Text className="text-xs font-extrabold text-white">
              Preview Mode
            </Text>
            <Pressable
              onPress={() => setPreviewMode(false)}
              accessibilityLabel="Exit preview"
              className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] flex-row items-center gap-1.5 justify-center"
            >
              <X size={13} color="#000000" />
              <Text className="text-xs font-extrabold text-[#000000]">
                Back to Edit
              </Text>
            </Pressable>
          </div>
        )}

        {/* Conflict / Error Banners */}
        {conflict && (
          <View className="flex-row items-center justify-between bg-[#121212] border-b border-[#333333] px-3 py-2">
            <Text className="text-xs font-bold text-[#FFFFFF] flex-1">
              Draft changed in another session.
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => void reloadLatestDraft()}
                className="min-h-[36px] px-3 rounded-lg border border-[#333333] bg-[#0A0A0A] items-center justify-center"
              >
                <Text className="text-[11px] font-bold text-[#FFFFFF]">
                  Reload
                </Text>
              </Pressable>
              <Pressable
                onPress={() => void overwriteDraftAfterConflict()}
                className="min-h-[36px] px-3 rounded-lg bg-[#FFFFFF] items-center justify-center"
              >
                <Text className="text-[11px] font-extrabold text-[#000000]">
                  Overwrite
                </Text>
              </Pressable>
            </View>
          </View>
        )}
        {loadError && (
          <View className="bg-[#121212] border-b border-[#333333] px-3 py-2 flex-row items-center gap-2">
            <AlertTriangle size={14} color="#FFFFFF" />
            <Text className="text-xs font-bold text-[#FFFFFF] flex-1">
              {loadError}
            </Text>
          </View>
        )}
        {!previewMode &&
          ((activeArtboard && computeArtboardFxWeight(activeArtboard) > 40) ||
            (selectedElement && computeElementFxWeight(selectedElement) > 10)) && (
            <View className="bg-[#121212] border-b border-[#262626] px-3 py-1.5">
              <Text className="text-[11px] font-bold text-[#A1A1AA]">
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
              if (gestureActive) return;
              const el = e.target as HTMLElement | null;
              if (el?.closest?.('[data-canva-selection="true"], [data-element-id]')) {
                return;
              }
              (pointerGestures as { onPointerDown?: (ev: React.PointerEvent<HTMLElement>) => void }).onPointerDown?.(e);
            }}
            onPointerMove={(e) => {
              if (gestureActive) return;
              const el = e.target as HTMLElement | null;
              if (el?.closest?.('[data-canva-selection="true"], [data-element-id]')) {
                return;
              }
              (pointerGestures as { onPointerMove?: (ev: React.PointerEvent<HTMLElement>) => void }).onPointerMove?.(e);
            }}
            onPointerUp={(e) => {
              if (gestureActive) return;
              (pointerGestures as { onPointerUpOrCancel?: (ev: React.PointerEvent<HTMLElement>, isEmpty?: boolean) => void }).onPointerUpOrCancel?.(e);
            }}
            onPointerCancel={(e) => {
              (pointerGestures as { onPointerUpOrCancel?: (ev: React.PointerEvent<HTMLElement>, isEmpty?: boolean) => void }).onPointerUpOrCancel?.(e);
            }}
            style={{
              flex: 1,
              overflowX: "hidden",
              overflowY: gestureActive ? "hidden" : "auto",
              overscrollBehavior: gestureActive ? "none" : "contain",
              touchAction: gestureActive ? "none" : "pan-y",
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
                <View className="p-10 items-center gap-3">
                  <SpinningLoader size={22} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-[#A1A1AA]">
                    Loading page draft...
                  </Text>
                </View>
              ) : (
                <EditorStage
                  keepRatio={keepRatio}
                  shiftHeld={shiftHeld}
                  editingElementId={editingElementId}
                  cropElementId={cropElementId}
                  previewMode={previewMode}
                  onOpenHtmlStyleInspector={() => {
                    if (activeToolId) closeDrawer(true);
                    setHtmlNavFooterOpen(false);
                    setHtmlStyleSection("all");
                  }}
                  onStartEditElement={(el: SiteElement) => {
                    if (el.kind === "text") setEditingElementId(el.id);
                    else if (el.kind === "image") setCropElementId(el.id);
                    else if (el.kind === "smart") {
                      openDrawer("smart.edit");
                    } else if (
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
                backgroundColor: "#0A0A0A",
                borderLeft: "1px solid #262626",
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
              }}
            >
              <View className="min-h-[44px] flex-row items-center justify-between border-b border-[#262626] px-3">
                <Text className="text-xs font-extrabold uppercase tracking-wider text-[#FFFFFF]">
                  Layers ({layerCount})
                </Text>
                <Pressable
                  onPress={() => setLayersOpen(false)}
                  accessibilityLabel="Close layers"
                  className="min-h-[36px] px-2 flex-row items-center gap-1 justify-center rounded-lg bg-[#121212] border border-[#262626]"
                >
                  <X size={13} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-[#FFFFFF]">Close</Text>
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
              backgroundColor: "rgba(0,0,0,0.65)",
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
                backgroundColor: "#0A0A0A",
                borderLeft: "1px solid #262626",
                display: "flex",
                flexDirection: "column",
                boxShadow: "-8px 0 32px rgba(0,0,0,0.75)",
              }}
            >
              <View className="min-h-[48px] flex-row items-center justify-between border-b border-[#262626] px-3">
                <Text className="text-xs font-extrabold uppercase tracking-wider text-[#FFFFFF]">
                  Layers ({layerCount})
                </Text>
                <Pressable
                  onPress={() => setLayersOpen(false)}
                  accessibilityLabel="Close layers"
                  className="min-h-[36px] px-2.5 rounded-lg bg-[#121212] border border-[#262626] flex-row items-center gap-1 justify-center"
                >
                  <X size={13} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-[#FFFFFF]">Close</Text>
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
            {htmlMode && htmlNavFooterOpen ? (
              <HtmlNavFooterDrawer
                visible={htmlNavFooterOpen}
                initialRegion={htmlNavFooterRegion}
                onClose={() => setHtmlNavFooterOpen(false)}
                onShowToast={(m) => showToast(m)}
              />
            ) : htmlMode && htmlStyleSection === "animations" ? (
              <AnimationDrawer
                onClose={() => {
                  setHtmlStyleSection(null);
                  setHtmlAnimMotionBoxActive(false);
                }}
                onShowToast={(m) => showToast(m)}
              />
            ) : htmlMode && htmlStyleSection ? (
              <HtmlStyleDrawer
                visible={Boolean(htmlStyleSection)}
                initialSection={htmlStyleSection === "animations" ? "all" : htmlStyleSection}
                initialLrSubTab={lrSubTab}
                onClose={() => setHtmlStyleSection(null)}
                onOpenAssetPicker={() => {
                  nextHtmlTargetEidRef.current = selectedHtmlElement?.eid ?? null;
                  nextHtmlUploadModeRef.current = "replace-image";
                  setAssetPickerMode("replace-image");
                }}
                onTriggerUpload={() => {
                  nextHtmlTargetEidRef.current = selectedHtmlElement?.eid ?? null;
                  nextHtmlUploadModeRef.current = "replace-image";
                  uploadInputRef.current?.click();
                }}
                onInsertImagePicker={() => {
                  nextHtmlTargetEidRef.current = null;
                  nextHtmlUploadModeRef.current = "insert";
                  setAssetPickerMode("insert");
                }}
              />
            ) : (
              <PropertyDrawer
                tool={activeTool}
                ctx={toolCtx}
                onCancel={() => closeDrawer(false)}
                onApply={() => closeDrawer(true)}
              />
            )}

            {responsivePanelOpen && (
              <Suspense fallback={null}>
                <LazyResponsiveViewportPanel
                  visible={responsivePanelOpen}
                  onClose={() => setResponsivePanelOpen(false)}
                  onTriggerAutoFit={() => fitWidth(true)}
                  onShowToast={showToast}
                />
              </Suspense>
            )}

            {/* Sub-tools strip — Color-coded icons from editorIcons.ts */}
            {subTools.length > 0 && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  overflowX: "auto",
                  padding: "6px 8px",
                  backgroundColor: "#0A0A0A",
                  borderTop: "1px solid #262626",
                  scrollbarWidth: "none",
                }}
              >
                {subTools.map((tool) => {
                  const IconComp = tool.icon ?? Sparkles;
                  const iconColor = tool.iconColor ?? "#FFFFFF";
                  const iconTint = tool.iconBgTint ?? hexToRgbaTint(iconColor, 0.16);
                  const active =
                    activeToolId === tool.id ||
                    (tool.id === "pages.responsive" && responsivePanelOpen) ||
                    (htmlMode && tool.id === "pages.chrome" && htmlNavFooterOpen) ||
                    (htmlMode && tool.id === "pages.add" && htmlStyleSection === "elements") ||
                    (htmlMode && tool.id === "pages.setup" && htmlStyleSection === "page-setup") ||
                    (htmlMode &&
                      (tool.id === "pages.brandKit" || tool.id === "canvas.brandKit") &&
                      htmlStyleSection === "brand") ||
                    (htmlMode && tool.id === "canvas.bg" && htmlStyleSection === "canvas") ||
                    (htmlMode &&
                      htmlStyleSection === "adjust" &&
                      ((tool.id === "adjust.light" && lrSubTab === "light") ||
                        (tool.id === "adjust.color" && lrSubTab === "color") ||
                        (tool.id === "adjust.curve" && lrSubTab === "curve") ||
                        ((tool.id === "adjust.blur" || tool.id === "adjust.effects") &&
                          lrSubTab === "effects") ||
                        (tool.id === "adjust.layer" && lrSubTab === "adj")));
                  return (
                    <Pressable
                      key={tool.id}
                      onPress={() => {
                        if (htmlMode) {
                          if (
                            tool.id === "pages.switch" ||
                            tool.id === "pages.layers" ||
                            tool.id === "pages.responsive"
                          ) {
                            setHtmlNavFooterOpen(false);
                            setHtmlStyleSection(null);
                            if (tool.kind === "action") tool.run?.(toolCtx);
                            else if (active) closeDrawer(true);
                            else openDrawer(tool.id);
                            return;
                          }
                          if (tool.id === "pages.chrome") {
                            if (activeToolId) closeDrawer(true);
                            setHtmlStyleSection(null);
                            setHtmlNavFooterRegion(
                              selectedHtmlElement?.idAttr === "contact" ||
                                selectedHtmlElement?.className.includes("footer")
                                ? "footer"
                                : "navbar"
                            );
                            setHtmlNavFooterOpen((v) => !v);
                            return;
                          }
                          setHtmlNavFooterOpen(false);
                          if (tool.id === "pages.add") {
                            setHtmlStyleSection((cur) =>
                              cur === "elements" ? null : "elements"
                            );
                            return;
                          }
                          if (tool.id === "pages.setup") {
                            setHtmlStyleSection((cur) =>
                              cur === "page-setup" ? null : "page-setup"
                            );
                            return;
                          }
                          if (tool.id === "pages.brandKit" || tool.id === "canvas.brandKit") {
                            setHtmlStyleSection((cur) => (cur === "brand" ? null : "brand"));
                            return;
                          }
                          if (tool.id === "canvas.bg") {
                            setHtmlStyleSection((cur) => (cur === "canvas" ? null : "canvas"));
                            return;
                          }
                          if (tool.id === "canvas.size") {
                            setResponsivePanelOpen((v) => !v);
                            return;
                          }
                          if (tool.id === "canvas.gridRulers") {
                            setShowGrid((g) => !g);
                            return;
                          }
                          if (tool.id === "canvas.transparent") {
                            if (selectedHtmlElement) {
                              mutateSelectedHtmlElement("Clear background", {
                                type: "set-style",
                                style: { backgroundColor: "transparent", backgroundImage: "" },
                              });
                              showToast("Cleared element background");
                            } else {
                              showToast("Tap an element to clear its background");
                            }
                            return;
                          }
                          if (tool.id === "text.addHeading") {
                            mutateSelectedHtmlElement("Insert heading", {
                              type: "insert-element",
                              preset: "heading",
                            });
                            showToast("Added heading to page");
                            return;
                          }
                          if (tool.id === "text.addSubheading") {
                            mutateSelectedHtmlElement("Insert subheading", {
                              type: "insert-element",
                              preset: "subheading",
                            });
                            showToast("Added subheading to page");
                            return;
                          }
                          if (tool.id === "text.addCaption") {
                            mutateSelectedHtmlElement("Insert caption", {
                              type: "insert-element",
                              preset: "caption",
                            });
                            showToast("Added caption to page");
                            return;
                          }
                          if (tool.id === "text.addText" || tool.id === "text.addBody") {
                            mutateSelectedHtmlElement("Insert paragraph", {
                              type: "insert-element",
                              preset: "body",
                            });
                            showToast("Added paragraph to page");
                            return;
                          }
                          if (tool.id === "text.quotes") {
                            setHtmlStyleSection("elements");
                            return;
                          }
                          if (tool.id === "el.addImage" || tool.id === "el.gallery") {
                            setAssetPickerMode("insert");
                            return;
                          }
                          if (
                            tool.id === "el.shapes" ||
                            tool.id === "el.stickers" ||
                            tool.id === "el.drawHub" ||
                            tool.id === "el.widgets"
                          ) {
                            setHtmlStyleSection("elements");
                            return;
                          }
                          if (tool.id === "img.replace") {
                            setAssetPickerMode(
                              selectedHtmlElement ? "replace-image" : "insert"
                            );
                            return;
                          }
                          if (tool.id.startsWith("adjust.")) {
                            const mapped: LightroomSubTab =
                              tool.id === "adjust.color"
                                ? "color"
                                : tool.id === "adjust.curve"
                                ? "curve"
                                : tool.id === "adjust.blur" || tool.id === "adjust.effects"
                                ? "effects"
                                : tool.id === "adjust.layer"
                                ? "adj"
                                : "light";
                            setLrSubTab(mapped);
                            setHtmlStyleSection("adjust");
                            return;
                          }
                          if (tool.id === "text.edit") {
                            if (selectedHtmlElement?.isTextEditable) {
                              requestHtmlTextEdit();
                            } else {
                              showToast("Tap a text element on the page first");
                            }
                            return;
                          }
                          if (!selectedHtmlElement) {
                            showToast("Tap an element on the page to edit it");
                            return;
                          }
                          if (
                            tool.id === "text.font" ||
                            tool.id === "text.format" ||
                            tool.id === "text.spacing" ||
                            tool.id === "text.effects"
                          ) {
                            setHtmlStyleSection("text");
                            return;
                          }
                          if (tool.id === "text.color" || tool.id === "shape.fill") {
                            setHtmlStyleSection("color");
                            return;
                          }
                          if (
                            tool.id === "text.position" ||
                            tool.id === "el.position" ||
                            tool.id === "img.style" ||
                            tool.id === "img.crop"
                          ) {
                            setHtmlStyleSection("box");
                            return;
                          }
                          if (tool.id === "el.anim" || tool.id === "text.anim") {
                            setHtmlStyleSection("animations");
                            return;
                          }
                          if (
                            tool.id.startsWith("blend.") ||
                            tool.id === "shape.stroke" ||
                            tool.id === "shape.type" ||
                            tool.id === "el.effects"
                          ) {
                            setHtmlStyleSection("blend");
                            return;
                          }
                          setHtmlStyleSection("all");
                          return;
                        }
                        if (tool.kind === "action") {
                          tool.run?.(toolCtx);
                        } else if (active) {
                          closeDrawer(true);
                        } else {
                          openDrawer(tool.id);
                        }
                      }}
                      accessibilityLabel={tool?.label ?? tool.id}
                      style={{
                        minWidth: 58,
                        height: 48,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? iconColor : "transparent",
                        backgroundColor: active ? iconTint : "transparent",
                      }}
                      className="px-2 flex-col items-center justify-center gap-1 shrink-0 active:opacity-70"
                    >
                      <IconComp
                        size={18}
                        color={iconColor}
                      />
                      <Text
                        numberOfLines={1}
                        style={{ color: active ? "#FFFFFF" : "#A1A1AA" }}
                        className="text-[10px] font-semibold"
                      >
                        {tool?.label ?? ""}
                      </Text>
                    </Pressable>
                  );
                })}
              </div>
            )}

            {/* Primary Tab Strip — Color-coded category icons from editorIcons.ts */}
            <div
              role="tablist"
              aria-label="Editor tool categories"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-around",
                height: 52,
                backgroundColor: "#000000",
                borderTop: "1px solid #262626",
                paddingLeft: 6,
                paddingRight: 6,
                marginBottom: "var(--kb, 0px)",
              }}
            >
              {TABS.map((t) => {
                const meta = getEditorIconMeta(t.iconKey);
                const TabIcon = meta.icon;
                const active = activeTab === t.id;
                const tintBg = hexToRgbaTint(meta.color, 0.16);
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      manualTabTsRef.current = Date.now();
                      if (activeToolId) closeDrawer(true);
                      if (responsivePanelOpen) setResponsivePanelOpen(false);
                      setHtmlNavFooterOpen(false);
                      if (htmlMode && t.id === "adjust") {
                        setHtmlStyleSection((cur) =>
                          activeTab === "adjust" && cur === "adjust" ? null : "adjust"
                        );
                      } else if (htmlMode && t.id === "animations") {
                        setHtmlStyleSection((cur) =>
                          activeTab === "animations" && cur === "animations" ? null : "animations"
                        );
                      } else if (
                        htmlMode &&
                        (htmlStyleSection === "adjust" || htmlStyleSection === "animations")
                      ) {
                        setHtmlStyleSection(null);
                      }
                      setActiveTab(t.id);
                    }}
                    accessibilityLabel={t?.label ?? t.id}
                      style={{
                        height: 44,
                        borderRadius: 12,
                        borderWidth: 1,
                        borderColor: active ? meta.color : "transparent",
                        backgroundColor: active ? tintBg : "transparent",
                        ...(t.id === "animations" && active
                          ? { boxShadow: "0 0 14px rgba(34,211,238,0.4)" }
                          : {}),
                      }}
                      className="flex-1 items-center justify-center gap-0.5 mx-0.5 active:opacity-70"
                    >
                      <span
                        style={
                          t.id === "animations"
                            ? {
                                display: "inline-flex",
                                filter: "drop-shadow(0 0 6px rgba(34,211,238,0.85))",
                              }
                            : { display: "inline-flex" }
                        }
                      >
                        <TabIcon size={16} color={meta.color} />
                      </span>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 9,
                        fontWeight: active ? "800" : "600",
                        color: active ? "#FFFFFF" : "#A1A1AA",
                      }}
                    >
                      {t?.label ?? ""}
                    </Text>
                  </Pressable>
                );
              })}
            </div>
          </div>
        )}

        <input
          ref={uploadInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/avif"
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
            backgroundColor: "rgba(0, 0, 0, 0.78)",
            zIndex: 200,
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View className="w-full max-w-lg h-[560px] max-h-[85vh] rounded-2xl bg-[#0A0A0A] border border-[#262626] overflow-hidden shadow-2xl">
            <View className="flex-row items-center justify-between border-b border-[#262626] px-4 py-3">
              <Text className="text-sm font-black text-[#FFFFFF]">
                {assetPickerMode === "replace-image" ? "Replace Image" : "Select or Upload Asset"}
              </Text>
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={() => {
                    nextHtmlUploadModeRef.current =
                      assetPickerMode === "replace-image" ? "replace-image" : "insert";
                    uploadInputRef.current?.click();
                  }}
                  className="min-h-[38px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl bg-[#38BDF8]"
                >
                  <Upload size={13} color="#000000" />
                  <Text className="text-xs font-extrabold text-[#000000]">Upload Photo</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    nextHtmlTargetEidRef.current = null;
                    nextHtmlUploadModeRef.current = null;
                    setAssetPickerMode(null);
                  }}
                  className="min-h-[38px] px-3 flex-row items-center gap-1.5 justify-center rounded-xl bg-[#121212] border border-[#262626]"
                >
                  <X size={13} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-[#FFFFFF]">Close</Text>
                </Pressable>
              </View>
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
              const overrideMode = nextHtmlUploadModeRef.current;
              nextHtmlUploadModeRef.current = null;
              const uploadMode: AssetPickerMode =
                overrideMode ||
                (htmlMode &&
                selectedHtmlElement &&
                (selectedHtmlElement.isImage || selectedHtmlElement.bgImageUrl)
                  ? "replace-image"
                  : "insert");
              handleAssetPicked(asset, uploadMode);
              showToast(summary);
              void saveDraft();
            }}
          />
        </Suspense>
      )}

      {helpOpen && (
        <View
          style={{
            position: "fixed" as never,
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.78)",
            zIndex: 210,
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <View className="w-full max-w-sm rounded-2xl bg-[#0A0A0A] border border-[#262626] p-4 gap-3">
            <Text className="text-sm font-black text-[#FFFFFF]">
              Editor Shortcuts & Tips
            </Text>
            <Text className="text-xs text-[#A1A1AA]">
              Tap any element to edit it. Use Ctrl/Cmd+Z to undo, Ctrl/Cmd+D to duplicate, Arrow keys to nudge (Shift+Arrow for 10px), and Escape to cancel a drawer.
            </Text>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => {
                  if (typeof window !== "undefined") {
                    window.open("/docs/Editor-User-Manual.pdf", "_blank", "noopener,noreferrer");
                  }
                }}
                className="flex-1 min-h-[44px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#121212] border border-[#333333] px-3"
              >
                <BookOpen size={14} color="#FFFFFF" />
                <Text className="text-xs font-extrabold text-white">
                  User Manual (PDF)
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setHelpOpen(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#FFFFFF] items-center justify-center"
              >
                <Text className="text-xs font-extrabold text-[#000000]">Got it</Text>
              </Pressable>
            </View>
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
          className="flex-row items-center gap-3 rounded-2xl bg-[#0A0A0A] border border-[#333333] px-4 py-2.5 shadow-xl"
        >
          <Text className="text-xs font-bold text-[#FFFFFF]">{toast.text}</Text>
          {toast.href && (
            <Pressable
              onPress={() => {
                if (typeof window !== "undefined") {
                  window.open(toast.href, "_blank", "noopener,noreferrer");
                }
              }}
            >
              <Text className="text-xs font-extrabold text-[#FFFFFF] underline">
                View live
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </div>
  );
}
