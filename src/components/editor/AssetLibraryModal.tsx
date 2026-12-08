import React, { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import {
  CheckCircle,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
} from "@/components/editor/icons";
import {
  compressAndUploadSiteImage,
  DEFAULT_COMPRESSION_OPTIONS,
  formatBytes,
  type CompressFormat,
  type CompressionOptions,
} from "@/components/editor/ImageCompressor";
import { processAndUploadSiteImage } from "@/components/editor/imageUpload";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import { UploadCompressionModal } from "@/components/editor/UploadCompressionModal";
import { useEditorStore } from "@/components/editor/useEditorStore";
import {
  AssetInUseError,
  adminDeleteAsset,
  adminListAssets,
} from "@/lib/api/siteEditorApi";
import {
  BUILTIN_ASSETS,
  type BuiltinAssetEntry,
} from "@/lib/siteEditor/builtinAssets";
import type { SiteAssetRow, SiteDocument } from "@/lib/siteEditor/types";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";

const STORAGE_KEY = "fest_asset_library_meta_v1";
const SYSTEM_FOLDERS = ["All Assets", "Backgrounds", "Logos & Icons", "Stickers"];

interface AssetLibraryMeta {
  folders: string[];
  mapping: Record<string, string>;
  autoCompress: boolean;
  compressOpts: CompressionOptions;
}

function readMeta(): AssetLibraryMeta {
  const fallback: AssetLibraryMeta = {
    folders: ["Backgrounds", "Logos & Icons", "Stickers"],
    mapping: {},
    autoCompress: true,
    compressOpts: { ...DEFAULT_COMPRESSION_OPTIONS },
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AssetLibraryMeta>;
    return {
      folders: Array.isArray(parsed.folders)
        ? Array.from(new Set([...fallback.folders, ...parsed.folders]))
        : fallback.folders,
      mapping:
        parsed.mapping && typeof parsed.mapping === "object"
          ? parsed.mapping
          : {},
      autoCompress:
        typeof parsed.autoCompress === "boolean" ? parsed.autoCompress : true,
      compressOpts: parsed.compressOpts
        ? { ...DEFAULT_COMPRESSION_OPTIONS, ...parsed.compressOpts }
        : fallback.compressOpts,
    };
  } catch {
    return fallback;
  }
}

function writeMeta(meta: AssetLibraryMeta): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore quota errors
  }
}

function assetUrl(path: string): string {
  return (resolveUnifiedAssetUrl(path) ?? "");
}

function replacePathInDoc(
  doc: SiteDocument,
  oldPath: string,
  newPath: string
): SiteDocument {
  let changed = false;
  const swapBg = <T extends { path?: string; texture?: { source?: { path?: string } } } | undefined>(
    bg: T
  ): T => {
    if (!bg) return bg;
    let next = bg;
    if (bg.path === oldPath) {
      changed = true;
      next = { ...next, path: newPath };
    }
    if (bg.texture?.source?.path === oldPath) {
      changed = true;
      next = {
        ...next,
        texture: {
          ...bg.texture,
          source: { ...bg.texture.source, path: newPath },
        },
      };
    }
    return next;
  };

  const nextPageBg = swapBg(doc.pageBackground);
  const nextSections = doc.sections.map((sec) => {
    if (sec.kind !== "artboard" || !sec.artboards) return sec;
    const updateAb = (ab: NonNullable<typeof sec.artboards>["mobile"]) => {
      if (!ab) return ab;
      const nextBg = swapBg(ab.background);
      const nextEls = ab.elements.map((el) => {
        let nextEl = el;
        if (el.kind === "image" && el.props.path === oldPath) {
          changed = true;
          nextEl = { ...nextEl, props: { ...nextEl.props, path: newPath } };
        }
        if (el.fx?.texture?.source?.path === oldPath) {
          changed = true;
          nextEl = {
            ...nextEl,
            fx: {
              ...el.fx,
              texture: {
                ...el.fx.texture,
                source: { ...el.fx.texture.source, path: newPath },
              },
            },
          };
        }
        return nextEl;
      });
      return { ...ab, background: nextBg, elements: nextEls };
    };
    return {
      ...sec,
      artboards: {
        mobile: updateAb(sec.artboards.mobile),
        ...(sec.artboards.desktop
          ? { desktop: updateAb(sec.artboards.desktop) }
          : {}),
      },
    };
  });

  if (!changed) return doc;
  return { ...doc, pageBackground: nextPageBg, sections: nextSections };
}

