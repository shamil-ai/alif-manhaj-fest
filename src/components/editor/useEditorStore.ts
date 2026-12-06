import { create } from "zustand";
import {
  DraftConflictError,
  adminCreateSitePage,
  adminDeleteSitePage,
  adminGetDraft,
  adminGetSitePage,
  adminListSitePages,
  adminRenameSitePage,
  adminSaveDraft,
} from "@/lib/api/siteEditorApi";
import { buildDefaultHomeDocument } from "@/lib/siteEditor/defaultDocument";
import {
  BUILTIN_SITE_PAGES,
  buildDefaultDocumentForSlug,
  isBuiltinPageSlug,
} from "@/lib/siteEditor/pages";
import { ensureDocumentChromeGroups } from "@/lib/siteEditor/chromeGroups";
import {
  getBundledSiteDocFallback,
  syncEditorStateToDevCode,
} from "@/lib/siteEditor/siteContentSync";
import type {
  ElementLayout,
  Fx,
  ProStyleConfig,
  SiteDocument,
  SiteElement,
  SitePageRow,
  TypographyConfig,
} from "@/lib/siteEditor/types";
import { validateSiteDocument } from "@/lib/siteEditor/validate";

export type EditorBreakpoint = "mobile" | "desktop";
export type EditorViewport = "mobile" | "tablet" | "desktop";

export interface AutoSnapshotEntry {
  id: string;
  timestamp: number;
  label: string;
  doc: SiteDocument;
}

const SNAPSHOT_STORAGE_PREFIX = "fest-editor-snapshots-v1:";
const MAX_LOCAL_SNAPSHOTS = 15;

function readStoredSnapshots(slug: string): AutoSnapshotEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${SNAPSHOT_STORAGE_PREFIX}${slug}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, MAX_LOCAL_SNAPSHOTS) : [];
  } catch {
    return [];
  }
}

let snapshotWriteTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleIdleWork(fn: () => void, timeout = 1200): void {
  if (typeof window === "undefined") return;
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof ric === "function") {
    ric(fn, { timeout });
  } else {
    setTimeout(fn, 0);
  }
}

function writeStoredSnapshots(slug: string, list: AutoSnapshotEntry[]): void {
  if (typeof window === "undefined") return;
  if (snapshotWriteTimer) clearTimeout(snapshotWriteTimer);
  const payload = list.slice(0, MAX_LOCAL_SNAPSHOTS);
  snapshotWriteTimer = setTimeout(() => {
    snapshotWriteTimer = null;
    scheduleIdleWork(() => {
      try {
        window.localStorage.setItem(
          `${SNAPSHOT_STORAGE_PREFIX}${slug}`,
          JSON.stringify(payload)
        );
      } catch {
        // Ignore storage quota errors
      }
    }, 1000);
  }, 1000);
}

export interface EditorHistoryEntry {
  label: string;
  doc: SiteDocument;
  selection: { sectionId: string | null; elementId: string | null };
  coalesceKey?: string;
  timestamp: number;
}

export type SaveStatus =
  | "saved"
  | "dirty"
  | "saving"
  | "offline"
  | "invalid"
  | "conflict";

export interface EditorState {
  loading: boolean;
  loadError: string | null;
  currentSlug: string;
  pagesList: SitePageRow[];
  pageId: string | null;
  draftVersionId: string | null;
  publishedVersionId: string | null;
  doc: SiteDocument;
  savedDocJson: string;
  selectedSectionId: string | null;
  selectedElementId: string | null;
  enteredGroupId: string | null;
  breakpoint: EditorBreakpoint;
  zoom: number;
  dirty: boolean;
  saving: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  saveError: string | null;
  conflict: boolean;
  clipboard: SiteElement | null;
  copiedStyle: {
    fx?: Fx;
    typography?: TypographyConfig;
    proStyle?: ProStyleConfig;
    layout?: ElementLayout;
    opacity?: number;
  } | null;
  copyElementStyle: (el: SiteElement) => void;
  pasteElementStyle: (sectionId: string, elementId: string) => void;
  interactiveTool: {
    mode: "draw" | "bezier";
    sectionId: string;
    elementId?: string;
  } | null;
  setInteractiveTool: (tool: EditorState["interactiveTool"]) => void;
  sliderDragging: boolean;
  setSliderDragging: (v: boolean) => void;
  showRulers: boolean;
  setShowRulers: (v: boolean) => void;
  snapEnabled: boolean;
  setSnapEnabled: (v: boolean) => void;
  undoStack: EditorHistoryEntry[];
  redoStack: EditorHistoryEntry[];
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;

