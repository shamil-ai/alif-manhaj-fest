import React, { useEffect, useRef } from "react";
import { measureTextAutoHeight } from "@/components/editor/InlineTextEditor";
import type { Artboard, SiteElement } from "@/lib/siteEditor/types";

const SNAP_ANGLES = [0, 45, 90, 135, 180, -45, -90, -135, -180];

function snapAngle(deg: number, enabled: boolean): number {
  let norm = ((((deg + 180) % 360) + 360) % 360) - 180;
  if (enabled) {
    for (const t of SNAP_ANGLES) {
      if (Math.abs(norm - t) <= 4.5) {
        norm = t;
        break;
      }
    }
  }
  return Math.round(norm * 10) / 10;
}

type HandleDir = "nw" | "ne" | "sw" | "se" | "n" | "s" | "w" | "e";

const HANDLE_VECTORS: Record<HandleDir, [number, number]> = {
  nw: [-1, -1],
  ne: [1, -1],
  sw: [-1, 1],
  se: [1, 1],
  n: [0, -1],
  s: [0, 1],
  w: [-1, 0],
  e: [1, 0],
};

interface ActiveGesture {
  mode: "drag" | "resize" | "rotate";
  pointerId: number;
  dir?: HandleDir;
  startClientX: number;
  startClientY: number;
  x0: number;
  y0: number;
  w0: number;
  h0: number;
  rot0: number;
  fontSize0: number;
  focusX0: number;
  focusY0: number;
  centerClientX: number;
  centerClientY: number;
  startPointerAngle: number;
  moved: boolean;
  curX: number;
  curY: number;
  curW: number;
  curH: number;
  curRot: number;
  curFontSize: number;
  curFocusX: number;
  curFocusY: number;
  isCorner: boolean;
  isImageEdgeCrop: boolean;
  snapXTargets: number[];
  snapYTargets: number[];
  targetNode: HTMLElement | null;
  groupSiblings: Array<{ node: HTMLElement; rot: number }>;
}

