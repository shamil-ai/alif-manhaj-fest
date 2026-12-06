import React, { Suspense, lazy, useState } from "react";
import { Text, View } from "react-native";
import { ColorPickerField } from "@/components/editor/ColorPickerField";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import {
  compressAndUploadSiteImage,
  DEFAULT_COMPRESSION_OPTIONS,
  formatBytes,
  type CompressFormat,
} from "@/components/editor/ImageCompressor";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { adminUploadAsset } from "@/lib/api/siteEditorApi";
import { getBuiltinAsset } from "@/lib/siteEditor/builtinAssets";
import { resolveTextureUrl } from "@/components/site/fx/buildFxStyle";
import { resolveUnifiedAssetUrl } from "@/lib/siteEditor/assetRegistry";
import {
  DrawerPillButton,
  DrawerSectionLabel,
  DrawerStepper,
} from "./DrawerPrimitives";

const LazyBgRemoverModal = lazy(() =>
  import("@/editor/modules/image-studio/BgRemoverModal").then((m) => ({
    default: m.BgRemoverModal,
  }))
);
const LazyPixelEraserModal = lazy(() =>
  import("@/editor/modules/image-studio/PixelEraserModal").then((m) => ({
    default: m.PixelEraserModal,
  }))
);

async function saveProcessedImageBlob(
  ctx: DrawerProps["ctx"],
  sectionId: string,
  elementId: string,
  alt: string,
  actionLabel: string,
  blob: Blob,
  width: number,
  height: number,
  format: "png" | "webp" = "png"
): Promise<void> {
  const mime = format === "webp" ? "image/webp" : "image/png";
  const uploaded = await adminUploadAsset({
    file: blob,
    ext: format,
    mime,
    width,
    height,
    alt,
  });

  ctx.commit(actionLabel, (d) =>
    updateElementInDoc(d, sectionId, ctx.breakpoint, elementId, (cur) => {
      if (cur.kind !== "image") return cur;
      const orig =
        cur.fx?.original ??
        ({
          assetId:
            typeof cur.props.assetId === "string"
              ? cur.props.assetId
              : undefined,
          path: typeof cur.props.path === "string" ? cur.props.path : undefined,
          builtinId:
            typeof cur.props.builtinId === "string"
              ? cur.props.builtinId
              : undefined,
        } as NonNullable<typeof cur.fx>["original"]);
      return {
        ...cur,
        props: {
          ...cur.props,
          assetId: uploaded.id,
          path: uploaded.storage_path,
          builtinId: undefined,
        },
        fx: { ...(cur.fx ?? {}), original: orig },
      };
    })
  );
  ctx.onShowToast(`Saved ${format.toUpperCase()} & kept original backup`);
}

export function ImageCropPresetsDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  if (!el || !sec || el.kind !== "image") return null;

  const presets: { id: string; label: string; ratio?: number; circle?: boolean }[] = [
    { id: "free", label: "Free" },
    { id: "1:1", label: "1:1", ratio: 1 },
    { id: "16:9", label: "16:9", ratio: 16 / 9 },
    { id: "4:3", label: "4:3", ratio: 4 / 3 },
    { id: "3:2", label: "3:2", ratio: 3 / 2 },
    { id: "9:16", label: "9:16", ratio: 9 / 16 },
    { id: "4:5", label: "4:5", ratio: 4 / 5 },
    { id: "circle", label: "Circle", ratio: 1, circle: true },
  ];

  const applyPreset = (ratio?: number, circle?: boolean) => {
    ctx.commit("Apply crop preset", (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => {
        if (cur.kind !== "image") return cur;
        let nextW = cur.w;
        let nextH = cur.h;
        if (ratio) {
          const cx = cur.x + cur.w / 2;
          const cy = cur.y + cur.h / 2;
          const longest = Math.max(cur.w, cur.h);
          if (ratio >= 1) {
            nextW = longest;
            nextH = Math.max(24, Math.round(longest / ratio));
          } else {
            nextH = longest;
            nextW = Math.max(24, Math.round(longest * ratio));
          }
          return {
            ...cur,
            x: Math.round(cx - nextW / 2),
            y: Math.round(cy - nextH / 2),
            w: nextW,
            h: nextH,
            fx: circle
              ? { ...(cur.fx ?? {}), mask: { kind: "shape", shape: "circle" } }
              : cur.fx,
          };
        }
        return cur;
      })
    );
  };

  const rotate90 = () => {
    const curRot = Number(el.props.contentRotate ?? 0);
    const nextRot = (curRot + 90) % 360;
    ctx.commit("Rotate 90°", (d) =>
      updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
        cur.kind === "image"
          ? { ...cur, props: { ...cur.props, contentRotate: nextRot } }
          : cur
      )
    );
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Crop Presets</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((p) => (
          <DrawerPillButton
            key={p.id}
            label={p.label}
            onPress={() => applyPreset(p.ratio, p.circle)}
          />
        ))}
      </View>
      <View className="flex-row gap-2">
        <DrawerPillButton label="Rotate 90°" onPress={rotate90} />
        <DrawerPillButton
          label="Reset Crop"
          danger
          onPress={() =>
            ctx.commit("Reset crop", (d) =>
              updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                cur.kind === "image"
                  ? {
                      ...cur,
                      props: { ...cur.props, crop: undefined, contentRotate: 0 },
                      fx: cur.fx ? { ...cur.fx, mask: undefined } : undefined,
                    }
                  : cur
              )
            )
          }
        />
      </View>
    </View>
  );
}