export function AssetLibraryModal({
  onSelectAsset,
  onSelectBuiltin,
  pickerLabel,
}: {
  onSelectAsset: (asset: SiteAssetRow) => void;
  onSelectBuiltin?: (builtin: BuiltinAssetEntry) => void;
  pickerLabel?: string;
}) {
  const commit = useEditorStore((s) => s.commit);

  const [assets, setAssets] = useState<SiteAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [meta, setMeta] = useState<AssetLibraryMeta>(() => readMeta());
  const [activeFolder, setActiveFolder] = useState<string>("All Assets");
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [renamingFolder, setRenamingFolder] = useState<string | null>(null);
  const [renameFolderVal, setRenameFolderVal] = useState("");

  const [showCompressSettings, setShowCompressSettings] = useState(false);
  const [customMaxDim, setCustomMaxDim] = useState("");

  const [selectMode, setSelectMode] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);

  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    savedBytes: number;
  } | null>(null);
  const [compressingOneId, setCompressingOneId] = useState<string | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const updateMeta = (updater: (prev: AssetLibraryMeta) => AssetLibraryMeta) => {
    setMeta((prev) => {
      const next = updater(prev);
      writeMeta(next);
      return next;
    });
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const list = await adminListAssets();
      setAssets(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const filteredAssets = useMemo(() => {
    if (activeFolder === "All Assets") return assets;
    return assets.filter((a) => meta.mapping[a.id] === activeFolder);
  }, [assets, activeFolder, meta.mapping]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setError(null);
    setNotice(null);
    setPendingUploadFile(files[0]);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleCompressSingle = async (asset: SiteAssetRow) => {
    if (compressingOneId || batchProgress) return;
    setCompressingOneId(asset.id);
    setError(null);
    setNotice(null);
    try {
      const { asset: compressedAsset, stats } = await compressAndUploadSiteImage(
        assetUrl(asset.storage_path),
        meta.compressOpts,
        asset.alt ?? ""
      );
      commit("Replace with compressed image", (prev) =>
        replacePathInDoc(prev, asset.storage_path, compressedAsset.storage_path)
      );
      const oldFolder = meta.mapping[asset.id];
      if (oldFolder) {
        updateMeta((prev) => ({
          ...prev,
          mapping: { ...prev.mapping, [compressedAsset.id]: oldFolder },
        }));
      }
      try {
        await adminDeleteAsset(asset.id);
        setAssets((prev) =>
          prev.map((a) => (a.id === asset.id ? compressedAsset : a))
        );
      } catch {
        // Original asset still referenced by an old version; keep both cleanly
        setAssets((prev) => [compressedAsset, ...prev]);
      }
      setNotice(
        `Saved ${formatBytes(stats.savedBytes)} (${stats.reductionPct}% smaller)`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compression failed");
    } finally {
      setCompressingOneId(null);
    }
  };

  const handleBatchCompressSelected = async () => {
    const targets = assets.filter((a) => selectedAssetIds.includes(a.id));
    if (targets.length === 0 || batchProgress) return;
    setError(null);
    setNotice(null);
    let done = 0;
    let totalSaved = 0;
    setBatchProgress({ done: 0, total: targets.length, savedBytes: 0 });

    for (const asset of targets) {
      try {
        const { asset: compressedAsset, stats } =
          await compressAndUploadSiteImage(
            assetUrl(asset.storage_path),
            meta.compressOpts,
            asset.alt ?? ""
          );
        totalSaved += stats.savedBytes;
        commit("Batch compress asset", (prev) =>
          replacePathInDoc(prev, asset.storage_path, compressedAsset.storage_path)
        );
        const oldFolder = meta.mapping[asset.id];
        if (oldFolder) {
          updateMeta((prev) => ({
            ...prev,
            mapping: { ...prev.mapping, [compressedAsset.id]: oldFolder },
          }));
        }
        try {
          await adminDeleteAsset(asset.id);
          setAssets((prev) =>
            prev.map((a) => (a.id === asset.id ? compressedAsset : a))
          );
        } catch {
          setAssets((prev) => [compressedAsset, ...prev]);
        }
      } catch {
        // continue remaining batch items
      }
      done += 1;
      setBatchProgress({ done, total: targets.length, savedBytes: totalSaved });
    }

    setNotice(
      `Batch complete: ${done}/${targets.length} compressed — Saved ${formatBytes(
        totalSaved
      )} total`
    );
    setBatchProgress(null);
    setSelectMode(false);
    setSelectedAssetIds([]);
  };

  const handleDelete = async (asset: SiteAssetRow) => {
    setError(null);
    try {
      await adminDeleteAsset(asset.id);
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
    } catch (err) {
      if (err instanceof AssetInUseError) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Failed to delete asset");
      }
    }
  };

  const toggleAssetSelect = (id: string) => {
    setSelectedAssetIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const moveSelectedToFolder = (folder: string) => {
    if (selectedAssetIds.length === 0) return;
    updateMeta((prev) => {
      const nextMap = { ...prev.mapping };
      for (const id of selectedAssetIds) {
        if (folder === "All Assets") delete nextMap[id];
        else nextMap[id] = folder;
      }
      return { ...prev, mapping: nextMap };
    });
    setNotice(`Moved ${selectedAssetIds.length} asset(s) to ${folder}`);
    setSelectMode(false);
    setSelectedAssetIds([]);
  };

  const allFolderNames = ["All Assets", ...meta.folders];

  return (
    <View
      className="flex-1 bg-[#111827]"
      style={
        Platform.OS === "web"
          ? ({
              userSelect: "none",
              WebkitUserSelect: "none",
              WebkitTouchCallout: "none",
            } as unknown as object)
          : undefined
      }
    >
      {/* Top Upload & Controls */}
      <View className="p-2.5 border-b border-[#1F2937] gap-2">
        {pickerLabel && (
          <Text className="text-[11px] font-extrabold text-[#60A5FA]">
            {pickerLabel}
          </Text>
        )}

        {Platform.OS === "web" && (
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml,.svg"
            onChange={(e) => handleFiles(e.target.files)}
            style={{ display: "none" }}
          />
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Pressable
            onPress={() => inputRef.current?.click()}
            disabled={uploading}
            accessibilityLabel="Upload image"
            className="min-h-[40px] flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-white px-3"
          >
            <Upload size={14} color="#000000" />
            <Text className="text-xs font-extrabold text-black">
              {uploading ? "Optimizing & Uploading..." : "Upload Image"}
            </Text>
          </Pressable>

          <button
            type="button"
            onClick={() => setShowCompressSettings((v) => !v)}
            style={{
              minHeight: 40,
              padding: "0 10px",
              borderRadius: 12,
              border: showCompressSettings
                ? "1px solid #FFFFFF"
                : "1px solid #262626",
              backgroundColor: showCompressSettings
                ? "#FFFFFF"
                : "#121212",
              color: showCompressSettings ? "#000000" : "#FFFFFF",
              display: "flex",
              alignItems: "center",
              gap: 5,
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
            }}
            title="Image Compression Settings"
          >
            <SlidersHorizontal size={13} color={showCompressSettings ? "#000000" : "#FFFFFF"} />
            <span>Compress</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectMode((s) => !s);
              setSelectedAssetIds([]);
            }}
            style={{
              minHeight: 40,
              padding: "0 10px",
              borderRadius: 12,
              border: selectMode ? "1px solid #FFFFFF" : "1px solid #262626",
              backgroundColor: selectMode
                ? "#FFFFFF"
                : "#121212",
              color: selectMode ? "#000000" : "#FFFFFF",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {selectMode ? `Done (${selectedAssetIds.length})` : "Select"}
          </button>
        </div>

        {/* Compression Settings Drawer */}
        {showCompressSettings && (
          <div
            style={{
              borderRadius: 12,
              border: "1px solid #1F2937",
              backgroundColor: "#0B1120",
              padding: 10,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 800, color: "#E2E8F0" }}>
                Auto-Compress on Upload
              </span>
              <button
                type="button"
                onClick={() =>
                  updateMeta((prev) => ({
                    ...prev,
                    autoCompress: !prev.autoCompress,
                  }))
                }
                style={{
                  minHeight: 28,
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: meta.autoCompress ? "#22C55E" : "#374151",
                  color: "#FFFFFF",
                  fontSize: 10,
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                {meta.autoCompress ? "ON" : "OFF"}
              </button>
            </div>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(
                [
                  { id: "webp", label: "WebP (Best)" },
                  { id: "jpeg", label: "JPEG" },
                  { id: "png", label: "PNG" },
                ] as { id: CompressFormat; label: string }[]
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() =>
                    updateMeta((prev) => ({
                      ...prev,
                      compressOpts: { ...prev.compressOpts, format: fmt.id },
                    }))
                  }
                  style={{
                    minHeight: 30,
                    padding: "0 10px",
                    borderRadius: 8,
                    border:
                      meta.compressOpts.format === fmt.id
                        ? "1px solid #3B82F6"
                        : "1px solid #1F2937",
                    backgroundColor:
                      meta.compressOpts.format === fmt.id
                        ? "rgba(59,130,246,0.22)"
                        : "#111827",
                    color: "#E2E8F0",
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 11,
                fontWeight: 700,
                color: "#CBD5E1",
              }}
            >
              <span>Quality</span>
              <EditableNumberValue
                value={meta.compressOpts.quality}
                min={10}
                max={100}
                step={5}
                unit="%"
                ariaLabel="Asset compression quality"
                onChange={(nextQuality) =>
                  updateMeta((prev) => ({
                    ...prev,
                    compressOpts: {
                      ...prev.compressOpts,
                      quality: nextQuality,
                    },
                  }))
                }
              />
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={meta.compressOpts.quality}
                onChange={(e) =>
                  updateMeta((prev) => ({
                    ...prev,
                    compressOpts: {
                      ...prev.compressOpts,
                      quality: Number(e.target.value),
                    },
                  }))
                }
                style={{ flex: 1, accentColor: "#FFFFFF" }}
              />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8" }}>
                Max Dim:
              </span>
              {([null, 1920, 1280, 800] as const).map((dim) => (
                <button
                  key={String(dim)}
                  type="button"
                  onClick={() =>
                    updateMeta((prev) => ({
                      ...prev,
                      compressOpts: { ...prev.compressOpts, maxDimension: dim },
                    }))
                  }
                  style={{
                    minHeight: 28,
                    padding: "0 8px",
                    borderRadius: 6,
                    border:
                      meta.compressOpts.maxDimension === dim
                        ? "1px solid #3B82F6"
                        : "1px solid #1F2937",
                    backgroundColor:
                      meta.compressOpts.maxDimension === dim
                        ? "rgba(59,130,246,0.2)"
                        : "#111827",
                    color: "#E2E8F0",
                    fontSize: 10,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {dim === null ? "Orig" : `${dim}px`}
                </button>
              ))}
              <input
                type="number"
                placeholder="Custom"
                value={customMaxDim}
                onChange={(e) => {
                  setCustomMaxDim(e.target.value);
                  const n = parseInt(e.target.value, 10);
                  if (Number.isFinite(n) && n >= 100 && n <= 4096) {
                    updateMeta((prev) => ({
                      ...prev,
                      compressOpts: { ...prev.compressOpts, maxDimension: n },
                    }));
                  }
                }}
                style={{
                  width: 64,
                  height: 28,
                  borderRadius: 6,
                  border: "1px solid #374151",
                  backgroundColor: "#111827",
                  color: "#F8FAFC",
                  fontSize: 10,
                  padding: "0 6px",
                }}
              />
            </div>
          </div>
        )}

        {/* Folders Strip */}
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            overflowX: "auto",
            paddingBottom: 2,
          }}
        >
          {allFolderNames.map((folder) => {
            const active = activeFolder === folder;
            const isCustom = !SYSTEM_FOLDERS.includes(folder);
            return (
              <div key={folder} style={{ display: "flex", alignItems: "center", gap: 2 }}>
                <button
                  type="button"
                  onClick={() => setActiveFolder(folder)}
                  onDoubleClick={() => {
                    if (isCustom) {
                      setRenamingFolder(folder);
                      setRenameFolderVal(folder);
                    }
                  }}
                  style={{
                    minHeight: 32,
                    padding: "0 10px",
                    borderRadius: 999,
                    border: active ? "1px solid #3B82F6" : "1px solid #1F2937",
                    backgroundColor: active
                      ? "rgba(59,130,246,0.22)"
                      : "#0B1120",
                    color: active ? "#93C5FD" : "#94A3B2",
                    fontSize: 11,
                    fontWeight: 800,
                    whiteSpace: "nowrap",
                    cursor: "pointer",
                  }}
                >
                  {folder}
                </button>
              </div>
            );
          })}
          <button
            type="button"
            onClick={() => setCreatingFolder((v) => !v)}
            style={{
              minHeight: 32,
              padding: "0 9px",
              borderRadius: 999,
              border: "1px dashed #374151",
              backgroundColor: "transparent",
              color: "#60A5FA",
              fontSize: 11,
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: 3,
              whiteSpace: "nowrap",
              cursor: "pointer",
            }}
          >
            <Plus size={12} color="#60A5FA" />
            <span>Folder</span>
          </button>
        </div>

        {creatingFolder && (
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              placeholder="New folder name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              style={{
                flex: 1,
                minHeight: 36,
                borderRadius: 8,
                border: "1px solid #3B82F6",
                backgroundColor: "#0B1120",
                color: "#F8FAFC",
                fontSize: 12,
                padding: "0 10px",
              }}
            />
            <button
              type="button"
              onClick={() => {
                const name = newFolderName.trim();
                if (!name) return;
                updateMeta((prev) => ({
                  ...prev,
                  folders: prev.folders.includes(name)
                    ? prev.folders
                    : [...prev.folders, name],
                }));
                setActiveFolder(name);
                setNewFolderName("");
                setCreatingFolder(false);
              }}
              style={{
                minHeight: 36,
                padding: "0 12px",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#3B82F6",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Add
            </button>
          </div>
        )}

        {renamingFolder && (
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              value={renameFolderVal}
              onChange={(e) => setRenameFolderVal(e.target.value)}
              style={{
                flex: 1,
                minHeight: 34,
                borderRadius: 8,
                border: "1px solid #F59E0B",
                backgroundColor: "#0B1120",
                color: "#F8FAFC",
                fontSize: 12,
                padding: "0 10px",
              }}
            />
            <button
              type="button"
              onClick={() => {
                const trimmed = renameFolderVal.trim();
                if (!trimmed || trimmed === renamingFolder) {
                  setRenamingFolder(null);
                  return;
                }
                updateMeta((prev) => {
                  const nextMap: Record<string, string> = {};
                  for (const [k, v] of Object.entries(prev.mapping)) {
                    nextMap[k] = v === renamingFolder ? trimmed : v;
                  }
                  return {
                    ...prev,
                    folders: prev.folders.map((f) =>
                      f === renamingFolder ? trimmed : f
                    ),
                    mapping: nextMap,
                  };
                });
                if (activeFolder === renamingFolder) setActiveFolder(trimmed);
                setRenamingFolder(null);
              }}
              style={{
                minHeight: 34,
                padding: "0 10px",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#F59E0B",
                color: "#111827",
                fontSize: 11,
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              Rename
            </button>
          </div>
        )}

        {/* Batch Action Bar */}
        {selectMode && selectedAssetIds.length > 0 && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 6,
              padding: "6px 8px",
              borderRadius: 10,
              backgroundColor: "#0B1120",
              border: "1px solid #3B82F6",
            }}
          >
            <button
              type="button"
              onClick={() => void handleBatchCompressSelected()}
              disabled={Boolean(batchProgress)}
              style={{
                minHeight: 36,
                padding: "0 10px",
                borderRadius: 8,
                border: "none",
                backgroundColor: "#3B82F6",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Batch Compress Selected ({selectedAssetIds.length})
            </button>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) moveSelectedToFolder(e.target.value);
              }}
              style={{
                minHeight: 36,
                borderRadius: 8,
                border: "1px solid #374151",
                backgroundColor: "#1F2937",
                color: "#F8FAFC",
                fontSize: 11,
                fontWeight: 700,
                padding: "0 8px",
              }}
            >
              <option value="" disabled>
                Move to Folder...
              </option>
              {allFolderNames.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        )}

        {batchProgress && (
          <View className="rounded-xl border border-[#3B82F6]/40 bg-[#3B82F6]/10 p-2 gap-1.5">
            <Text className="text-[11px] font-bold text-[#93C5FD]">
              Compressing {batchProgress.done} / {batchProgress.total} — Saved{" "}
              {formatBytes(batchProgress.savedBytes)} total
            </Text>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                backgroundColor: "#1F2937",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${Math.round(
                    (batchProgress.done / Math.max(1, batchProgress.total)) * 100
                  )}%`,
                  backgroundColor: "#3B82F6",
                  transition: "width 180ms ease",
                }}
              />
            </div>
          </View>
        )}

        {notice && (
          <View className="rounded-xl border border-[#22C55E]/40 bg-[#22C55E]/15 p-2">
            <Text className="text-[11px] font-bold text-[#86EFAC]">{notice}</Text>
          </View>
        )}

        {error && (
          <View className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 p-2">
            <Text className="text-[11px] font-bold text-[#EF4444]">{error}</Text>
          </View>
        )}
      </View>

      {/* Asset Grid */}
      <ScrollView className="flex-1 p-2.5">
        {loading ? (
          <Text className="p-4 text-xs text-[#9AA3B2]">Loading assets...</Text>
        ) : filteredAssets.length === 0 ? (
          <Text className="p-4 text-xs text-[#9AA3B2]">
            No images in "{activeFolder}". Upload an image or move assets here.
          </Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {filteredAssets.map((asset) => {
              const checked = selectedAssetIds.includes(asset.id);
              const isBusy = compressingOneId === asset.id;
              return (
                <View
                  key={asset.id}
                  style={{ width: "48%" }}
                  className="rounded-xl border border-[#1F2937] bg-[#0B1120] overflow-hidden"
                >
                  <Pressable
                    onPress={() =>
                      selectMode ? toggleAssetSelect(asset.id) : onSelectAsset(asset)
                    }
                    // @ts-expect-error web onContextMenu suppresses mobile long-press menu
                    onContextMenu={(e: { preventDefault: () => void }) =>
                      e.preventDefault()
                    }
                    accessibilityLabel={`Select ${asset.alt || "image"}`}
                    className="aspect-square bg-[#0B0D11] relative"
                    style={
                      Platform.OS === "web"
                        ? ({
                            userSelect: "none",
                            WebkitUserSelect: "none",
                            WebkitTouchCallout: "none",
                            cursor: "pointer",
                          } as unknown as object)
                        : undefined
                    }
                  >
                    {Platform.OS === "web" && (
                      <img
                        src={assetUrl(asset.storage_path)}
                        alt={asset.alt ?? ""}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          pointerEvents: "none",
                          userSelect: "none",
                          WebkitUserSelect: "none",
                          WebkitTouchCallout: "none",
                        }}
                      />
                    )}
                    {selectMode && (
                      <div
                        style={{
                          position: "absolute",
                          top: 6,
                          right: 6,
                          width: 22,
                          height: 22,
                          borderRadius: 6,
                          backgroundColor: checked ? "#3B82F6" : "rgba(15,23,42,0.8)",
                          border: "1.5px solid #FFFFFF",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {checked && <CheckCircle size={13} color="#FFFFFF" />}
                      </div>
                    )}
                  </Pressable>
                  <View className="flex-row items-center justify-between px-1.5 py-1 gap-1">
                    <Text
                      className="text-[10px] font-bold text-[#94A3B8] flex-1"
                      numberOfLines={1}
                    >
                      {asset.width ? `${asset.width}×${asset.height}` : "Image"}
                    </Text>
                    <button
                      type="button"
                      disabled={Boolean(compressingOneId || batchProgress)}
                      onClick={() => void handleCompressSingle(asset)}
                      style={{
                        minHeight: 28,
                        padding: "0 6px",
                        borderRadius: 6,
                        border: "1px solid #374151",
                        backgroundColor: "#1F2937",
                        color: "#93C5FD",
                        fontSize: 9,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                      title="Compress image"
                    >
                      {isBusy ? "..." : "Zip"}
                    </button>
                    <Pressable
                      onPress={() => handleDelete(asset)}
                      accessibilityLabel="Delete asset"
                      className="min-h-[32px] min-w-[32px] items-center justify-center"
                    >
                      <Trash2 size={13} color="#EF4444" />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Built-in artwork */}
        <View className="mt-4 pt-3 border-t border-[#1F2937] gap-2 pb-4">
          <Text className="text-[10px] font-extrabold uppercase text-[#9AA3B2]">
            Built-in Artwork
          </Text>
          {BUILTIN_ASSETS.map((b) => (
            <Pressable
              key={b.id}
              onPress={() => {
                if (onSelectBuiltin) {
                  onSelectBuiltin(b);
                }
              }}
              // @ts-expect-error web onContextMenu suppresses mobile long-press menu
              onContextMenu={(e: { preventDefault: () => void }) =>
                e.preventDefault()
              }
              accessibilityLabel={`Select ${b.label}`}
              className="min-h-[56px] rounded-xl border border-[#1F2937] bg-[#0B1120] p-2 flex-row items-center gap-2.5 active:border-[#3B82F6]"
              style={
                Platform.OS === "web"
                  ? ({
                      userSelect: "none",
                      WebkitUserSelect: "none",
                      WebkitTouchCallout: "none",
                      cursor: onSelectBuiltin ? "pointer" : "default",
                    } as unknown as object)
                  : undefined
              }
            >
              {Platform.OS === "web" && (
                <img
                  src={b.url}
                  alt={b.label}
                  loading="lazy"
                  draggable={false}
                  style={{
                    width: 44,
                    height: 44,
                    objectFit: "cover",
                    borderRadius: 8,
                    pointerEvents: "none",
                    userSelect: "none",
                    WebkitUserSelect: "none",
                    WebkitTouchCallout: "none",
                  }}
                />
              )}
              <View className="flex-1 min-w-0">
                <Text
                  className="text-xs font-bold text-[#E6E9EF]"
                  numberOfLines={1}
                >
                  {b.label}
                </Text>
                <Text className="text-[10px] text-[#9AA3B2]">
                  {b.width}×{b.height} • Tap to apply
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <UploadCompressionModal
        file={pendingUploadFile}
        onCancel={() => setPendingUploadFile(null)}
        onUploaded={(uploaded, summary) => {
          setPendingUploadFile(null);
          if (activeFolder !== "All Assets") {
            updateMeta((prev) => ({
              ...prev,
              mapping: { ...prev.mapping, [uploaded.id]: activeFolder },
            }));
          }
          setAssets((prev) => [uploaded, ...prev]);
          setNotice(summary);
          onSelectAsset(uploaded);
        }}
      />
    </View>
  );
}