export function CanvaSelectionBox({
  element,
  artboard,
  zoom,
  snapEnabled,
  keepRatio,
  shiftHeld,
  sectionEl,
  groupBox = null,
  onGestureStart,
  onGestureEnd,
  onTapInside,
  onLongPress,
  onCommitMove,
  onCommitResize,
  onCommitRotate,
}: {
  element: SiteElement;
  artboard: Artboard;
  zoom: number;
  snapEnabled: boolean;
  keepRatio: boolean;
  shiftHeld: boolean;
  sectionEl: HTMLElement | null;
  groupBox?: { x: number; y: number; w: number; h: number; name?: string } | null;
  onGestureStart: () => void;
  onGestureEnd: () => void;
  onTapInside: (clientX: number, clientY: number) => void;
  onLongPress: () => void;
  onCommitMove: (x: number, y: number, dx: number, dy: number) => void;
  onCommitResize: (next: {
    x: number;
    y: number;
    w: number;
    h: number;
    fontSize?: number;
    isImageEdgeCrop?: boolean;
    focusX?: number;
    focusY?: number;
  }) => void;
  onCommitRotate: (rotation: number) => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const snapVRef = useRef<HTMLDivElement | null>(null);
  const snapHRef = useRef<HTMLDivElement | null>(null);
  const gestureRef = useRef<ActiveGesture | null>(null);
  const rafRef = useRef<number | null>(null);
  const longPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLongPress = () => {
    if (longPressRef.current) {
      clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearLongPress();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const hideGuidesAndHud = () => {
    if (hudRef.current) hudRef.current.style.display = "none";
    if (snapVRef.current) snapVRef.current.style.display = "none";
    if (snapHRef.current) snapHRef.current.style.display = "none";
  };

  const showHud = (text: string, x: number, y: number, w: number) => {
    const hud = hudRef.current;
    if (!hud) return;
    hud.textContent = text;
    hud.style.display = "block";
    hud.style.left = `${(x + w / 2) * zoom}px`;
    hud.style.top = `${Math.max(6, y * zoom - 34)}px`;
  };

  const positionBottomHandles = (x: number, y: number, w: number, h: number, hide: boolean) => {
    const b = bottomRef.current;
    if (!b) return;
    const maxTop = Math.max(8, artboard.height * zoom - 44);
    b.style.left = `${(x + w / 2) * zoom}px`;
    b.style.top = `${Math.min(maxTop, (y + h) * zoom + 16)}px`;
    b.style.opacity = hide ? "0" : "1";
    b.style.pointerEvents = hide ? "none" : "auto";
  };

  const buildSnapTargets = () => {
    const xs = [
      0,
      16,
      artboard.width / 2,
      Math.max(16, artboard.width - 16),
      artboard.width,
      ...(artboard.guides?.v ?? []),
    ];
    const ys = [
      0,
      16,
      artboard.height / 2,
      Math.max(16, artboard.height - 16),
      artboard.height,
      ...(artboard.guides?.h ?? []),
    ];
    for (const sib of artboard.elements) {
      if (sib.id === element.id || sib.hidden) continue;
      if (groupBox && element.groupId && sib.groupId === element.groupId) continue;
      xs.push(sib.x, sib.x + sib.w / 2, sib.x + sib.w);
      ys.push(sib.y, sib.y + sib.h / 2, sib.y + sib.h);
    }
    return { xs, ys };
  };

  const getTargetDom = (): HTMLElement | null => {
    if (typeof document === "undefined") return null;
    return (
      (sectionEl?.querySelector(`[data-element-id="${element.id}"]`) as HTMLElement | null) ??
      (document.querySelector(`[data-element-id="${element.id}"]`) as HTMLElement | null)
    );
  };

  const getGroupSiblingNodes = () => {
    const out: Array<{ node: HTMLElement; rot: number }> = [];
    if (!element.groupId || !sectionEl) return out;
    for (const sib of artboard.elements) {
      if (sib.groupId === element.groupId && sib.id !== element.id && !sib.locked) {
        const node = sectionEl.querySelector<HTMLElement>(`[data-element-id="${sib.id}"]`);
        if (node) out.push({ node, rot: sib.rotation ?? 0 });
      }
    }
    return out;
  };

  const beginGesture = (
    mode: "drag" | "resize" | "rotate",
    e: React.PointerEvent<HTMLElement>,
    dir?: HandleDir,
    fromBottomMove = false
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture errors
    }

    const targetNode = getTargetDom();
    const boxRect = boxRef.current?.getBoundingClientRect();
    const cx = boxRect ? boxRect.left + boxRect.width / 2 : e.clientX;
    const cy = boxRect ? boxRect.top + boxRect.height / 2 : e.clientY;
    const startPointerAngle =
      (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    const { xs, ys } = buildSnapTargets();
    const focusObj = (element.props.focus as { x?: number; y?: number } | undefined) ?? {};
    const vec = dir ? HANDLE_VECTORS[dir] : [0, 0];
    const isCorner = Boolean(dir && vec[0] !== 0 && vec[1] !== 0);
    const isImageEdgeCrop = Boolean(dir && !isCorner && element.kind === "image");

    const boxX0 = groupBox ? groupBox.x : element.x;
    const boxY0 = groupBox ? groupBox.y : element.y;
    const boxW0 = groupBox ? groupBox.w : element.w;
    const boxH0 = groupBox ? groupBox.h : element.h;
    const boxRot0 = groupBox ? 0 : element.rotation ?? 0;

    gestureRef.current = {
      mode,
      pointerId: e.pointerId,
      dir,
      startClientX: e.clientX,
      startClientY: e.clientY,
      x0: boxX0,
      y0: boxY0,
      w0: boxW0,
      h0: boxH0,
      rot0: boxRot0,
      fontSize0: Number(element.props.fontSize ?? 18),
      focusX0: Number(focusObj.x ?? 50),
      focusY0: Number(focusObj.y ?? 50),
      centerClientX: cx,
      centerClientY: cy,
      startPointerAngle,
      moved: mode !== "drag" || fromBottomMove,
      curX: boxX0,
      curY: boxY0,
      curW: boxW0,
      curH: boxH0,
      curRot: boxRot0,
      curFontSize: Number(element.props.fontSize ?? 18),
      curFocusX: Number(focusObj.x ?? 50),
      curFocusY: Number(focusObj.y ?? 50),
      isCorner,
      isImageEdgeCrop,
      snapXTargets: xs,
      snapYTargets: ys,
      targetNode,
      groupSiblings: mode === "drag" ? getGroupSiblingNodes() : [],
    };

    // Immediately lock stage touch scrolling/zooming on pointerdown
    onGestureStart();

    if (mode === "drag" && !fromBottomMove) {
      clearLongPress();
      longPressRef.current = setTimeout(() => {
        longPressRef.current = null;
        const g = gestureRef.current;
        if (g && !g.moved) {
          gestureRef.current = null;
          onGestureEnd();
          onLongPress();
        }
      }, 480);
    } else {
      if (targetNode) targetNode.style.willChange = "transform";
      if (mode === "rotate") {
        showHud(`${Math.round(boxRot0)}°`, boxX0, boxY0, boxW0);
      } else if (mode === "resize") {
        showHud(`w: ${Math.round(boxW0)}  h: ${Math.round(boxH0)}`, boxX0, boxY0, boxW0);
        positionBottomHandles(boxX0, boxY0, boxW0, boxH0, true);
      } else {
        showHud(`x: ${Math.round(boxX0)}  y: ${Math.round(boxY0)}`, boxX0, boxY0, boxW0);
      }
    }
  };

  const moveGesture = (e: React.PointerEvent<HTMLElement>, fromBottomMove = false) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    e.stopPropagation();
    e.preventDefault();

    const dist = Math.hypot(e.clientX - g.startClientX, e.clientY - g.startClientY);
    if (!g.moved) {
      if (dist < 4) return;
      clearLongPress();
      g.moved = true;
      if (g.targetNode) g.targetNode.style.willChange = "transform";
    }

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const cur = gestureRef.current;
      if (!cur) return;

      if (cur.mode === "drag") {
        let nextX = cur.x0 + (clientX - cur.startClientX) / zoom;
        let nextY = cur.y0 + (clientY - cur.startClientY) / zoom;

        let snappedV: number | null = null;
        let snappedH: number | null = null;

        if (snapEnabled) {
          const thresh = Math.max(4.5, 6 / zoom);
          const xEdges = [
            { pos: nextX, off: 0 },
            { pos: nextX + cur.w0 / 2, off: cur.w0 / 2 },
            { pos: nextX + cur.w0, off: cur.w0 },
          ];
          let bestDx = thresh + 1;
          for (const edge of xEdges) {
            for (const target of cur.snapXTargets) {
              const d = Math.abs(edge.pos - target);
              if (d <= thresh && d < bestDx) {
                bestDx = d;
                nextX = target - edge.off;
                snappedV = target;
              }
            }
          }

          const yEdges = [
            { pos: nextY, off: 0 },
            { pos: nextY + cur.h0 / 2, off: cur.h0 / 2 },
            { pos: nextY + cur.h0, off: cur.h0 },
          ];
          let bestDy = thresh + 1;
          for (const edge of yEdges) {
            for (const target of cur.snapYTargets) {
              const d = Math.abs(edge.pos - target);
              if (d <= thresh && d < bestDy) {
                bestDy = d;
                nextY = target - edge.off;
                snappedH = target;
              }
            }
          }
        }

        cur.curX = nextX;
        cur.curY = Math.max(0, nextY);
        const dx = cur.curX - cur.x0;
        const dy = cur.curY - cur.y0;

        if (cur.targetNode) {
          const elRot = element.rotation ?? 0;
          const flipStr =
            element.proStyle?.flipX || element.proStyle?.flipY
              ? ` scale(${element.proStyle.flipX ? -1 : 1}, ${element.proStyle.flipY ? -1 : 1})`
              : "";
          cur.targetNode.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${elRot}deg)${flipStr}`;
        }
        for (const sib of cur.groupSiblings) {
          sib.node.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${sib.rot}deg)`;
        }
        if (boxRef.current) {
          boxRef.current.style.left = `${cur.curX * zoom}px`;
          boxRef.current.style.top = `${cur.curY * zoom}px`;
        }
        positionBottomHandles(cur.curX, cur.curY, cur.w0, cur.h0, !fromBottomMove);
        showHud(`x: ${Math.round(cur.curX)}  y: ${Math.round(cur.curY)}`, cur.curX, cur.curY, cur.w0);

        if (snapVRef.current) {
          if (snappedV !== null) {
            snapVRef.current.style.display = "block";
            snapVRef.current.style.left = `${snappedV * zoom}px`;
          } else {
            snapVRef.current.style.display = "none";
          }
        }
        if (snapHRef.current) {
          if (snappedH !== null) {
            snapHRef.current.style.display = "block";
            snapHRef.current.style.top = `${snappedH * zoom}px`;
          } else {
            snapHRef.current.style.display = "none";
          }
        }
        return;
      }

      if (cur.mode === "rotate") {
        const angle =
          (Math.atan2(clientY - cur.centerClientY, clientX - cur.centerClientX) *
            180) /
          Math.PI;
        const nextRot = snapAngle(
          cur.rot0 + (angle - cur.startPointerAngle),
          snapEnabled
        );
        cur.curRot = nextRot;
        if (cur.targetNode) {
          cur.targetNode.style.transform = `rotate(${nextRot}deg)`;
        }
        if (boxRef.current) {
          boxRef.current.style.transform = `rotate(${nextRot}deg)`;
        }
        showHud(`${Math.round(nextRot)}°`, cur.x0, cur.y0, cur.w0);
        return;
      }

      if (cur.mode === "resize" && cur.dir) {
        const [dirX, dirY] = HANDLE_VECTORS[cur.dir];
        const rad = (cur.rot0 * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        const dx = (clientX - cur.startClientX) / zoom;
        const dy = (clientY - cur.startClientY) / zoom;
        const localDx = dx * cos + dy * sin;
        const localDy = -dx * sin + dy * cos;

        let nextW = cur.w0;
        let nextH = cur.h0;
        let dLocalX = 0;
        let dLocalY = 0;
        let nextFontSize = cur.fontSize0;

        if (cur.isCorner) {
          const lockRatio =
            element.kind === "text" ||
            element.kind === "image" ||
            element.kind === "sticker" ||
            keepRatio ||
            shiftHeld;

          if (lockRatio) {
            const rawW = cur.w0 + dirX * localDx;
            const rawH = cur.h0 + dirY * localDy;
            const useW = Math.abs(localDx) >= Math.abs(localDy);
            const rawScale = useW
              ? rawW / Math.max(1, cur.w0)
              : rawH / Math.max(1, cur.h0);
            const minScale = Math.max(
              24 / Math.max(1, cur.w0),
              16 / Math.max(1, cur.h0)
            );
            const scale = Math.max(minScale, Math.min(8, rawScale));
            nextW = cur.w0 * scale;
            nextH = cur.h0 * scale;
            if (element.kind === "text") {
              nextFontSize = Math.min(
                400,
                Math.max(6, Math.round(cur.fontSize0 * scale))
              );
            }
          } else {
            nextW = Math.max(24, cur.w0 + dirX * localDx);
            nextH = Math.max(16, cur.h0 + dirY * localDy);
          }
          dLocalX = (dirX * (nextW - cur.w0)) / 2;
          dLocalY = (dirY * (nextH - cur.h0)) / 2;
        } else if (dirX !== 0) {
          nextW = Math.max(32, cur.w0 + dirX * localDx);
          dLocalX = (dirX * (nextW - cur.w0)) / 2;
          if (element.kind === "text") {
            nextH = measureTextAutoHeight(element.props, nextW);
            dLocalY = (nextH - cur.h0) / 2;
          }
        } else if (dirY !== 0) {
          nextH = Math.max(20, cur.h0 + dirY * localDy);
          dLocalY = (dirY * (nextH - cur.h0)) / 2;
        }

        const worldShiftX = dLocalX * cos - dLocalY * sin;
        const worldShiftY = dLocalX * sin + dLocalY * cos;
        const nextCx = cur.x0 + cur.w0 / 2 + worldShiftX;
        const nextCy = cur.y0 + cur.h0 / 2 + worldShiftY;
        const nextX = nextCx - nextW / 2;
        const nextY = nextCy - nextH / 2;

        cur.curX = nextX;
        cur.curY = nextY;
        cur.curW = nextW;
        cur.curH = nextH;
        cur.curFontSize = nextFontSize;

        if (cur.targetNode) {
          cur.targetNode.style.left = `${nextX}px`;
          cur.targetNode.style.top = `${nextY}px`;
          cur.targetNode.style.width = `${nextW}px`;
          cur.targetNode.style.height = `${nextH}px`;

          if (element.kind === "text" && cur.isCorner) {
            const scale = nextW / Math.max(1, cur.w0);
            const inner = cur.targetNode.firstElementChild as HTMLElement | null;
            if (inner) {
              inner.style.transformOrigin = "top left";
              inner.style.transform = `scale(${scale})`;
              inner.style.width = `${cur.w0}px`;
              inner.style.height = `${cur.h0}px`;
            }
          }

          if (cur.isImageEdgeCrop) {
            const img = cur.targetNode.querySelector("img");
            const nextFx =
              dirX !== 0
                ? Math.max(
                    0,
                    Math.min(100, cur.focusX0 - dirX * ((cur.w0 - nextW) / Math.max(1, cur.w0)) * 50)
                  )
                : cur.focusX0;
            const nextFy =
              dirY !== 0
                ? Math.max(
                    0,
                    Math.min(100, cur.focusY0 - dirY * ((cur.h0 - nextH) / Math.max(1, cur.h0)) * 50)
                  )
                : cur.focusY0;
            cur.curFocusX = Math.round(nextFx);
            cur.curFocusY = Math.round(nextFy);
            if (img) {
              img.style.objectFit = "cover";
              img.style.objectPosition = `${cur.curFocusX}% ${cur.curFocusY}%`;
            }
          }
        }

        if (boxRef.current) {
          boxRef.current.style.left = `${nextX * zoom}px`;
          boxRef.current.style.top = `${nextY * zoom}px`;
          boxRef.current.style.width = `${nextW * zoom}px`;
          boxRef.current.style.height = `${nextH * zoom}px`;
        }

        const hudText =
          element.kind === "text" && cur.isCorner
            ? `w: ${Math.round(nextW)}  h: ${Math.round(nextH)}  •  ${nextFontSize}px`
            : `w: ${Math.round(nextW)}  h: ${Math.round(nextH)}`;
        showHud(hudText, nextX, nextY, nextW);
      }
    });
  };

  const endGesture = (e: React.PointerEvent<HTMLElement>) => {
    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    e.stopPropagation();
    clearLongPress();
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    gestureRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    hideGuidesAndHud();

    if (!g.moved) {
      onGestureEnd();
      onTapInside(e.clientX, e.clientY);
      return;
    }

    if (g.targetNode) {
      g.targetNode.style.willChange = "auto";
      if (element.kind === "text" && g.mode === "resize" && g.isCorner) {
        const inner = g.targetNode.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.transform = "";
          inner.style.transformOrigin = "";
          inner.style.width = "";
          inner.style.height = "";
        }
      }
    }

    onGestureEnd();

    if (g.mode === "drag") {
      const finalX = Math.round(g.curX);
      const finalY = Math.round(g.curY);
      const dx = finalX - g.x0;
      const dy = finalY - g.y0;
      if (g.targetNode) {
        const elRot = element.rotation ?? 0;
        const flipStr =
          element.proStyle?.flipX || element.proStyle?.flipY
            ? ` scale(${element.proStyle.flipX ? -1 : 1}, ${element.proStyle.flipY ? -1 : 1})`
            : "";
        g.targetNode.style.transform =
          (elRot ? `rotate(${elRot}deg)` : "") + flipStr || "";
        g.targetNode.style.left = `${Math.round(element.x + dx)}px`;
        g.targetNode.style.top = `${Math.max(0, Math.round(element.y + dy))}px`;
      }
      for (const sib of g.groupSiblings) {
        sib.node.style.transform = sib.rot ? `rotate(${sib.rot}deg)` : "";
      }
      positionBottomHandles(finalX, finalY, g.w0, g.h0, false);
      if (dx !== 0 || dy !== 0) {
        onCommitMove(finalX, finalY, dx, dy);
      }
      return;
    }

    if (g.mode === "rotate") {
      const finalRot = g.curRot;
      if (g.targetNode) {
        g.targetNode.style.transform = finalRot ? `rotate(${finalRot}deg)` : "";
      }
      if (finalRot !== g.rot0) {
        onCommitRotate(finalRot);
      }
      return;
    }

    if (g.mode === "resize") {
      const finalW = Math.max(16, Math.round(g.curW));
      let finalH = Math.max(12, Math.round(g.curH));
      const finalX = Math.round(g.curX);
      const finalY = Math.round(g.curY);

      if (element.kind === "text" && g.isCorner) {
        const nextProps = { ...element.props, fontSize: g.curFontSize };
        finalH = Math.max(finalH, measureTextAutoHeight(nextProps, finalW));
      } else if (element.kind === "text" && !g.isCorner) {
        finalH = measureTextAutoHeight(element.props, finalW);
      }

      if (g.targetNode) {
        g.targetNode.style.left = `${finalX}px`;
        g.targetNode.style.top = `${finalY}px`;
        g.targetNode.style.width = `${finalW}px`;
        g.targetNode.style.height = `${finalH}px`;
      }
      positionBottomHandles(finalX, finalY, finalW, finalH, false);

      onCommitResize({
        x: finalX,
        y: finalY,
        w: finalW,
        h: finalH,
        fontSize: element.kind === "text" && g.isCorner ? g.curFontSize : undefined,
        isImageEdgeCrop: g.isImageEdgeCrop,
        focusX: g.isImageEdgeCrop ? g.curFocusX : undefined,
        focusY: g.isImageEdgeCrop ? g.curFocusY : undefined,
      });
    }
  };

  const boxX = groupBox ? groupBox.x : element.x;
  const boxY = groupBox ? groupBox.y : element.y;
  const boxW = groupBox ? groupBox.w : element.w;
  const boxH = groupBox ? groupBox.h : element.h;
  const boxRot = groupBox ? 0 : element.rotation ?? 0;

  const screenW = boxW * zoom;
  const screenH = boxH * zoom;
  const showSidePills = screenW >= 40 && screenH >= 24;
  const showTopBottomPills = (Boolean(groupBox) || element.kind !== "text") && screenW >= 44 && screenH >= 44;

  const bottomTop = Math.min(
    Math.max(8, artboard.height * zoom - 44),
    (boxY + boxH) * zoom + 16
  );

  const renderCorner = (dir: "nw" | "ne" | "sw" | "se") => {
    const pos: React.CSSProperties = {
      position: "absolute",
      left: dir.includes("w") ? 0 : "100%",
      top: dir.includes("n") ? 0 : "100%",
      transform: "translate(-50%, -50%)",
      width: 44,
      height: 44,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: dir === "nw" || dir === "se" ? "nwse-resize" : "nesw-resize",
      touchAction: "none",
      zIndex: 5,
    };
    return (
      <div
        key={dir}
        role="button"
        aria-label={`Resize ${dir}`}
        style={pos}
        onPointerDown={(e) => beginGesture("resize", e, dir)}
        onPointerMove={(e) => moveGesture(e)}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
      >
        <div
          style={{
            width: 16,
            height: 16,
            borderRadius: 999,
            backgroundColor: "#FFFFFF",
            border: "2px solid #000000",
            boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
            pointerEvents: "none",
          }}
        />
      </div>
    );
  };

  const renderPill = (dir: "n" | "s" | "w" | "e") => {
    const isVert = dir === "w" || dir === "e";
    const pos: React.CSSProperties = {
      position: "absolute",
      left: dir === "w" ? 0 : dir === "e" ? "100%" : "50%",
      top: dir === "n" ? 0 : dir === "s" ? "100%" : "50%",
      transform: "translate(-50%, -50%)",
      width: isVert ? 36 : 44,
      height: isVert ? 44 : 36,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: isVert ? "ew-resize" : "ns-resize",
      touchAction: "none",
      zIndex: 4,
    };
    return (
      <div
        key={dir}
        role="button"
        aria-label={`Resize ${dir}`}
        style={pos}
        onPointerDown={(e) => beginGesture("resize", e, dir)}
        onPointerMove={(e) => moveGesture(e)}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
      >
        <div
          style={{
            width: isVert ? 7 : 26,
            height: isVert ? 26 : 7,
            borderRadius: 999,
            backgroundColor: "#FFFFFF",
            border: "1.5px solid #000000",
            boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
            pointerEvents: "none",
          }}
        />
      </div>
    );
  };

  return (
    <>
      {/* Magnetic Snap Guidelines */}
      <div
        ref={snapVRef}
        style={{
          display: "none",
          position: "absolute",
          top: 0,
          bottom: 0,
          width: 1.5,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.55)",
          pointerEvents: "none",
          zIndex: 120,
        }}
      />
      <div
        ref={snapHRef}
        style={{
          display: "none",
          position: "absolute",
          left: 0,
          right: 0,
          height: 1.5,
          backgroundColor: "#FFFFFF",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.55)",
          pointerEvents: "none",
          zIndex: 120,
        }}
      />

      {/* Live w / h / deg HUD */}
      <div
        ref={hudRef}
        style={{
          display: "none",
          position: "absolute",
          transform: "translateX(-50%)",
          zIndex: 130,
          pointerEvents: "none",
          backgroundColor: "#0A0A0A",
          color: "#FFFFFF",
          fontSize: 11,
          fontWeight: 800,
          padding: "4px 10px",
          borderRadius: 999,
          whiteSpace: "nowrap",
          boxShadow: "0 6px 16px rgba(0, 0, 0, 0.5)",
          border: "1px solid #333333",
        }}
      />

      {/* Monochrome Selection Frame + Direct 1-Finger Drag + Handles */}
      <div
        ref={boxRef}
        data-canva-selection="true"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => {
          e.stopPropagation();
          if (gestureRef.current) e.preventDefault();
        }}
        onPointerDown={(e) => beginGesture("drag", e)}
        onPointerMove={(e) => moveGesture(e)}
        onPointerUp={endGesture}
        onPointerCancel={endGesture}
        style={{
          position: "absolute",
          left: boxX * zoom,
          top: boxY * zoom,
          width: screenW,
          height: screenH,
          transform: `rotate(${boxRot}deg)`,
          transformOrigin: "center center",
          border: groupBox ? "2px dashed #FFFFFF" : "2px solid #FFFFFF",
          boxShadow: "0 0 0 1px rgba(0,0,0,0.65)",
          boxSizing: "border-box",
          touchAction: "none",
          userSelect: "none",
          WebkitUserSelect: "none",
          cursor: "move",
          zIndex: 90,
        }}
      >
        {groupBox?.name && (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: -22,
              backgroundColor: "#0A0A0A",
              color: "#FFFFFF",
              border: "1px solid #333333",
              fontSize: 10,
              fontWeight: 800,
              padding: "2px 7px",
              borderRadius: 6,
              whiteSpace: "nowrap",
              pointerEvents: "none",
              boxShadow: "0 2px 6px rgba(0,0,0,0.45)",
            }}
          >
            {groupBox.name}
          </div>
        )}
        {renderCorner("nw")}
        {renderCorner("ne")}
        {renderCorner("sw")}
        {renderCorner("se")}
        {showSidePills && renderPill("w")}
        {showSidePills && renderPill("e")}
        {showTopBottomPills && renderPill("n")}
        {showTopBottomPills && renderPill("s")}
      </div>

      {/* Bottom Circular Rotate & 4-Way Move Handles */}
      <div
        ref={bottomRef}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          left: (boxX + boxW / 2) * zoom,
          top: bottomTop,
          transform: "translateX(-50%)",
          zIndex: 96,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          role="button"
          aria-label="Drag to rotate element"
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => beginGesture("rotate", e)}
          onPointerMove={(e) => moveGesture(e)}
          onPointerUp={endGesture}
          onPointerCancel={endGesture}
          style={{
            width: 36,
            height: 36,
            borderRadius: 999,
            backgroundColor: "#0A0A0A",
            border: "1.5px solid #FFFFFF",
            boxShadow: "0 4px 14px rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "grab",
            touchAction: "none",
            userSelect: "none",
          }}
        >
          <svg
            width={17}
            height={17}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
            <path d="M21 3v5h-5" />
          </svg>
        </div>

        <div
          role="button"
          aria-label="Drag to move element"
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => beginGesture("drag", e, undefined, true)}
          onPointerMove={(e) => moveGesture(e, true)}
          onPointerUp={endGesture}
          onPointerCancel={endGesture}
          style={{
            width: 36,
            height: 36,
            borderRadius: 999,
            backgroundColor: "#0A0A0A",
            border: "1.5px solid #FFFFFF",
            boxShadow: "0 4px 14px rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "move",
            touchAction: "none",
            userSelect: "none",
          }}
        >
          <svg
            width={17}
            height={17}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="5 9 2 12 5 15" />
            <polyline points="9 5 12 2 15 5" />
            <polyline points="15 19 12 22 9 19" />
            <polyline points="19 9 22 12 19 15" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <line x1="12" y1="2" x2="12" y2="22" />
          </svg>
        </div>
      </div>
    </>
  );
}