  transaction: {
    label: string;
    snapshotDoc: SiteDocument;
    snapshotSelection: { sectionId: string | null; elementId: string | null };
    hasChanges: boolean;
  } | null;

  loadDraft: (slug?: string) => Promise<void>;
  refreshPagesList: () => Promise<void>;
  switchPage: (slug: string) => Promise<void>;
  createCustomPage: (title: string) => Promise<SitePageRow | null>;
  renameCurrentPage: (title: string) => Promise<void>;
  deleteCustomPage: (pageId: string, slug: string) => Promise<void>;
  commit: (
    label: string,
    producer: (doc: SiteDocument) => SiteDocument,
    coalesceKey?: string
  ) => void;
  preview: (producer: (doc: SiteDocument) => SiteDocument) => void;
  beginTransaction: (label: string) => void;
  endTransaction: () => void;
  cancelTransaction: () => void;
  undo: () => string | null;
  redo: () => string | null;
  clearHistory: () => void;
  selectSection: (sectionId: string | null) => void;
  selectElement: (sectionId: string | null, elementId: string | null) => void;
  enterGroup: (groupId: string | null) => void;
  setBreakpoint: (bp: EditorBreakpoint) => void;
  previewViewport: EditorViewport;
  setPreviewViewport: (vp: EditorViewport) => void;
  autoSnapshots: AutoSnapshotEntry[];
  captureSnapshot: (label: string) => void;
  restoreSnapshot: (snapshotId: string) => boolean;
  setZoom: (zoom: number) => void;
  setClipboard: (el: SiteElement | null) => void;
  saveDraft: () => Promise<boolean>;
  overwriteDraftAfterConflict: () => Promise<boolean>;
  reloadLatestDraft: () => Promise<void>;
  markPublished: (publishedVersionId: string | null) => void;
  setSaveStatusOffline: (errMsg: string) => void;
}

const MAX_HISTORY = 25;
const COALESCE_WINDOW_MS = 800;
let activeSavePromise: Promise<boolean> | null = null;
let activeLoadSeq = 0;

