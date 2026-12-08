export interface CompressedImageResult {
  blob: Blob;
  fileName: string;
  mime: "image/webp" | "image/jpeg" | "image/png" | "image/gif" | "image/svg+xml" | "image/avif";
  ext: "webp" | "jpg" | "png" | "gif" | "svg" | "avif";
  width: number;
  height: number;
  originalBytes: number;
  compressedBytes: number;
  savedPercent: number;
  compressed: boolean;
}

const DEFAULT_MAX_INPUT_BYTES = 20 * 1024 * 1024; // 20 MB
const DEFAULT_MAX_OUTPUT_BYTES = 5 * 1024 * 1024; // 5 MB

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function replaceFileExt(name: string, ext: string): string {
  const stem = name.replace(/\.[^.]+$/, "") || "image";
  return `${stem}.${ext}`;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("File could not be decoded as an image."));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

/**
 * Compresses & strips EXIF metadata client-side via Canvas WebP (JPEG/PNG fallback),
 * resizing oversized images safely to keep mobile & Supabase uploads crisp and fast.
 */
export async function compressImageFile(
  file: File,
  opts?: {
    maxDimension?: number;
    maxOutputBytes?: number;
    quality?: number;
    enabled?: boolean;
  }
): Promise<CompressedImageResult> {
  if (file.size > DEFAULT_MAX_INPUT_BYTES) {
    throw new Error("Image exceeds the 20 MB maximum upload limit.");
  }

  const allowedInput = [
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/avif",
    "image/gif",
    "image/svg+xml",
  ];
  const rawMime = file.type.toLowerCase();
  const hasAllowedExt = /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file.name);
  if ((rawMime && !allowedInput.includes(rawMime)) || (!rawMime && !hasAllowedExt)) {
    throw new Error("Unsupported image format. Use PNG, JPEG, WebP, AVIF, GIF, or SVG.");
  }

  const isSvg = rawMime === "image/svg+xml" || /\.svg$/i.test(file.name);
  const isGif = rawMime === "image/gif" || /\.gif$/i.test(file.name);
  const isAvif = rawMime === "image/avif" || /\.avif$/i.test(file.name);

  if (isSvg) {
    return {
      blob: file,
      fileName: file.name,
      mime: "image/svg+xml",
      ext: "svg",
      width: 512,
      height: 512,
      originalBytes: file.size,
      compressedBytes: file.size,
      savedPercent: 0,
      compressed: false,
    };
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error("Decoded image has invalid dimensions.");
  }

  const shouldCompress = opts?.enabled !== false && !isGif;
  if (!shouldCompress) {
    const fallbackMime =
      isGif
        ? "image/gif"
        : isAvif
        ? "image/avif"
        : rawMime === "image/webp"
        ? "image/webp"
        : rawMime === "image/png"
        ? "image/png"
        : "image/jpeg";
    const fallbackExt =
      fallbackMime === "image/gif"
        ? "gif"
        : fallbackMime === "image/avif"
        ? "avif"
        : fallbackMime === "image/webp"
        ? "webp"
        : fallbackMime === "image/png"
        ? "png"
        : "jpg";
    return {
      blob: file,
      fileName: file.name,
      mime: fallbackMime,
      ext: fallbackExt,
      width: srcW,
      height: srcH,
      originalBytes: file.size,
      compressedBytes: file.size,
      savedPercent: 0,
      compressed: false,
    };
  }

  const maxDimension = opts?.maxDimension ?? 2048;
  const maxOutputBytes = opts?.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
  const baseQuality = Math.min(0.95, Math.max(0.4, opts?.quality ?? 0.82));

  const ratio = Math.min(1, maxDimension / Math.max(srcW, srcH));
  let targetW = Math.max(1, Math.round(srcW * ratio));
  let targetH = Math.max(1, Math.round(srcH * ratio));

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context is unavailable.");

  let finalBlob: Blob | null = null;
  let finalMime: "image/webp" | "image/jpeg" | "image/png" = "image/webp";
  let finalExt: "webp" | "jpg" | "png" = "webp";

  const qualities = [baseQuality, Math.max(0.55, baseQuality - 0.14), 0.5];

  for (const scaleStep of [1, 0.78, 0.56]) {
    const w = Math.max(1, Math.round(targetW * scaleStep));
    const h = Math.max(1, Math.round(targetH * scaleStep));
    canvas.width = w;
    canvas.height = h;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    for (const q of qualities) {
      const webp = await canvasToBlob(canvas, "image/webp", q);
      if (webp && webp.type === "image/webp" && webp.size <= maxOutputBytes) {
        finalBlob = webp;
        finalMime = "image/webp";
        finalExt = "webp";
        targetW = w;
        targetH = h;
        break;
      }
    }
    if (finalBlob) break;

    const jpeg = await canvasToBlob(canvas, "image/jpeg", baseQuality);
    if (jpeg && jpeg.size <= maxOutputBytes) {
      finalBlob = jpeg;
      finalMime = "image/jpeg";
      finalExt = "jpg";
      targetW = w;
      targetH = h;
      break;
    }

    const png = await canvasToBlob(canvas, "image/png");
    if (png && png.size <= maxOutputBytes) {
      finalBlob = png;
      finalMime = "image/png";
      finalExt = "png";
      targetW = w;
      targetH = h;
      break;
    }
  }

  if (!finalBlob) {
    throw new Error("Could not compress image under the 5 MB limit.");
  }

  // Keep original when original file is already smaller and within bounds
  if (
    finalBlob.size >= file.size &&
    file.size <= maxOutputBytes &&
    srcW <= maxDimension &&
    srcH <= maxDimension &&
    (rawMime === "image/webp" || rawMime === "image/jpeg" || rawMime === "image/png")
  ) {
    const keepMime = rawMime as "image/webp" | "image/jpeg" | "image/png";
    const keepExt = keepMime === "image/webp" ? "webp" : keepMime === "image/png" ? "png" : "jpg";
    return {
      blob: file,
      fileName: file.name,
      mime: keepMime,
      ext: keepExt,
      width: srcW,
      height: srcH,
      originalBytes: file.size,
      compressedBytes: file.size,
      savedPercent: 0,
      compressed: false,
    };
  }

  const savedPercent =
    file.size > 0
      ? Math.max(0, Math.round(((file.size - finalBlob.size) / file.size) * 100))
      : 0;

  return {
    blob: finalBlob,
    fileName: replaceFileExt(file.name, finalExt),
    mime: finalMime,
    ext: finalExt,
    width: targetW,
    height: targetH,
    originalBytes: file.size,
    compressedBytes: finalBlob.size,
    savedPercent,
    compressed: true,
  };
}