export function ImageEraserDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const [modalOpen, setModalOpen] = useState(false);
  const [initialMode, setInitialMode] = useState<"erase" | "restore">("erase");

  if (!el || !sec || el.kind !== "image") return null;

  const imgUrl = resolveTextureUrl({
    path: typeof el.props.path === "string" ? el.props.path : undefined,
    builtinId:
      typeof el.props.builtinId === "string" ? el.props.builtinId : undefined,
  });

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Interactive Pixel Eraser & Restore Brush</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="Open Pixel Eraser Studio"
          active
          onPress={() => {
            if (!imgUrl) {
              ctx.onShowToast("Image URL unavailable");
              return;
            }
            setInitialMode("erase");
            setModalOpen(true);
          }}
        />
        <DrawerPillButton
          label="Restore Brush"
          onPress={() => {
            if (!imgUrl) {
              ctx.onShowToast("Image URL unavailable");
              return;
            }
            setInitialMode("restore");
            setModalOpen(true);
          }}
        />
        {el.fx?.original ? (
          <DrawerPillButton
            label="Restore Original"
            danger
            onPress={() =>
              ctx.commit("Restore original image", (d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                  cur.kind === "image" && cur.fx?.original
                    ? {
                        ...cur,
                        props: { ...cur.props, ...cur.fx.original },
                        fx: { ...cur.fx, original: undefined },
                      }
                    : cur
                )
              )
            }
          />
        ) : null}
      </View>
      <Text className="text-[11px] text-[#9AA3B2]">
        Supports Erase/Restore brush, Touch Offset Cursor, Zoom/Pan, checkerboard preview & brush Undo/Redo.
      </Text>

      {imgUrl && modalOpen && (
        <Suspense fallback={null}>
          <LazyPixelEraserModal
            visible={modalOpen}
            imageUrl={imgUrl}
            initialMode={initialMode}
            onClose={() => setModalOpen(false)}
            onSaveBlob={(blob, w, h) =>
              saveProcessedImageBlob(
                ctx,
                sec.id,
                el.id,
                String(el.props.alt ?? ""),
                "Pixel Eraser edit",
                blob,
                w,
                h,
                "webp"
              )
            }
          />
        </Suspense>
      )}
    </View>
  );
}

function parseHexRgb(hex: string): [number, number, number] {
  const c = hex.replace("#", "").trim();
  if (c.length === 3) {
    return [
      parseInt(c[0] + c[0], 16) || 255,
      parseInt(c[1] + c[1], 16) || 255,
      parseInt(c[2] + c[2], 16) || 255,
    ];
  }
  return [
    parseInt(c.slice(0, 2), 16) || 255,
    parseInt(c.slice(2, 4), 16) || 255,
    parseInt(c.slice(4, 6), 16) || 255,
  ];
}

