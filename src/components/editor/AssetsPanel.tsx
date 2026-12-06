import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, Text, View } from "react-native";
import { Trash2, Upload } from "@/components/ui/Icons";
import { processAndUploadSiteImageWithStats } from "@/components/editor/imageUpload";
import { formatBytes } from "@/lib/imageCompressor";
import {
  AssetInUseError,
  adminDeleteAsset,
  adminListAssets,
} from "@/lib/api/siteEditorApi";
import type { SiteAssetRow } from "@/lib/siteEditor/types";
import { BUILTIN_ASSETS, type BuiltinAssetEntry } from "@/lib/siteEditor/builtinAssets";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";

function assetUrl(path: string): string {
  return (resolveUnifiedAssetUrl(path) ?? "");
}

export function AssetsPanel({
  onSelectAsset,
  onSelectBuiltin,
  pickerLabel,
}: {
  onSelectAsset: (asset: SiteAssetRow) => void;
  onSelectBuiltin?: (builtin: BuiltinAssetEntry) => void;
  pickerLabel?: string;
}) {
  const [assets, setAssets] = useState<SiteAssetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [autoCompress, setAutoCompress] = useState(true);
  const [compressSummary, setCompressSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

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
    refresh();
  }, []);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(true);
    setError(null);
    setCompressSummary(null);
    try {
      const { asset, stats } = await processAndUploadSiteImageWithStats(
        files[0],
        "",
        { compress: autoCompress }
      );
      setAssets((prev) => [asset, ...prev]);
      setCompressSummary(
        stats.compressed
          ? `Compressed ${formatBytes(stats.originalBytes)} → ${formatBytes(
              stats.compressedBytes
            )} (-${stats.savedPercent}%)`
          : `Uploaded original (${formatBytes(stats.originalBytes)})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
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

  return (
    <View className="flex-1">
      <View className="p-3 border-b border-slate-200 gap-2">
        {pickerLabel && (
          <Text className="text-[11px] font-extrabold text-[#0038FF]">
            {pickerLabel}
          </Text>
        )}
        {Platform.OS === "web" && (
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            onChange={(e) => handleFiles(e.target.files)}
            style={{ display: "none" }}
          />
        )}
        <Pressable
          onPress={() => inputRef.current?.click()}
          disabled={uploading}
          accessibilityLabel="Upload image"
          className="min-h-[44px] flex-row items-center justify-center gap-2 rounded-xl bg-[#0038FF] px-3"
        >
          <Upload size={15} color="#FFFFFF" />
          <Text className="text-xs font-extrabold text-white">
            {uploading ? "Compressing & Uploading..." : "Upload Image"}
          </Text>
        </Pressable>

        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-[10px] font-bold text-slate-500">
            Client-side WebP Compression
          </Text>
          <Pressable
            onPress={() => setAutoCompress((v) => !v)}
            className={`rounded-lg px-2 py-1 border ${
              autoCompress
                ? "border-[#00A878]/35 bg-[#00A878]/10"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <Text
              className={`text-[10px] font-extrabold ${
                autoCompress ? "text-[#00A878]" : "text-slate-600"
              }`}
            >
              {autoCompress ? "Auto WebP ON" : "Original OFF"}
            </Text>
          </Pressable>
        </View>

        {compressSummary && (
          <View className="rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5">
            <Text className="text-[10px] font-extrabold text-emerald-800">
              {compressSummary}
            </Text>
          </View>
        )}

        {error && (
          <View className="rounded-xl border border-rose-200 bg-rose-50 p-2">
            <Text className="text-[11px] font-bold text-rose-700">{error}</Text>
          </View>
        )}
      </View>

      <ScrollView className="flex-1 p-2.5">
        {loading ? (
          <Text className="p-4 text-xs text-slate-500">Loading assets...</Text>
        ) : assets.length === 0 ? (
          <Text className="p-4 text-xs text-slate-500">
            No uploaded images yet.
          </Text>
        ) : (
          <View className="grid grid-cols-2 gap-2">
            {assets.map((asset) => (
              <View
                key={asset.id}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                <Pressable
                  onPress={() => onSelectAsset(asset)}
                  accessibilityLabel={`Select ${asset.alt || "image"}`}
                  className="aspect-square bg-slate-100"
                >
                  {Platform.OS === "web" && (
                    <img
                      src={assetUrl(asset.storage_path)}
                      alt={asset.alt ?? ""}
                      loading="lazy"
                      decoding="async"
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  )}
                </Pressable>
                <View className="flex-row items-center justify-between px-2 py-1">
                  <Text className="text-[10px] font-bold text-slate-500 flex-1" numberOfLines={1}>
                    {asset.width ? `${asset.width}×${asset.height}` : "Image"}
                  </Text>
                  <Pressable
                    onPress={() => handleDelete(asset)}
                    accessibilityLabel="Delete asset"
                    className="min-h-[44px] min-w-[44px] items-center justify-center"
                  >
                    <Trash2 size={13} color="#E11D48" />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        <View className="mt-4 pt-3 border-t border-slate-200 gap-2">
          <Text className="text-[10px] font-extrabold uppercase text-slate-500">
            Built-in Artwork (Read-only)
          </Text>
          {BUILTIN_ASSETS.map((b) => (
            <Pressable
              key={b.id}
              disabled={!onSelectBuiltin}
              onPress={() => onSelectBuiltin?.(b)}
              className="rounded-xl border border-slate-200 bg-slate-50 p-2 flex-row items-center gap-2"
            >
              {Platform.OS === "web" && (
                <img
                  src={b.url}
                  alt={b.label}
                  loading="lazy"
                  style={{
                    width: 40,
                    height: 40,
                    objectFit: "cover",
                    borderRadius: 8,
                  }}
                />
              )}
              <View className="flex-1 min-w-0">
                <Text className="text-[11px] font-bold text-slate-700" numberOfLines={1}>
                  {b.label}
                </Text>
                <Text className="text-[10px] text-slate-400">
                  {b.width}×{b.height}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
