import { adminUploadAsset } from "@/lib/api/siteEditorApi";
import {
  type CompressedImageResult,
  compressImageFile,
} from "@/lib/imageCompressor";
import type { SiteAssetRow } from "@/lib/siteEditor/types";

export interface SiteImageUploadResult {
  asset: SiteAssetRow;
  stats: CompressedImageResult;
}

/**
 * Strips EXIF via shared Canvas WebP compressor, downscales <= 2400px,
 * and uploads cleanly to site-assets. Returns both the created asset and
 * original vs. compressed size metrics for live UI feedback.
 */
export async function processAndUploadSiteImageWithStats(
  file: File,
  alt = "",
  opts?: { compress?: boolean; quality?: number }
): Promise<SiteImageUploadResult> {
  const stats = await compressImageFile(file, {
    maxDimension: 2400,
    quality: opts?.quality ?? 0.82,
    enabled: opts?.compress !== false,
  });

  const asset = await adminUploadAsset({
    file: stats.blob,
    ext: stats.ext,
    mime: stats.mime,
    width: stats.width,
    height: stats.height,
    alt,
    customName: stats.fileName,
  });

  return { asset, stats };
}

export async function processAndUploadSiteImage(
  file: File,
  alt = ""
): Promise<SiteAssetRow> {
  const { asset } = await processAndUploadSiteImageWithStats(file, alt);
  return asset;
}