export function makeEditorId(prefix: "el" | "sec"): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = `${prefix}_`;
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.getRandomValues === "function"
  ) {
    const buf = new Uint8Array(10);
    globalThis.crypto.getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) {
      out += chars[buf[i] % chars.length];
    }
    return out;
  }
  for (let i = 0; i < 10; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function elementExists(
  doc: SiteDocument,
  sectionId: string | null,
  elementId: string | null
): boolean {
  if (!sectionId || !elementId) return false;
  const sec = doc.sections.find((s) => s.id === sectionId);
  if (!sec?.artboards) return false;
  const inMob = sec.artboards.mobile.elements.some((e) => e.id === elementId);
  const inDesk =
    sec.artboards.desktop?.elements.some((e) => e.id === elementId) ?? false;
  return inMob || inDesk;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  loading: true,
  loadError: null,
  currentSlug: "home",
  pagesList: [],
  pageId: null,
  draftVersionId: null,
  publishedVersionId: null,
  doc: buildDefaultHomeDocument(),
  savedDocJson: "",
  selectedSectionId: null,
  selectedElementId: null,
  enteredGroupId: null,
  breakpoint: "mobile",
  previewViewport: "mobile",
  autoSnapshots: [],
  zoom: 1,
  dirty: false,
  saving: false,
  saveStatus: "saved",
  lastSavedAt: null,
  saveError: null,
  conflict: false,
  clipboard: null,
  copiedStyle: null,
  copyElementStyle: (el) =>
    set({
      copiedStyle: {
        fx: el.fx ? JSON.parse(JSON.stringify(el.fx)) : undefined,
        typography: el.typography
          ? JSON.parse(JSON.stringify(el.typography))
          : undefined,
        proStyle: el.proStyle
          ? JSON.parse(JSON.stringify(el.proStyle))
          : undefined,
        layout: el.layout ? JSON.parse(JSON.stringify(el.layout)) : undefined,
        opacity: el.opacity,
      },
    }),
  pasteElementStyle: (sectionId, elementId) => {
    const style = get().copiedStyle;
    if (!style) return;
    get().commit("Paste style", (prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== sectionId || sec.kind !== "artboard" || !sec.artboards) {
          return sec;
        }
        const patchElements = (els: SiteElement[]) =>
          els.map((cur) => {
            if (cur.id !== elementId || cur.locked) return cur;
            return {
              ...cur,
              ...(style.fx ? { fx: JSON.parse(JSON.stringify(style.fx)) } : {}),
              ...(style.typography && cur.kind === "text"
                ? { typography: JSON.parse(JSON.stringify(style.typography)) }
                : {}),
              ...(style.proStyle
                ? { proStyle: JSON.parse(JSON.stringify(style.proStyle)) }
                : {}),
              ...(style.layout
                ? { layout: JSON.parse(JSON.stringify(style.layout)) }
                : {}),
              ...(typeof style.opacity === "number"
                ? { opacity: style.opacity }
                : {}),
            };
          });
        return {
          ...sec,
          artboards: {
            mobile: {
              ...sec.artboards.mobile,
              elements: patchElements(sec.artboards.mobile.elements),
            },
            ...(sec.artboards.desktop
              ? {
                  desktop: {
                    ...sec.artboards.desktop,
                    elements: patchElements(sec.artboards.desktop.elements),
                  },
                }
              : {}),
          },
        };
      }),
    }));
  },
  interactiveTool: null,
  setInteractiveTool: (interactiveTool) => set({ interactiveTool }),
  sliderDragging: false,
  setSliderDragging: (sliderDragging) => set({ sliderDragging }),
  showRulers: false,
  setShowRulers: (showRulers) => set({ showRulers }),
  snapEnabled: true,
  setSnapEnabled: (snapEnabled) => set({ snapEnabled }),
  undoStack: [],
  redoStack: [],
  canUndo: false,
  canRedo: false,
  undoLabel: null,
  redoLabel: null,
  transaction: null,

  refreshPagesList: async () => {
    try {
      const existing = await adminListSitePages();
      const bySlug = new Map(existing.map((p) => [p.slug, p]));
      const merged: SitePageRow[] = [];
      for (const meta of BUILTIN_SITE_PAGES) {
        const row = bySlug.get(meta.slug);
        if (row) {
          merged.push({ ...row, title: row.title || meta.title });
          bySlug.delete(meta.slug);
        } else {
          merged.push({
            id: `virtual_${meta.slug}`,
            tenant_id: "",
            slug: meta.slug,
            title: meta.title,
            published_version_id: null,
            created_at: "",
            updated_at: "",
          });
        }
      }
      for (const custom of bySlug.values()) {
        merged.push(custom);
      }
      set({ pagesList: merged });
    } catch {
      // Non-fatal fallback
      if (get().pagesList.length === 0) {
        set({
          pagesList: BUILTIN_SITE_PAGES.map((m) => ({
            id: `virtual_${m.slug}`,
            tenant_id: "",
            slug: m.slug,
            title: m.title,
            published_version_id: null,
            created_at: "",
            updated_at: "",
          })),
        });
      }
    }
  },

  loadDraft: async (slug = "home") => {
    const seq = ++activeLoadSeq;
    set({ loading: true, loadError: null, currentSlug: slug });
    try {
      const page = await adminGetSitePage(slug);
      const draft = await adminGetDraft(page.id);
      if (seq !== activeLoadSeq) return;

      const hasSections =
        Array.isArray(draft.document?.sections) &&
        draft.document.sections.length > 0;
      const initialDoc = hasSections
        ? draft.document
        : getBundledSiteDocFallback(slug) ?? buildDefaultDocumentForSlug(slug, page.title);

      const valid = validateSiteDocument(initialDoc);
      const baseDoc = valid.ok
        ? valid.doc
        : buildDefaultDocumentForSlug(slug, page.title);
      const doc = ensureDocumentChromeGroups(baseDoc, slug);
      const firstSectionId = doc.sections[0]?.id ?? null;

      const storedSnapshots = readStoredSnapshots(slug);
      set({
        loading: false,
        currentSlug: slug,
        pageId: page.id,
        draftVersionId: draft.id,
        publishedVersionId: page.published_version_id,
        doc,
        savedDocJson: JSON.stringify(doc),
        selectedSectionId: firstSectionId,
        selectedElementId: null,
        enteredGroupId: null,
        dirty: false,
        saveStatus: "saved",
        saveError: null,
        conflict: false,
        transaction: null,
        undoStack: [],
        redoStack: [],
        canUndo: false,
        canRedo: false,
        undoLabel: null,
        redoLabel: null,
        autoSnapshots: storedSnapshots,
      });
      void get().refreshPagesList();
    } catch (err) {
      if (seq !== activeLoadSeq) return;
      set({
        loading: false,
        loadError:
          err instanceof Error ? err.message : "Failed to load site draft",
      });
    }
  },

  switchPage: async (slug: string) => {
    const state = get();
    if (slug === state.currentSlug && !state.loading) return;
    if (state.transaction) {
      state.endTransaction();
    }
    if (get().dirty && !get().conflict) {
      await get().saveDraft();
    }
    await get().loadDraft(slug);
  },

  createCustomPage: async (title: string) => {
    const cleanTitle = title.trim() || "Custom Page";
    const slugBase =
      cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "page";
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;
    try {
      const state = get();
      if (state.dirty && !state.conflict) {
        await state.saveDraft();
      }
      const created = await adminCreateSitePage(slug, cleanTitle);
      await get().refreshPagesList();
      await get().loadDraft(created.slug);
      return created;
    } catch (err) {
      set({
        loadError:
          err instanceof Error ? err.message : "Failed to create page",
      });
      return null;
    }
  },

  renameCurrentPage: async (title: string) => {
    const state = get();
    if (!state.pageId || state.pageId.startsWith("virtual_")) return;
    try {
      await adminRenameSitePage(state.pageId, title);
      await get().refreshPagesList();
    } catch {
      // Non-fatal
    }
  },

  deleteCustomPage: async (pageId: string, slug: string) => {
    if (isBuiltinPageSlug(slug)) return;
    try {
      await adminDeleteSitePage(pageId);
      await get().refreshPagesList();
      if (get().currentSlug === slug) {
        await get().loadDraft("home");
      }
    } catch (err) {
      set({
        loadError:
          err instanceof Error ? err.message : "Failed to delete page",
      });
    }
  },

  commit: (label, producer, coalesceKey) => {
    const state = get();
    const nextDoc = producer(state.doc);
    if (nextDoc === state.doc) return;

    const nextJson = JSON.stringify(nextDoc);
    const isDirty = nextJson !== state.savedDocJson;

    if (state.transaction) {
      set({
        doc: nextDoc,
        dirty: isDirty,
        saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
        saveError: null,
        transaction: { ...state.transaction, hasChanges: true },
      });
      return;
    }

    const now = Date.now();
    const prevUndo = state.undoStack;
    const top = prevUndo[prevUndo.length - 1];
    let nextUndo: EditorHistoryEntry[];

    if (
      coalesceKey &&
      top &&
      top.coalesceKey === coalesceKey &&
      now - top.timestamp <= COALESCE_WINDOW_MS
    ) {
      nextUndo = [
        ...prevUndo.slice(0, -1),
        { ...top, timestamp: now },
      ];
    } else {
      const entry: EditorHistoryEntry = {
        label,
        doc: state.doc,
        selection: {
          sectionId: state.selectedSectionId,
          elementId: state.selectedElementId,
        },
        coalesceKey,
        timestamp: now,
      };
      nextUndo = [...prevUndo, entry].slice(-MAX_HISTORY);
    }

    set({
      doc: nextDoc,
      dirty: isDirty,
      saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
      saveError: null,
      undoStack: nextUndo,
      redoStack: [],
      canUndo: nextUndo.length > 0,
      canRedo: false,
      undoLabel: nextUndo[nextUndo.length - 1]?.label ?? null,
      redoLabel: null,
    });
  },

  preview: (producer) => {
    const state = get();
    const nextDoc = producer(state.doc);
    if (nextDoc === state.doc) return;
    set({
      doc: nextDoc,
      dirty: true,
      saveStatus: state.conflict ? "conflict" : "dirty",
      saveError: null,
    });
  },

  beginTransaction: (label) => {
    const state = get();
    if (state.transaction) {
      state.endTransaction();
    }
    const fresh = get();
    set({
      transaction: {
        label,
        snapshotDoc: fresh.doc,
        snapshotSelection: {
          sectionId: fresh.selectedSectionId,
          elementId: fresh.selectedElementId,
        },
        hasChanges: false,
      },
    });
  },

  endTransaction: () => {
    const state = get();
    const tx = state.transaction;
    if (!tx) return;
    if (!tx.hasChanges) {
      set({ transaction: null });
      return;
    }
    const entry: EditorHistoryEntry = {
      label: tx.label,
      doc: tx.snapshotDoc,
      selection: tx.snapshotSelection,
      timestamp: Date.now(),
    };
    const nextUndo = [...state.undoStack, entry].slice(-MAX_HISTORY);
    set({
      transaction: null,
      undoStack: nextUndo,
      redoStack: [],
      canUndo: nextUndo.length > 0,
      canRedo: false,
      undoLabel: nextUndo[nextUndo.length - 1]?.label ?? null,
      redoLabel: null,
    });
  },

  cancelTransaction: () => {
    const state = get();
    const tx = state.transaction;
    if (!tx) return;
    const isDirty = JSON.stringify(tx.snapshotDoc) !== state.savedDocJson;
    set({
      doc: tx.snapshotDoc,
      selectedSectionId: tx.snapshotSelection.sectionId,
      selectedElementId: tx.snapshotSelection.elementId,
      dirty: isDirty,
      saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
      saveError: null,
      transaction: null,
    });
  },

  undo: () => {
    const state = get();
    if (state.transaction?.hasChanges) {
      const tx = state.transaction;
      const redoEntry: EditorHistoryEntry = {
        label: tx.label,
        doc: state.doc,
        selection: {
          sectionId: state.selectedSectionId,
          elementId: state.selectedElementId,
        },
        timestamp: Date.now(),
      };
      const nextRedo = [...state.redoStack, redoEntry].slice(-MAX_HISTORY);
      const keepSelection = elementExists(
        tx.snapshotDoc,
        state.selectedSectionId,
        state.selectedElementId
      );
      const isDirty = JSON.stringify(tx.snapshotDoc) !== state.savedDocJson;
      set({
        doc: tx.snapshotDoc,
        selectedSectionId: keepSelection
          ? state.selectedSectionId
          : tx.snapshotSelection.sectionId,
        selectedElementId: keepSelection
          ? state.selectedElementId
          : tx.snapshotSelection.elementId,
        dirty: isDirty,
        saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
        transaction: { ...tx, hasChanges: false },
        redoStack: nextRedo,
        canRedo: nextRedo.length > 0,
        redoLabel: nextRedo[nextRedo.length - 1]?.label ?? null,
      });
      return tx.label;
    }
    if (state.undoStack.length === 0) return null;
    const entry = state.undoStack[state.undoStack.length - 1];
    const nextUndo = state.undoStack.slice(0, -1);
    const redoEntry: EditorHistoryEntry = {
      label: entry.label,
      doc: state.doc,
      selection: {
        sectionId: state.selectedSectionId,
        elementId: state.selectedElementId,
      },
      timestamp: Date.now(),
    };
    const nextRedo = [...state.redoStack, redoEntry].slice(-MAX_HISTORY);
    const keepSelection = elementExists(
      entry.doc,
      entry.selection.sectionId,
      entry.selection.elementId
    );
    const nextJson = JSON.stringify(entry.doc);
    const isDirty = nextJson !== state.savedDocJson;

    set({
      doc: entry.doc,
      selectedSectionId: keepSelection
        ? entry.selection.sectionId
        : entry.doc.sections.some((s) => s.id === entry.selection.sectionId)
        ? entry.selection.sectionId
        : entry.doc.sections[0]?.id ?? null,
      selectedElementId: keepSelection ? entry.selection.elementId : null,
      dirty: isDirty,
      saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
      undoStack: nextUndo,
      redoStack: nextRedo,
      canUndo: nextUndo.length > 0,
      canRedo: nextRedo.length > 0,
      undoLabel: nextUndo[nextUndo.length - 1]?.label ?? null,
      redoLabel: nextRedo[nextRedo.length - 1]?.label ?? null,
    });
    return entry.label;
  },

  redo: () => {
    const state = get();
    if (state.redoStack.length === 0) return null;
    const entry = state.redoStack[state.redoStack.length - 1];
    const nextRedo = state.redoStack.slice(0, -1);
    const undoEntry: EditorHistoryEntry = {
      label: entry.label,
      doc: state.doc,
      selection: {
        sectionId: state.selectedSectionId,
        elementId: state.selectedElementId,
      },
      timestamp: Date.now(),
    };
    const nextUndo = [...state.undoStack, undoEntry].slice(-MAX_HISTORY);
    const keepSelection = elementExists(
      entry.doc,
      entry.selection.sectionId,
      entry.selection.elementId
    );
    const nextJson = JSON.stringify(entry.doc);
    const isDirty = nextJson !== state.savedDocJson;

    set({
      doc: entry.doc,
      selectedSectionId: keepSelection
        ? entry.selection.sectionId
        : entry.doc.sections.some((s) => s.id === entry.selection.sectionId)
        ? entry.selection.sectionId
        : entry.doc.sections[0]?.id ?? null,
      selectedElementId: keepSelection ? entry.selection.elementId : null,
      dirty: isDirty,
      saveStatus: state.conflict ? "conflict" : isDirty ? "dirty" : "saved",
      undoStack: nextUndo,
      redoStack: nextRedo,
      canUndo: nextUndo.length > 0,
      canRedo: nextRedo.length > 0,
      undoLabel: nextUndo[nextUndo.length - 1]?.label ?? null,
      redoLabel: nextRedo[nextRedo.length - 1]?.label ?? null,
    });
    return entry.label;
  },

  clearHistory: () =>
    set({
      undoStack: [],
      redoStack: [],
      canUndo: false,
      canRedo: false,
      undoLabel: null,
      redoLabel: null,
    }),

  selectSection: (sectionId) =>
    set({ selectedSectionId: sectionId, selectedElementId: null, enteredGroupId: null }),

  selectElement: (sectionId, elementId) =>
    set((state) => {
      if (!sectionId || !elementId || !state.enteredGroupId) {
        return { selectedSectionId: sectionId, selectedElementId: elementId, enteredGroupId: null };
      }
      const sec = state.doc.sections.find((s) => s.id === sectionId);
      const ab = sec?.kind === "artboard" ? (state.breakpoint === "desktop" && sec.artboards?.desktop ? sec.artboards.desktop : sec.artboards?.mobile) : undefined;
      const el = ab?.elements.find((e) => e.id === elementId);
      const keepEntered = Boolean(el?.groupId && el.groupId === state.enteredGroupId);
      return {
        selectedSectionId: sectionId,
        selectedElementId: elementId,
        enteredGroupId: keepEntered ? state.enteredGroupId : null,
      };
    }),

  enterGroup: (groupId) => set({ enteredGroupId: groupId }),

  setBreakpoint: (breakpoint) =>
    set({
      breakpoint,
      previewViewport: breakpoint === "desktop" ? "desktop" : "mobile",
    }),

  setPreviewViewport: (previewViewport) =>
    set({
      previewViewport,
      breakpoint: previewViewport === "desktop" ? "desktop" : "mobile",
    }),

  captureSnapshot: (label) => {
    const state = get();
    const entry: AutoSnapshotEntry = {
      id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      label,
      doc: JSON.parse(JSON.stringify(state.doc)) as SiteDocument,
    };
    const next = [entry, ...state.autoSnapshots].slice(0, MAX_LOCAL_SNAPSHOTS);
    writeStoredSnapshots(state.currentSlug, next);
    set({ autoSnapshots: next });
  },

  restoreSnapshot: (snapshotId) => {
    const state = get();
    const found = state.autoSnapshots.find((s) => s.id === snapshotId);
    if (!found) return false;
    state.commit(`Restore snapshot (${found.label})`, () =>
      JSON.parse(JSON.stringify(found.doc)) as SiteDocument
    );
    return true;
  },

  setZoom: (zoom) =>
    set({ zoom: Math.min(3, Math.max(0.25, Math.round(zoom * 100) / 100)) }),

  setClipboard: (clipboard) => set({ clipboard }),

  saveDraft: async () => {
    if (activeSavePromise) {
      await activeSavePromise;
      const latest = get();
      if (!latest.dirty || latest.conflict) {
        return !latest.conflict && latest.saveStatus === "saved";
      }
    }

    if (get().transaction?.hasChanges) {
      get().endTransaction();
    }

    const state = get();
    if (!state.pageId || !state.draftVersionId || state.conflict) {
      return false;
    }

    const check = validateSiteDocument(state.doc);
    if (!check.ok) {
      set({
        saveStatus: "invalid",
        saveError: `Not saved: ${check.errors[0]}`,
      });
      return false;
    }

    set({ saving: true, saveStatus: "saving", saveError: null });
    const snapshotJson = JSON.stringify(check.doc);

    const run = (async (): Promise<boolean> => {
      try {
        const saved = await adminSaveDraft(
          state.pageId!,
          check.doc,
          state.draftVersionId!
        );
        const currentJson = JSON.stringify(get().doc);
        const stillDirty = currentJson !== snapshotJson;

        set({
          saving: false,
          draftVersionId: saved.id,
          savedDocJson: snapshotJson,
          dirty: stillDirty,
          saveStatus: stillDirty ? "dirty" : "saved",
          lastSavedAt: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          saveError: null,
          conflict: false,
        });
        get().captureSnapshot("Saved Draft");
        void syncEditorStateToDevCode(state.currentSlug, check.doc);
        return true;
      } catch (err) {
        if (err instanceof DraftConflictError) {
          set({
            saving: false,
            conflict: true,
            saveStatus: "conflict",
            saveError: err.message,
          });
        } else {
          set({
            saving: false,
            saveStatus: "offline",
            saveError:
              err instanceof Error ? err.message : "Save failed. Will retry.",
          });
        }
        return false;
      } finally {
        activeSavePromise = null;
      }
    })();

    activeSavePromise = run;
    return run;
  },

  overwriteDraftAfterConflict: async () => {
    const state = get();
    if (!state.pageId) return false;
    try {
      const latest = await adminGetDraft(state.pageId);
      set({
        draftVersionId: latest.id,
        conflict: false,
        saveStatus: "dirty",
        saveError: null,
      });
      return await get().saveDraft();
    } catch (err) {
      set({
        saveError:
          err instanceof Error ? err.message : "Failed to overwrite draft",
      });
      return false;
    }
  },

  reloadLatestDraft: async () => {
    await get().loadDraft(get().currentSlug || "home");
  },

  markPublished: (publishedVersionId) =>
    set({ publishedVersionId }),

  setSaveStatusOffline: (errMsg) =>
    set({ saveStatus: "offline", saveError: errMsg, saving: false }),
}));