export function ImageEraseColorDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const [targetColor, setTargetColor] = useState("#FFFFFF");
  const [tolerance, setTolerance] = useState(25);
  const [smoothing, setSmoothing] = useState(4);
  const [busy, setBusy] = useState(false);
  const [bgModalOpen, setBgModalOpen] = useState(false);

  if (!el || !sec || el.kind !== "image") return null;

  const imgUrl = resolveTextureUrl({
    path: typeof el.props.path === "string" ? el.props.path : undefined,
    builtinId:
      typeof el.props.builtinId === "string" ? el.props.builtinId : undefined,
  });

  const handleApplyEraseColor = async () => {
    if (!imgUrl || busy || typeof document === "undefined") return;
    setBusy(true);
    try {
      const [tr, tg, tb] = parseHexRgb(targetColor);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error("Could not load image for processing"));
        im.src = imgUrl;
      });
      const w = img.naturalWidth || el.w;
      const h = img.naturalHeight || el.h;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const c2d = canvas.getContext("2d");
      if (!c2d) throw new Error("Canvas unavailable");
      c2d.drawImage(img, 0, 0, w, h);
      const imgData = c2d.getImageData(0, 0, w, h);
      const data = imgData.data;
      const maxDist = (tolerance / 100) * 441.67;
      const feather = Math.max(1, (smoothing / 20) * 60);

      for (let i = 0; i < data.length; i += 4) {
        const dr = data[i] - tr;
        const dg = data[i + 1] - tg;
        const db = data[i + 2] - tb;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        if (dist <= maxDist) {
          data[i + 3] = 0;
        } else if (dist < maxDist + feather) {
          const factor = (dist - maxDist) / feather;
          data[i + 3] = Math.round(data[i + 3] * factor);
        }
      }
      c2d.putImageData(imgData, 0, 0);
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, "image/png")
      );
      if (!blob) throw new Error("PNG export failed");
      await saveProcessedImageBlob(
        ctx,
        sec.id,
        el.id,
        String(el.props.alt ?? ""),
        "Erase color",
        blob,
        w,
        h,
        "png"
      );
    } catch (err) {
      ctx.onShowToast(
        err instanceof Error ? err.message : "Erase color failed"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label="Open Smart BG Remover"
          active
          onPress={() => {
            if (!imgUrl) {
              ctx.onShowToast("Image URL unavailable");
              return;
            }
            setBgModalOpen(true);
          }}
        />
      </View>
      <ColorPickerField label="Target Color" value={targetColor} onChange={setTargetColor} />
      <DrawerStepper label="Tolerance" value={tolerance} min={0} max={100} step={5} onChange={setTolerance} />
      <DrawerStepper label="Edge Smoothing" value={smoothing} min={0} max={20} step={1} unit="px" onChange={setSmoothing} />
      <View className="flex-row flex-wrap gap-2">
        <DrawerPillButton
          label={busy ? "Processing..." : "Quick Key Color"}
          onPress={() => void handleApplyEraseColor()}
        />
        {el.fx?.original ? (
          <DrawerPillButton
            label="Restore Original"
            danger
            onPress={() =>
              ctx.commit("Restore original image", (d) =>
                updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
                  cur.kind === "image" && cur.fx?.original
                    ? {
                        ...cur,
                        props: { ...cur.props, ...cur.fx.original },
                        fx: { ...cur.fx, original: undefined },
                      }
                    : cur
                )
              )
            }
          />
        ) : null}
      </View>

      {imgUrl && bgModalOpen && (
        <Suspense fallback={null}>
          <LazyBgRemoverModal
            visible={bgModalOpen}
            imageUrl={imgUrl}
            initialColor={targetColor}
            onClose={() => setBgModalOpen(false)}
            onSaveBlob={(blob, w, h, fmt) =>
              saveProcessedImageBlob(
                ctx,
                sec.id,
                el.id,
                String(el.props.alt ?? ""),
                "Smart BG Remover",
                blob,
                w,
                h,
                fmt
              )
            }
          />
        </Suspense>
      )}
    </View>
  );
}

export function ImageCompressDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const [format, setFormat] = useState<CompressFormat>(
    DEFAULT_COMPRESSION_OPTIONS.format
  );
  const [quality, setQuality] = useState<number>(
    DEFAULT_COMPRESSION_OPTIONS.quality
  );
  const [maxDimension, setMaxDimension] = useState<number | null>(
    DEFAULT_COMPRESSION_OPTIONS.maxDimension
  );
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  if (!el || !sec || el.kind !== "image") return null;

  const path = typeof el.props.path === "string" ? el.props.path : undefined;
  const builtin = getBuiltinAsset(
    typeof el.props.builtinId === "string" ? el.props.builtinId : undefined
  );
  const sourceUrl = path
    ? (resolveUnifiedAssetUrl(path) ?? "")
    : builtin?.url;

  const runCompress = async () => {
    if (!sourceUrl || busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const { asset, stats } = await compressAndUploadSiteImage(
        sourceUrl,
        { format, quality, maxDimension },
        typeof el.props.alt === "string" ? el.props.alt : el.name
      );
      ctx.commit("Compress image layer", (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) => ({
          ...cur,
          props: {
            ...cur.props,
            path: asset.storage_path,
            builtinId: undefined,
          },
        }))
      );
      const summary = `${formatBytes(stats.originalBytes)} → ${formatBytes(
        stats.compressedBytes
      )} (${stats.reductionPct >= 0 ? `-${stats.reductionPct}%` : `+${Math.abs(stats.reductionPct)}%`})`;
      setStatus(summary);
      ctx.onShowToast(`Compressed: ${summary}`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Compression failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Optimize & Compress Image</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {(
          [
            { id: "webp", label: "WebP (Default)" },
            { id: "jpeg", label: "JPEG" },
            { id: "png", label: "PNG" },
          ] as { id: CompressFormat; label: string }[]
        ).map((f) => (
          <DrawerPillButton
            key={f.id}
            label={f.label}
            active={format === f.id}
            onPress={() => setFormat(f.id)}
          />
        ))}
      </View>

      <DrawerStepper
        label="Quality"
        value={quality}
        min={10}
        max={100}
        step={5}
        unit="%"
        onChange={setQuality}
      />

      <DrawerSectionLabel>Max Dimension</DrawerSectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {([null, 1920, 1280, 800] as const).map((dim) => (
          <DrawerPillButton
            key={String(dim)}
            label={dim === null ? "Original" : `${dim}px`}
            active={maxDimension === dim}
            onPress={() => setMaxDimension(dim)}
          />
        ))}
      </View>

      <DrawerPillButton
        label={busy ? "Compressing..." : "Compress Selected Image"}
        active
        onPress={() => void runCompress()}
      />

      {status && (
        <Text className="text-[11px] font-bold text-[#60A5FA]">{status}</Text>
      )}
    </View>
  );
}
