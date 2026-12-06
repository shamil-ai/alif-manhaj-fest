import { adminUploadAsset } from "@/lib/api/siteEditorApi";
import type { SiteAssetRow } from "@/lib/siteEditor/types";

export type CompressFormat = "webp" | "jpeg" | "png";

export interface CompressionOptions {
  format: CompressFormat;
  quality: number; // 10..100 (used for webp & jpeg)
  maxDimension: number | null; // null keeps original size
}

export interface CompressionResult {
  blob: Blob;
  ext: "webp" | "jpg" | "png";
  mime: "image/webp" | "image/jpeg" | "image/png";
  originalBytes: number;
  compressedBytes: number;
  savedBytes: number;
  reductionPct: number;
  width: number;
  height: number;
}

export const DEFAULT_COMPRESSION_OPTIONS: CompressionOptions = {
  format: "webp",
  quality: 80,
  maxDimension: 1280,
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function decodeBlobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image."));
    };
    img.src = url;
  });
}

async function resolveInputToBlobAndImage(
  input: File | Blob | string
): Promise<{ blob: Blob; img: HTMLImageElement }> {
  if (typeof input === "string") {
    const res = await fetch(input, { mode: "cors" });
    if (!res.ok) {
      throw new Error(`Failed to fetch image (${res.status})`);
    }
    const blob = await res.blob();
    const img = await decodeBlobToImage(blob);
    return { blob, img };
  }
  const img = await decodeBlobToImage(input);
  return { blob: input, img };
}

export async function compressImageSource(
  input: File | Blob | string,
  opts: Partial<CompressionOptions> = {}
): Promise<CompressionResult> {
  const format: CompressFormat = opts.format ?? DEFAULT_COMPRESSION_OPTIONS.format;
  const qualityPct = Math.max(
    10,
    Math.min(100, opts.quality ?? DEFAULT_COMPRESSION_OPTIONS.quality)
  );
  const maxDimension =
    opts.maxDimension === undefined
      ? DEFAULT_COMPRESSION_OPTIONS.maxDimension
      : opts.maxDimension;

  const { blob: origBlob, img } = await resolveInputToBlobAndImage(input);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error("Image has invalid dimensions.");
  }

  let scale = 1;
  if (maxDimension && maxDimension > 0) {
    scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  }
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  try {
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable.");
    }

    if (format === "jpeg") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetW, targetH);
    } else {
      ctx.clearRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const qualityFloat = qualityPct / 100;
    let outBlob: Blob | null = null;
    let outMime: CompressionResult["mime"] = "image/webp";
    let outExt: CompressionResult["ext"] = "webp";

    if (format === "webp") {
      const candidate = await canvasToBlobAsync(canvas, "image/webp", qualityFloat);
      if (candidate && candidate.type === "image/webp") {
        outBlob = candidate;
        outMime = "image/webp";
        outExt = "webp";
      }
    } else if (format === "jpeg") {
      const candidate = await canvasToBlobAsync(canvas, "image/jpeg", qualityFloat);
      if (candidate) {
        outBlob = candidate;
        outMime = "image/jpeg";
        outExt = "jpg";
      }
    }

    if (!outBlob && format === "webp") {
      const jpgFallback = await canvasToBlobAsync(canvas, "image/jpeg", qualityFloat);
      if (jpgFallback) {
        outBlob = jpgFallback;
        outMime = "image/jpeg";
        outExt = "jpg";
      }
    }
    if (!outBlob) {
      outBlob = await canvasToBlobAsync(canvas, "image/png");
      outMime = "image/png";
      outExt = "png";
    }

    if (!outBlob) {
      throw new Error("Image encoding failed.");
    }

    const originalBytes = origBlob.size;
    const compressedBytes = outBlob.size;
    const savedBytes = Math.max(0, originalBytes - compressedBytes);
    const reductionPct =
      originalBytes > 0
        ? Math.round(((originalBytes - compressedBytes) / originalBytes) * 100)
        : 0;

    return {
      blob: outBlob,
      ext: outExt,
      mime: outMime,
      originalBytes,
      compressedBytes,
      savedBytes,
      reductionPct,
      width: targetW,
      height: targetH,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function compressAndUploadSiteImage(
  input: File | Blob | string,
  opts: Partial<CompressionOptions> = {},
  alt = ""
): Promise<{ asset: SiteAssetRow; stats: CompressionResult }> {
  const stats = await compressImageSource(input, opts);
  if (stats.compressedBytes > 15 * 1024 * 1024) {
    throw new Error("Compressed image still exceeds 15 MB upload limit.");
  }
  const asset = await adminUploadAsset({
    file: stats.blob,
    ext: stats.ext,
    mime: stats.mime,
    width: stats.width,
    height: stats.height,
    alt,
  });
  return { asset, stats };
}
