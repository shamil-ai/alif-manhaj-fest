import React, { useEffect, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import {
  compressAndUploadSiteImage,
  compressImageSource,
  formatBytes,
  type CompressFormat,
  type CompressionResult,
} from "@/components/editor/ImageCompressor";
import { adminUploadAsset } from "@/lib/api/siteEditorApi";
import type { SiteAssetRow } from "@/lib/siteEditor/types";

const MAX_RAW_UPLOAD_BYTES = 20 * 1024 * 1024;

function readNaturalDimensions(
  file: File
): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({});
    };
    img.src = url;
  });
}

function getExtAndMime(file: File): {
  ext: "webp" | "png" | "jpg" | "jpeg" | "avif" | "gif" | "svg";
  mime: string;
} {
  const mime = (file.type || "").toLowerCase();
  if (mime === "image/webp" || /\.webp$/i.test(file.name)) {
    return { ext: "webp", mime: "image/webp" };
  }
  if (mime === "image/png" || /\.png$/i.test(file.name)) {
    return { ext: "png", mime: "image/png" };
  }
  if (mime === "image/avif" || /\.avif$/i.test(file.name)) {
    return { ext: "avif", mime: "image/avif" };
  }
  if (mime === "image/gif" || /\.gif$/i.test(file.name)) {
    return { ext: "gif", mime: "image/gif" };
  }
  if (mime === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    return { ext: "svg", mime: "image/svg+xml" };
  }
  return { ext: "jpg", mime: "image/jpeg" };
}

