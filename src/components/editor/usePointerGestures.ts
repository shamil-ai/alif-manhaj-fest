import { useCallback, useRef } from "react";

export function usePointerGestures({
  zoom,
  onZoomChange,
  onDoubleTapEmpty,
}: {
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onDoubleTapEmpty: () => void;
}) {
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.buttons === 0) return;
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2) {
        const pts = Array.from(pointers.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStart.current = { dist: Math.max(1, dist), zoom };
      }
    },
    [zoom]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!pointers.current.has(e.pointerId)) return;
      if (e.pointerType === "mouse" && e.buttons === 0) {
        pointers.current.delete(e.pointerId);
        pinchStart.current = null;
        return;
      }
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.current.size === 2 && pinchStart.current) {
        const pts = Array.from(pointers.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const ratio = dist / pinchStart.current.dist;
        const clamped = Math.min(3, Math.max(0.12, pinchStart.current.zoom * ratio));
        onZoomChange(Math.round(clamped * 100) / 100);
      }
    },
    [onZoomChange]
  );

  const onPointerUpOrCancel = useCallback(
    (e: React.PointerEvent<HTMLElement>, isEmptyArea = false) => {
      pointers.current.delete(e.pointerId);
      if (pointers.current.size < 2) {
        pinchStart.current = null;
      }
      if (isEmptyArea && pointers.current.size === 0 && e.pointerType === "touch") {
        const now = Date.now();
        if (now - lastTapRef.current < 320) {
          lastTapRef.current = 0;
          onDoubleTapEmpty();
        } else {
          lastTapRef.current = now;
        }
      }
    },
    [onDoubleTapEmpty]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUpOrCancel,
  };
}
