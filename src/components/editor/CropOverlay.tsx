import React, { useEffect, useRef, useState } from "react";
import { Pressable, Text } from "react-native";
import { EditableNumberValue } from "@/components/editor/EditableNumberValue";
import type { SiteElement } from "@/lib/siteEditor/types";

export function CropOverlay({
  element,
  zoom,
  onCommitCrop,
  onExit,
}: {
  element: SiteElement;
  zoom: number;
  onCommitCrop: (focus: { x: number; y: number }, imgZoom: number) => void;
  onExit: () => void;
}) {
  const initialFocus = (element.props.focus as { x: number; y: number }) ?? {
    x: 50,
    y: 50,
  };
  const [focus, setFocus] = useState(initialFocus);
  const [imgZoom, setImgZoom] = useState(Number(element.props.zoom ?? 1));
  const dragStart = useRef<{
    clientX: number;
    clientY: number;
    fx: number;
    fy: number;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingCropRef = useRef<{
    focus: { x: number; y: number };
    imgZoom: number;
  } | null>(null);

  useEffect(() => {
    setFocus(
      (element.props.focus as { x: number; y: number }) ?? { x: 50, y: 50 }
    );
    setImgZoom(Number(element.props.zoom ?? 1));
  }, [element.id]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const clampFocus = (n: number) => Math.min(100, Math.max(0, Math.round(n)));
  const clampZoom = (n: number) =>
    Math.min(5, Math.max(1, Math.round(n * 100) / 100));

  const scheduleCommit = (
    nextFocus: { x: number; y: number },
    nextZoom: number
  ) => {
    pendingCropRef.current = { focus: nextFocus, imgZoom: nextZoom };
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (pendingCropRef.current) {
        onCommitCrop(
          pendingCropRef.current.focus,
          pendingCropRef.current.imgZoom
        );
        pendingCropRef.current = null;
      }
    });
  };

  return (
    <div
      style={{
        position: "absolute",
        left: element.x * zoom,
        top: element.y * zoom,
        width: element.w * zoom,
        height: element.h * zoom,
        transform: `rotate(${element.rotation}deg)`,
        transformOrigin: "center center",
        border: "2px dashed #E6007E",
        backgroundColor: "rgba(230, 0, 126, 0.08)",
        zIndex: 110,
        touchAction: "none",
        cursor: "grab",
      }}
      onPointerDown={(e) => {
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        dragStart.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          fx: focus.x,
          fy: focus.y,
        };
      }}
      onPointerMove={(e) => {
        if (!dragStart.current) return;
        const dx =
          ((e.clientX - dragStart.current.clientX) /
            Math.max(1, element.w * zoom)) *
          100;
        const dy =
          ((e.clientY - dragStart.current.clientY) /
            Math.max(1, element.h * zoom)) *
          100;
        const next = {
          x: clampFocus(dragStart.current.fx - dx),
          y: clampFocus(dragStart.current.fy - dy),
        };
        setFocus(next);
        scheduleCommit(next, imgZoom);
      }}
      onPointerUp={() => {
        dragStart.current = null;
        if (pendingCropRef.current) {
          onCommitCrop(
            pendingCropRef.current.focus,
            pendingCropRef.current.imgZoom
          );
          pendingCropRef.current = null;
        }
      }}
      onPointerCancel={() => {
        dragStart.current = null;
      }}
      onWheel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const nextZ = clampZoom(imgZoom + (e.deltaY < 0 ? 0.15 : -0.15));
        setImgZoom(nextZ);
        onCommitCrop(focus, nextZ);
      }}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          bottom: -56,
          left: 0,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          borderRadius: 14,
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          padding: "4px 10px",
          boxShadow: "0 10px 25px rgba(15, 23, 42, 0.16)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 3 }}>
          <Text className="text-[10px] font-bold text-slate-600">Crop</Text>
          <EditableNumberValue
            value={Number(imgZoom.toFixed(1))}
            min={1}
            max={5}
            step={0.1}
            unit="x"
            variant="light"
            formatValue={(v) => v.toFixed(1)}
            ariaLabel="Crop zoom multiplier"
            onChange={(nextZ) => {
              const z = clampZoom(nextZ);
              setImgZoom(z);
              onCommitCrop(focus, z);
            }}
          />
        </div>
        <input
          type="range"
          min={100}
          max={500}
          value={Math.round(imgZoom * 100)}
          onChange={(e) => {
            const z = clampZoom(Number(e.target.value) / 100);
            setImgZoom(z);
            onCommitCrop(focus, z);
          }}
          style={{ width: 96, height: 32 }}
        />
        <Pressable
          onPress={onExit}
          accessibilityLabel="Done cropping"
          className="min-h-[44px] px-3 items-center justify-center rounded-xl bg-[#E6007E]"
        >
          <Text className="text-xs font-extrabold text-white">Done</Text>
        </Pressable>
      </div>
    </div>
  );
}