export function UploadCompressionModal({
  file,
  onCancel,
  onUploaded,
}: {
  file: File | null;
  onCancel: () => void;
  onUploaded: (asset: SiteAssetRow, summaryMsg: string) => void;
}) {
  const [quality, setQuality] = useState(80);
  const [maxDimension, setMaxDimension] = useState<number | null>(1280);
  const [customName, setCustomName] = useState("");
  const [selectedFormat, setSelectedFormat] = useState<CompressFormat | "original">("webp");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<CompressionResult | null>(null);
  const [estimating, setEstimating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file || Platform.OS !== "web") {
      setPreviewUrl(null);
      return;
    }
    setCustomName(file.name.replace(/\.[^.]+$/, ""));
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    if (!file || Platform.OS !== "web") {
      setEstimate(null);
      return;
    }
    if (selectedFormat === "original") {
      setEstimate(null);
      setEstimating(false);
      return;
    }
    let cancelled = false;
    setEstimating(true);
    setError(null);
    const timer = setTimeout(() => {
      compressImageSource(file, { format: selectedFormat, quality, maxDimension })
        .then((res) => {
          if (!cancelled) {
            setEstimate(res);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : "Could not inspect image");
          }
        })
        .finally(() => {
          if (!cancelled) setEstimating(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [file, quality, maxDimension, selectedFormat]);

  if (!file || Platform.OS !== "web") return null;

  const finalName = customName.trim() || file.name.replace(/\.[^.]+$/, "");

  const handleCompressUpload = async () => {
    if (uploading) return;
    if (selectedFormat === "original") {
      await handleKeepOriginal();
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const targetFmt: CompressFormat = selectedFormat;
      const converted = await compressImageSource(file, {
        format: targetFmt,
        quality,
        maxDimension,
      });
      const asset = await adminUploadAsset({
        file: converted.blob,
        ext: converted.ext,
        mime: converted.mime,
        width: converted.width,
        height: converted.height,
        alt: finalName,
        customName: finalName,
      });
      onUploaded(
        asset,
        `Uploaded ${finalName}.${converted.ext} (${formatBytes(file.size)} → ${formatBytes(
          converted.compressedBytes
        )})`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleKeepOriginal = async () => {
    if (uploading) return;
    if (file.size > MAX_RAW_UPLOAD_BYTES) {
      setError(
        `Original file is ${formatBytes(
          file.size
        )}, which exceeds the 20 MB raw upload limit. Use Compress instead.`
      );
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const { ext, mime } = getExtAndMime(file);
      const dims = await readNaturalDimensions(file);
      const asset = await adminUploadAsset({
        file,
        ext,
        mime,
        width: dims.width,
        height: dims.height,
        alt: finalName,
        customName: finalName,
      });
      onUploaded(asset, `Uploaded original (${formatBytes(file.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Original upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 250,
        backgroundColor: "rgba(11, 13, 17, 0.8)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <View className="w-full max-w-md rounded-2xl border border-[#262B36] bg-[#111827] p-4 gap-3 shadow-2xl">
        <Text className="text-base font-black text-[#F8FAFC]">
          Compress this photo before uploading?
        </Text>
        <Text className="text-xs text-[#94A3B8]">
          Optimize to WebP for faster loading, or keep the untouched original file. All uploads save under unified `/assets/editor/` paths.
        </Text>

        {previewUrl && (
          <div
            style={{
              height: 140,
              borderRadius: 12,
              backgroundColor: "#0B1120",
              border: "1px solid #1F2937",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <img
              src={previewUrl}
              alt="Preview"
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                objectFit: "contain",
              }}
            />
          </div>
        )}

        {/* Rename & Format Controls */}
        <View className="gap-2 rounded-xl border border-[#1F2937] bg-[#0B1120] p-3">
          <View className="gap-1">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
              File Name (Rename)
            </Text>
            <TextInput
              value={customName}
              onChangeText={setCustomName}
              placeholder="image-name"
              placeholderTextColor="#64748B"
              className="min-h-[38px] rounded-lg border border-[#334155] bg-[#111827] px-3 text-xs font-semibold text-[#F8FAFC]"
            />
          </View>
          <View className="gap-1">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Output Format
            </Text>
            <View className="flex-row gap-1.5">
              {(
                [
                  { id: "webp", label: "WebP" },
                  { id: "jpeg", label: "JPG" },
                  { id: "png", label: "PNG" },
                  { id: "original", label: "Original" },
                ] as const
              ).map((fmt) => {
                const active = selectedFormat === fmt.id;
                return (
                  <Pressable
                    key={fmt.id}
                    onPress={() => setSelectedFormat(fmt.id)}
                    className={`flex-1 min-h-[34px] rounded-lg items-center justify-center border ${
                      active
                        ? "bg-white border-white"
                        : "bg-[#121212] border-[#262626]"
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        active ? "text-black" : "text-[#A1A1AA]"
                      }`}
                    >
                      {fmt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        {/* Size Comparison Bar */}
        <View className="flex-row items-center justify-between rounded-xl border border-[#1F2937] bg-[#0B1120] px-3 py-2.5">
          <View>
            <Text className="text-[10px] font-bold uppercase text-[#94A3B8]">
              Original Size
            </Text>
            <Text className="text-sm font-black text-[#E2E8F0]">
              {formatBytes(file.size)}
            </Text>
          </View>
          <Text className="text-xs font-black text-white">→</Text>
          <View className="items-end">
            <Text className="text-[10px] font-bold uppercase text-[#A1A1AA]">
              Compressed Preview
            </Text>
            <Text className="text-sm font-black text-white">
              {estimating
                ? "Calculating..."
                : estimate
                ? `${formatBytes(estimate.compressedBytes)} (${
                    estimate.reductionPct >= 0
                      ? `-${estimate.reductionPct}%`
                      : `+${Math.abs(estimate.reductionPct)}%`
                  })`
                : "--"}
            </Text>
          </View>
        </View>

        {/* Quality Slider */}
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-extrabold text-white">
              WebP Quality
            </Text>
            <EditableNumberValue
              value={quality}
              min={10}
              max={100}
              step={5}
              unit="%"
              ariaLabel="WebP compression quality"
              onChange={setQuality}
            />
          </View>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            style={{ width: "100%" }}
          />
        </View>

        {/* Max Dimension */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8" }}>
            Max Size:
          </span>
          {([null, 1920, 1280, 800] as const).map((dim) => (
            <button
              key={String(dim)}
              type="button"
              onClick={() => setMaxDimension(dim)}
              style={{
                minHeight: 30,
                padding: "0 10px",
                borderRadius: 8,
                border:
                  maxDimension === dim
                    ? "1px solid #FFFFFF"
                    : "1px solid #262626",
                backgroundColor:
                  maxDimension === dim ? "#FFFFFF" : "#121212",
                color: maxDimension === dim ? "#000000" : "#FFFFFF",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {dim === null ? "Original" : `${dim}px`}
            </button>
          ))}
        </div>

        {error && (
          <View className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/15 p-2">
            <Text className="text-xs font-bold text-[#EF4444]">{error}</Text>
          </View>
        )}

        <View className="flex-row gap-2 pt-1">
          <Pressable
            onPress={onCancel}
            disabled={uploading}
            className="min-h-[44px] px-3.5 items-center justify-center rounded-xl border border-[#374151] bg-[#181B22]"
          >
            <Text className="text-xs font-bold text-[#94A3B8]">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={() => void handleKeepOriginal()}
            disabled={uploading}
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[#374151] bg-[#1F2937] px-3"
          >
            <Text className="text-xs font-extrabold text-[#E2E8F0]">
              Keep Original
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void handleCompressUpload()}
            disabled={uploading}
            className="min-h-[44px] flex-1 items-center justify-center rounded-xl bg-white px-3"
          >
            <Text className="text-xs font-extrabold text-black">
              {uploading ? "Uploading..." : "Compress"}
            </Text>
          </Pressable>
        </View>
      </View>
    </div>
  );
}
