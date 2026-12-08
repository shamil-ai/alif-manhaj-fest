import React, { useEffect, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";

/**
 * Interactive Photoshop-grade Pixel Eraser & Restore Brush Modal.
 * Features destination-out erase, pixel-level restore from original buffer,
 * touch offset cursor for mobile accuracy, zoom/pan toggle, checkerboard, and Undo/Redo.
 */
export function PixelEraserModal({
  visible,
  imageUrl,
  initialMode = "erase",
  onClose,
  onSaveBlob,
}: {
  visible: boolean;
  imageUrl: string;
  initialMode?: "erase" | "restore";
  onClose: () => void;
  onSaveBlob: (blob: Blob, width: number, height: number) => Promise<void>;
}) {
  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const panStartRef = useRef<{ clientX: number; clientY: number; px: number; py: number } | null>(
    null
  );

  const [brushMode, setBrushMode] = useState<"erase" | "restore" | "pan">(initialMode);
  const [brushSize, setBrushSize] = useState(28);
  const [hardness, setHardness] = useState(80);
  const [touchOffset, setTouchOffset] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dims, setDims] = useState({ w: 512, h: 512 });

  useEffect(() => {
    setBrushMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!visible || !imageUrl || Platform.OS !== "web") return;
    let cancelled = false;
    setError(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    undoStackRef.current = [];
    redoStackRef.current = [];
    setCanUndo(false);
    setCanRedo(false);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (cancelled) return;
      const natW = img.naturalWidth || 512;
      const natH = img.naturalHeight || 512;
      // Downscale working proxy canvas to <= 1080px longest side for mobile 60fps strokes
      const MAX_PROXY = 1080;
      const scale = Math.min(1, MAX_PROXY / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));
      setDims({ w, h });

      const work = workCanvasRef.current;
      if (!work) return;
      work.width = w;
      work.height = h;
      const wCtx = work.getContext("2d");
      if (!wCtx) return;
      wCtx.clearRect(0, 0, w, h);
      wCtx.drawImage(img, 0, 0, w, h);

      const orig = document.createElement("canvas");
      orig.width = w;
      orig.height = h;
      const oCtx = orig.getContext("2d");
      oCtx?.drawImage(img, 0, 0, w, h);
      origCanvasRef.current = orig;
    };
    img.onerror = () => {
      if (!cancelled) setError("Could not load image for pixel editing.");
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
      undoStackRef.current = [];
      redoStackRef.current = [];
      if (workCanvasRef.current) {
        workCanvasRef.current.width = 0;
        workCanvasRef.current.height = 0;
      }
      if (origCanvasRef.current) {
        origCanvasRef.current.width = 0;
        origCanvasRef.current.height = 0;
        origCanvasRef.current = null;
      }
    };
  }, [visible, imageUrl]);

  if (!visible || Platform.OS !== "web") return null;

  const pushUndoSnapshot = () => {
    const work = workCanvasRef.current;
    const ctx = work?.getContext("2d");
    if (!work || !ctx) return;
    const snap = ctx.getImageData(0, 0, work.width, work.height);
    undoStackRef.current = [...undoStackRef.current.slice(-19), snap];
    redoStackRef.current = [];
    setCanUndo(true);
    setCanRedo(false);
  };

  const handleUndo = () => {
    const work = workCanvasRef.current;
    const ctx = work?.getContext("2d");
    if (!work || !ctx || undoStackRef.current.length === 0) return;
    const current = ctx.getImageData(0, 0, work.width, work.height);
    const prev = undoStackRef.current[undoStackRef.current.length - 1];
    undoStackRef.current = undoStackRef.current.slice(0, -1);
    redoStackRef.current = [...redoStackRef.current, current];
    ctx.putImageData(prev, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(true);
  };

  const handleRedo = () => {
    const work = workCanvasRef.current;
    const ctx = work?.getContext("2d");
    if (!work || !ctx || redoStackRef.current.length === 0) return;
    const current = ctx.getImageData(0, 0, work.width, work.height);
    const next = redoStackRef.current[redoStackRef.current.length - 1];
    redoStackRef.current = redoStackRef.current.slice(0, -1);
    undoStackRef.current = [...undoStackRef.current, current];
    ctx.putImageData(next, 0, 0);
    setCanUndo(true);
    setCanRedo(redoStackRef.current.length > 0);
  };

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const work = workCanvasRef.current;
    if (!work) return null;
    const rect = work.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const offsetScreenY = touchOffset ? -42 : 0;
    const sx = clientX - rect.left;
    const sy = clientY + offsetScreenY - rect.top;
    return {
      x: (sx / rect.width) * work.width,
      y: (sy / rect.height) * work.height,
      normX: sx,
      normY: sy,
    };
  };

  const paintDab = (x: number, y: number) => {
    const work = workCanvasRef.current;
    const ctx = work?.getContext("2d");
    if (!work || !ctx) return;

    const r = Math.max(1, brushSize / 2);
    const softInner = r * Math.max(0.05, hardness / 100);

    if (brushMode === "erase") {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      const grad = ctx.createRadialGradient(x, y, softInner * 0.6, x, y, r);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(1, hardness >= 95 ? "rgba(0,0,0,1)" : "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (brushMode === "restore" && origCanvasRef.current) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        origCanvasRef.current,
        Math.max(0, x - r),
        Math.max(0, y - r),
        r * 2,
        r * 2,
        Math.max(0, x - r),
        Math.max(0, y - r),
        r * 2,
        r * 2
      );
      ctx.restore();
    }
  };

  const strokeLine = (x0: number, y0: number, x1: number, y1: number) => {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const step = Math.max(1, brushSize * 0.22);
    const steps = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      paintDab(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (brushMode === "pan") {
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        px: pan.x,
        py: pan.y,
      };
      return;
    }
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (!pt) return;
    pushUndoSnapshot();
    drawingRef.current = true;
    lastPtRef.current = { x: pt.x, y: pt.y };
    setCursorPos({ x: pt.normX, y: pt.normY });
    paintDab(pt.x, pt.y);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    if (brushMode === "pan") {
      if (!panStartRef.current) return;
      setPan({
        x: panStartRef.current.px + (e.clientX - panStartRef.current.clientX),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.clientY),
      });
      return;
    }
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (!pt) return;
    setCursorPos({ x: pt.normX, y: pt.normY });
    if (!drawingRef.current || !lastPtRef.current) return;
    strokeLine(lastPtRef.current.x, lastPtRef.current.y, pt.x, pt.y);
    lastPtRef.current = { x: pt.x, y: pt.y };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    drawingRef.current = false;
    lastPtRef.current = null;
    panStartRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleSave = async () => {
    const work = workCanvasRef.current;
    if (!work || saving) return;
    setSaving(true);
    setError(null);
    try {
      const blob = await new Promise<Blob | null>((res) =>
        work.toBlob(res, "image/webp", 0.92)
      );
      if (!blob) throw new Error("Failed to export erased image");
      await onSaveBlob(blob, dims.w || work.width, dims.h || work.height);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 245,
        backgroundColor: "rgba(9, 11, 16, 0.94)",
        display: "flex",
        flexDirection: "column",
        padding: 12,
      }}
    >
      {/* Top Bar */}
      <View className="flex-row flex-wrap items-center justify-between gap-2 border-b border-[#262B36] pb-3">
        <View>
          <Text className="text-sm font-black text-[#F8FAFC]">
            Pixel Eraser & Restore Studio
          </Text>
          <Text className="text-[11px] text-[#94A3B8]">
            {touchOffset ? "Touch Offset Cursor active (42px above finger)" : "Direct finger brush"}
          </Text>
        </View>
        <View className="flex-row gap-1.5">
          <Pressable
            disabled={!canUndo}
            onPress={handleUndo}
            className="min-h-[36px] px-2.5 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className={`text-xs font-bold ${canUndo ? "text-[#F59E0B]" : "text-[#475569]"}`}>
              Undo
            </Text>
          </Pressable>
          <Pressable
            disabled={!canRedo}
            onPress={handleRedo}
            className="min-h-[36px] px-2.5 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className={`text-xs font-bold ${canRedo ? "text-[#F97316]" : "text-[#475569]"}`}>
              Redo
            </Text>
          </Pressable>
          <Pressable
            onPress={onClose}
            className="min-h-[36px] px-3 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className="text-xs font-bold text-[#94A3B8]">Cancel</Text>
          </Pressable>
          <Pressable
            disabled={saving}
            onPress={() => void handleSave()}
            className="min-h-[36px] px-4 rounded-xl bg-[#F472B6] items-center justify-center"
          >
            <Text className="text-xs font-black text-[#0F172A]">
              {saving ? "Saving..." : "Apply & Save"}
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
          position: "relative",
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
          touchAction: "none",
        }}
      >
        <div
          style={{
            position: "relative",
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "center center",
          }}
        >
          <canvas
            ref={workCanvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              maxWidth: "82vw",
              maxHeight: "55vh",
              display: "block",
              cursor: brushMode === "pan" ? "grab" : "none",
              touchAction: "none",
            }}
          />
          {cursorPos && brushMode !== "pan" && (
            <div
              style={{
                position: "absolute",
                left: cursorPos.x,
                top: cursorPos.y,
                width: Math.max(10, brushSize / 2),
                height: Math.max(10, brushSize / 2),
                transform: "translate(-50%, -50%)",
                borderRadius: 9999,
                border: `2px solid ${brushMode === "erase" ? "#F472B6" : "#34D399"}`,
                boxShadow: "0 0 0 1px rgba(0,0,0,0.6)",
                pointerEvents: "none",
              }}
            />
          )}
        </div>
      </div>

      {/* Controls Bar */}
      <View className="rounded-2xl border border-[#262B36] bg-[#11151C] p-3 gap-3">
        <View className="flex-row flex-wrap items-center gap-2">
          <Pressable
            onPress={() => setBrushMode("erase")}
            className={`min-h-[38px] px-3 rounded-xl border items-center justify-center ${
              brushMode === "erase"
                ? "border-[#F472B6] bg-[#F472B6]/20"
                : "border-[#262B36] bg-[#181B22]"
            }`}
          >
            <Text
              className={`text-xs font-extrabold ${
                brushMode === "erase" ? "text-[#F472B6]" : "text-[#94A3B8]"
              }`}
            >
              Erase Brush
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setBrushMode("restore")}
            className={`min-h-[38px] px-3 rounded-xl border items-center justify-center ${
              brushMode === "restore"
                ? "border-[#34D399] bg-[#34D399]/20"
                : "border-[#262B36] bg-[#181B22]"
            }`}
          >
            <Text
              className={`text-xs font-extrabold ${
                brushMode === "restore" ? "text-[#34D399]" : "text-[#94A3B8]"
              }`}
            >
              Restore Brush
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setBrushMode("pan")}
            className={`min-h-[38px] px-3 rounded-xl border items-center justify-center ${
              brushMode === "pan"
                ? "border-[#38BDF8] bg-[#38BDF8]/20"
                : "border-[#262B36] bg-[#181B22]"
            }`}
          >
            <Text
              className={`text-xs font-extrabold ${
                brushMode === "pan" ? "text-[#38BDF8]" : "text-[#94A3B8]"
              }`}
            >
              Zoom / Pan ({zoom}x)
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              const next = zoom >= 3 ? 1 : zoom + 1;
              setZoom(next);
              if (next === 1) setPan({ x: 0, y: 0 });
            }}
            className="min-h-[38px] px-2.5 rounded-xl border border-[#262B36] bg-[#181B22] items-center justify-center"
          >
            <Text className="text-xs font-bold text-[#E5E7EB]">{zoom}x Zoom</Text>
          </Pressable>
          <Pressable
            onPress={() => setTouchOffset((v) => !v)}
            className={`min-h-[38px] px-2.5 rounded-xl border items-center justify-center ${
              touchOffset
                ? "border-[#FBBF24] bg-[#FBBF24]/15"
                : "border-[#262B36] bg-[#181B22]"
            }`}
          >
            <Text
              className={`text-[11px] font-extrabold ${
                touchOffset ? "text-[#FBBF24]" : "text-[#94A3B8]"
              }`}
            >
              Offset Cursor: {touchOffset ? "ON" : "OFF"}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 gap-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-[#94A3B8]">Brush Size</Text>
              <EditableNumberValue
                value={brushSize}
                min={4}
                max={120}
                step={1}
                unit="px"
                ariaLabel="Eraser brush size"
                onChange={setBrushSize}
              />
            </View>
            <input
              type="range"
              min={4}
              max={120}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </View>
          <View className="flex-1 gap-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-[11px] font-bold text-[#94A3B8]">Hardness</Text>
              <EditableNumberValue
                value={hardness}
                min={10}
                max={100}
                step={1}
                unit="%"
                ariaLabel="Eraser brush hardness"
                onChange={setHardness}
              />
            </View>
            <input
              type="range"
              min={10}
              max={100}
              value={hardness}
              onChange={(e) => setHardness(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#FFFFFF" }}
            />
          </View>
        </View>
      </View>
    </div>
  );
}
