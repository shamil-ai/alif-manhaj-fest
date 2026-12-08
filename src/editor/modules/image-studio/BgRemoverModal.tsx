import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";

function rgbDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Interactive Background Remover Studio (Auto Smart Edge Flood + Magic Tap-to-Sample).
 */
export function BgRemoverModal({
  visible,
  imageUrl,
  initialColor = "#FFFFFF",
  onClose,
  onSaveBlob,
}: {
  visible: boolean;
  imageUrl: string;
  initialColor?: string;
  onClose: () => void;
  onSaveBlob: (blob: Blob, width: number, height: number, format: "png" | "webp") => Promise<void>;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const origImageDataRef = useRef<ImageData | null>(null);
  const prevImageDataRef = useRef<ImageData | null>(null);

  const [tolerance, setTolerance] = useState(28);
  const [feather, setFeather] = useState(6);
  const [pickedRgb, setPickedRgb] = useState<[number, number, number]>(() => {
    const clean = initialColor.replace("#", "");
    if (clean.length === 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 255,
        parseInt(clean.slice(2, 4), 16) || 255,
        parseInt(clean.slice(4, 6), 16) || 255,
      ];
    }
    return [255, 255, 255];
  });
  const [mode, setMode] = useState<"auto" | "magic">("auto");
  const [format, setFormat] = useState<"png" | "webp">("png");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasEdited, setHasEdited] = useState(false);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  useEffect(() => {
    if (!visible || !imageUrl || Platform.OS !== "web") return;
    let cancelled = false;
    setError(null);
    setHasEdited(false);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const natW = img.naturalWidth || 512;
      const natH = img.naturalHeight || 512;
      // Downscale working proxy canvas to <= 1080px longest side for mobile 60fps
      const MAX_PROXY = 1080;
      const scale = Math.min(1, MAX_PROXY / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));
      setDims({ w, h });
      const cvs = canvasRef.current;
      if (!cvs) return;
      cvs.width = w;
      cvs.height = h;
      const c2d = cvs.getContext("2d");
      if (!c2d) return;
      c2d.clearRect(0, 0, w, h);
      c2d.drawImage(img, 0, 0, w, h);
      const data = c2d.getImageData(0, 0, w, h);
      origImageDataRef.current = new ImageData(
        new Uint8ClampedArray(data.data),
        w,
        h
      );
      prevImageDataRef.current = null;
    };
    img.onerror = () => {
      if (!cancelled) setError("Could not load image (CORS or missing asset).");
    };
    img.src = imageUrl;
    return () => {
      cancelled = true;
      origImageDataRef.current = null;
      prevImageDataRef.current = null;
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
    };
  }, [visible, imageUrl]);

  if (!visible || Platform.OS !== "web") return null;

  const pushSnapshot = () => {
    const cvs = canvasRef.current;
    const c2d = cvs?.getContext("2d");
    if (!cvs || !c2d) return;
    prevImageDataRef.current = c2d.getImageData(0, 0, cvs.width, cvs.height);
  };

  const applyAutoSmartRemove = (tolVal = tolerance, fthVal = feather) => {
    const orig = origImageDataRef.current;
    const cvs = canvasRef.current;
    const c2d = cvs?.getContext("2d");
    if (!orig || !cvs || !c2d) return;
    pushSnapshot();

    const w = orig.width;
    const h = orig.height;
    const out = new Uint8ClampedArray(orig.data);

    // Sample corner & border clusters for background palette
    const seeds: [number, number][] = [
      [0, 0],
      [w - 1, 0],
      [0, h - 1],
      [w - 1, h - 1],
      [Math.floor(w / 2), 0],
      [Math.floor(w / 2), h - 1],
      [0, Math.floor(h / 2)],
      [w - 1, Math.floor(h / 2)],
    ];

    const visited = new Uint8Array(w * h);
    const maxDist = (tolVal / 100) * 441.67;
    const featherRange = Math.max(4, (fthVal / 20) * 70);
    const hardLimit = maxDist + featherRange;

    const queue = new Int32Array(w * h);
    let qHead = 0;
    let qTail = 0;

    for (const [sx, sy] of seeds) {
      const idx = sy * w + sx;
      if (!visited[idx]) {
        visited[idx] = 1;
        queue[qTail++] = idx;
      }
    }

    while (qHead < qTail) {
      const pIdx = queue[qHead++];
      const px = pIdx % w;
      const py = (pIdx - px) / w;
      const off = pIdx * 4;
      const r = out[off];
      const g = out[off + 1];
      const b = out[off + 2];

      // Nearest border reference pixel
      let minSeedDist = Infinity;
      for (const [sx, sy] of seeds) {
        const sOff = (sy * w + sx) * 4;
        const d = rgbDist(
          r,
          g,
          b,
          orig.data[sOff],
          orig.data[sOff + 1],
          orig.data[sOff + 2]
        );
        if (d < minSeedDist) minSeedDist = d;
      }

      if (minSeedDist <= maxDist) {
        out[off + 3] = 0;
      } else if (minSeedDist < hardLimit) {
        const factor = (minSeedDist - maxDist) / featherRange;
        out[off + 3] = Math.round(out[off + 3] * factor);
      } else {
        continue;
      }

      const neighbors = [
        px > 0 ? pIdx - 1 : -1,
        px + 1 < w ? pIdx + 1 : -1,
        py > 0 ? pIdx - w : -1,
        py + 1 < h ? pIdx + w : -1,
      ];
      for (const n of neighbors) {
        if (n >= 0 && !visited[n]) {
          visited[n] = 1;
          queue[qTail++] = n;
        }
      }
    }

    c2d.putImageData(new ImageData(out, w, h), 0, 0);
    setHasEdited(true);
  };

  const applyMagicColorRemove = (
    rgb: [number, number, number] = pickedRgb,
    tolVal = tolerance,
    fthVal = feather
  ) => {
    const orig = origImageDataRef.current;
    const cvs = canvasRef.current;
    const c2d = cvs?.getContext("2d");
    if (!orig || !cvs || !c2d) return;
    pushSnapshot();

    const w = orig.width;
    const h = orig.height;
    const out = new Uint8ClampedArray(orig.data);
    const maxDist = (tolVal / 100) * 441.67;
    const featherRange = Math.max(2, (fthVal / 20) * 60);

    for (let i = 0; i < out.length; i += 4) {
      const dist = rgbDist(out[i], out[i + 1], out[i + 2], rgb[0], rgb[1], rgb[2]);
      if (dist <= maxDist) {
        out[i + 3] = 0;
      } else if (dist < maxDist + featherRange) {
        const factor = (dist - maxDist) / featherRange;
        out[i + 3] = Math.round(out[i + 3] * factor);
      }
    }
    c2d.putImageData(new ImageData(out, w, h), 0, 0);
    setHasEdited(true);
  };

  const handleCanvasTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const cvs = canvasRef.current;
    const orig = origImageDataRef.current;
    if (!cvs || !orig) return;
    const rect = cvs.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = Math.min(
      orig.width - 1,
      Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * orig.width))
    );
    const py = Math.min(
      orig.height - 1,
      Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * orig.height))
    );
    const off = (py * orig.width + px) * 4;
    const nextRgb: [number, number, number] = [
      orig.data[off],
      orig.data[off + 1],
      orig.data[off + 2],
    ];
    setPickedRgb(nextRgb);
    setMode("magic");
    applyMagicColorRemove(nextRgb, tolerance, feather);
  };

  const handleReset = () => {
    const orig = origImageDataRef.current;
    const cvs = canvasRef.current;
    const c2d = cvs?.getContext("2d");
    if (!orig || !cvs || !c2d) return;
    c2d.putImageData(
      new ImageData(new Uint8ClampedArray(orig.data), orig.width, orig.height),
      0,
      0
    );
    setHasEdited(false);
  };

  const handleSave = async () => {
    const cvs = canvasRef.current;
    if (!cvs || saving) return;
    setSaving(true);
    setError(null);
    try {
      const mime = format === "webp" ? "image/webp" : "image/png";
      const blob = await new Promise<Blob | null>((resolve) =>
        cvs.toBlob(resolve, mime, 0.92)
      );
      if (!blob) throw new Error("Failed to export image");
      await onSaveBlob(blob, dims.w || cvs.width, dims.h || cvs.height, format);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const pickedHex = `#${pickedRgb.map((n) => n.toString(16).padStart(2, "0")).join("")}`;

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 240,
        backgroundColor: "rgba(9, 11, 16, 0.92)",
        display: "flex",
        flexDirection: "column",
        padding: 12,
      }}
    >
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-[#262B36] pb-3">
        <View>
          <Text className="text-sm font-black text-[#F8FAFC]">
            BG Remover Studio
          </Text>
          <Text className="text-[11px] text-[#94A3B8]">
            {mode === "auto"
              ? "Auto edge-flood detection or tap any pixel to color-key"
              : `Sampled ${pickedHex.toUpperCase()} • Tap canvas to resample`}
          </Text>
        </View>
        <View className="flex-row gap-2">
          <Pressable
            onPress={handleReset}
            className="min-h-[38px] px-3 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className="text-xs font-bold text-[#E5E7EB]">Reset</Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            className="min-h-[38px] px-3 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className="text-xs font-bold text-[#94A3B8]">Cancel</Text>
          </Pressable>
          <Pressable
            disabled={saving || !hasEdited}
            onPress={() => void handleSave()}
            className={`min-h-[38px] px-4 rounded-xl items-center justify-center ${
              hasEdited ? "bg-[#E879F9]" : "bg-[#262B36]"
            }`}
          >
            <Text
              className={`text-xs font-black ${
                hasEdited ? "text-[#0F172A]" : "text-[#64748B]"
              }`}
            >
              {saving ? "Saving..." : `Save ${format.toUpperCase()}`}
            </Text>
          </Pressable>
        </View>
      </View>

      {error && (
        <View className="mt-2 rounded-xl bg-rose-500/20 border border-rose-500/40 px-3 py-2">
          <Text className="text-xs font-bold text-rose-200">{error}</Text>
        </View>
      )}

      {/* Checkerboard Canvas Viewport */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          margin: "12px 0",
          borderRadius: 16,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#1e293b",
          backgroundImage:
            "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%)",
          backgroundSize: "18px 18px",
          padding: 12,
        }}
      >
        <canvas
          ref={canvasRef}
          onClick={handleCanvasTap}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            cursor: "crosshair",
          }}
        />
      </div>

      {/* Controls Dock */}
      <View className="rounded-2xl border border-[#262B36] bg-[#11151C] p-3 gap-3">
        <View className="flex-row flex-wrap items-center gap-2">
          <Pressable
            onPress={() => {
              setMode("auto");
              applyAutoSmartRemove();
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[#A855F7] items-center justify-center"
          >
            <Text className="text-xs font-black text-white">
              Auto Smart Remove
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setMode("magic");
              applyMagicColorRemove();
            }}
            className="min-h-[40px] px-3 flex-row items-center gap-2 rounded-xl border border-[#3B82F6] bg-[#3B82F6]/20"
          >
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                backgroundColor: pickedHex,
                borderWidth: 1,
                borderColor: "#FFFFFF",
              }}
            />
            <Text className="text-xs font-extrabold text-[#93C5FD]">
              Magic Key Color
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFormat((f) => (f === "png" ? "webp" : "png"))}
            className="min-h-[40px] px-3 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className="text-xs font-bold text-[#E5E7EB]">
              Out: {format.toUpperCase()}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 gap-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-[#94A3B8]">Tolerance</Text>
              <EditableNumberValue
                value={tolerance}
                min={5}
                max={85}
                step={1}
                ariaLabel="Background removal tolerance"
                onChange={(v) => {
                  setTolerance(v);
                  if (mode === "auto") applyAutoSmartRemove(v, feather);
                  else applyMagicColorRemove(pickedRgb, v, feather);
                }}
              />
            </View>
            <input
              type="range"
              min={5}
              max={85}
              value={tolerance}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTolerance(v);
                if (mode === "auto") applyAutoSmartRemove(v, feather);
                else applyMagicColorRemove(pickedRgb, v, feather);
              }}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </View>
          <View className="flex-1 gap-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-[#94A3B8]">Edge Feather</Text>
              <EditableNumberValue
                value={feather}
                min={0}
                max={20}
                step={1}
                unit="px"
                ariaLabel="Background removal edge feather"
                onChange={(v) => {
                  setFeather(v);
                  if (mode === "auto") applyAutoSmartRemove(tolerance, v);
                  else applyMagicColorRemove(pickedRgb, tolerance, v);
                }}
              />
            </View>
            <input
              type="range"
              min={0}
              max={20}
              value={feather}
              onChange={(e) => {
                const v = Number(e.target.value);
                setFeather(v);
                if (mode === "auto") applyAutoSmartRemove(tolerance, v);
                else applyMagicColorRemove(pickedRgb, tolerance, v);
              }}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </View>
        </View>
      </View>
    </div>
  );
}
