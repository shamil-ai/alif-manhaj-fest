import React, { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import { CanvaSelectionBox } from "@/components/editor/CanvaSelectionBox";
import { CropOverlay } from "@/components/editor/CropOverlay";
import { BezierTool } from "@/components/editor/BezierTool";
import { PixelRulers } from "@/components/editor/RulersAndGrid";
import {
  cloneElementWithOffset,
  deleteGroupInDoc,
  duplicateGroupInDoc,
  getActiveArtboard,
  getActiveTargetIds,
  isWholeGroupActive,
  moveTargetElementsInDoc,
  ungroupInDoc,
  updateArtboardInDoc,
  updateElementInDoc,
  withSyncedPct,
} from "@/components/editor/editorHelpers";
import { SelectionToolbar } from "@/components/editor/SelectionToolbar";
import { InlineTextEditor, measureTextAutoHeight } from "@/components/editor/InlineTextEditor";
import { HtmlPageStage } from "@/components/editor/HtmlPageStage";
import { canSplitTextElement, splitTextElement } from "@/components/editor/textSplitHelper";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { useHomeData } from "@/components/home/HomeDataContext";
import { SectionRenderer } from "@/components/site/SectionRenderer";
import { ArtboardView } from "@/components/site/ArtboardView";
import { PageBackgroundLayer } from "@/components/site/PageBackgroundLayer";
import { computeGroupBounds } from "@/lib/siteEditor/chromeGroups";
import { convertBuiltinSection } from "@/lib/siteEditor/convert";
import type { SiteElement } from "@/lib/siteEditor/types";

export interface EditorStageProps {
  keepRatio: boolean;
  shiftHeld: boolean;
  editingElementId: string | null;
  cropElementId: string | null;
  onStartEditElement: (el: SiteElement) => void;
  onEndEditElement: () => void;
  onStartCropElement: (elementId: string) => void;
  onEndCropElement: () => void;
  onOpenReplaceImage: () => void;
  onOpenToolDrawer?: (toolId: string) => void;
  onOpenHtmlStyleInspector?: () => void;
  onGestureStateChange?: (active: boolean) => void;
  sectionRefs: React.MutableRefObject<Record<string, HTMLElement | null>>;
  showGrid?: boolean;
  previewMode?: boolean;
}

export const EditorStage = React.memo(function EditorStage(props: EditorStageProps) {
  const htmlMode = useEditorStore((s) => s.htmlMode);
  if (htmlMode) {
    return (
      <HtmlPageStage
        previewMode={props.previewMode}
        showGrid={props.showGrid}
        onOpenStyleInspector={() =>
          props.onOpenHtmlStyleInspector?.() ?? props.onOpenToolDrawer?.("html.style")
        }
        onOpenReplaceImage={props.onOpenReplaceImage}
      />
    );
  }
  return <LegacyArtboardEditorStage {...props} />;
});

const LegacyArtboardEditorStage = React.memo(function LegacyArtboardEditorStage({
  keepRatio,
  shiftHeld,
  editingElementId,
  cropElementId,
  onStartEditElement,
  onEndEditElement,
  onStartCropElement,
  onEndCropElement,
  onOpenReplaceImage,
  onOpenToolDrawer,
  onGestureStateChange,
  sectionRefs,
  showGrid = false,
}: EditorStageProps) {
  const doc = useEditorStore((s) => s.doc);
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const enteredGroupId = useEditorStore((s) => s.enteredGroupId);
  const enterGroup = useEditorStore((s) => s.enterGroup);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const viewportWidth = useEditorStore((s) => s.viewportWidth);
  const viewportHeight = useEditorStore((s) => s.viewportHeight);
  const zoom = useEditorStore((s) => s.zoom);
  const selectSection = useEditorStore((s) => s.selectSection);
  const selectElement = useEditorStore((s) => s.selectElement);
  const copyElementStyle = useEditorStore((s) => s.copyElementStyle);
  const commit = useEditorStore((s) => s.commit);
  const interactiveTool = useEditorStore((s) => s.interactiveTool);
  const setInteractiveTool = useEditorStore((s) => s.setInteractiveTool);
  const showRulers = useEditorStore((s) => s.showRulers);
  const snapEnabled = useEditorStore((s) => s.snapEnabled);
  const sliderDragging = useEditorStore((s) => s.sliderDragging);
  const homeData = useHomeData();

  const lastTapInsideRef = useRef<{ id: string; ts: number }>({ id: "", ts: 0 });
  const [gestureActive, setGestureActive] = useState(false);
  const [optionsOpenNonce, setOptionsOpenNonce] = useState(0);
  const [interacting, setInteracting] = useState(false);

  const activeSection = doc.sections.find((s) => s.id === selectedSectionId);
  const activeArtboard = getActiveArtboard(activeSection, breakpoint);
  const selectedElement = activeArtboard?.elements.find(
    (e) => e.id === selectedElementId
  );
  const wholeGroupActive = isWholeGroupActive(
    activeArtboard,
    selectedElement,
    enteredGroupId
  );
  const groupBounds =
    wholeGroupActive && selectedElement?.groupId && activeArtboard
      ? computeGroupBounds(activeArtboard.elements, selectedElement.groupId)
      : null;
  const activeGroupBox =
    groupBounds && selectedElement?.groupId && activeArtboard
      ? {
          x: groupBounds.x,
          y: groupBounds.y,
          w: groupBounds.w,
          h: groupBounds.h,
          name: activeArtboard.groups?.[selectedElement.groupId]?.name || "Group",
        }
      : null;

  useEffect(() => {
    if (gestureActive || sliderDragging) {
      setInteracting(true);
      return;
    }
    const timer = setTimeout(() => setInteracting(false), 100);
    return () => clearTimeout(timer);
  }, [gestureActive, sliderDragging]);

  const stageLogicalW = Math.max(320, viewportWidth || 390);
  const scaledFrameW = Math.max(180, Math.round(stageLogicalW * zoom));
  const scaledFrameMinH = Math.max(160, Math.round((viewportHeight || 844) * zoom));

  const pageBg = doc.pageBackground;

  return (
    <div
      className={interacting ? "editor-interacting" : undefined}
      data-dragging={gestureActive ? "true" : undefined}
      style={{
        position: "relative",
        minHeight: scaledFrameMinH,
        width: scaledFrameW,
        maxWidth: scaledFrameW,
        margin: "0 auto",
        paddingTop: 0,
        paddingBottom: 24,
        backgroundColor: currentSlug === "home" ? "#062C2B" : "#F8FAFC",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0,
        border: "1px solid #262626",
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
        borderRadius: 16,
        overflow: "hidden",
        isolation: "isolate",
      }}
    >
      {/* Viewport Height Fold Indicator */}
      {viewportHeight > 0 && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: Math.round(viewportHeight * zoom),
            left: 0,
            right: 0,
            height: 0,
            borderTop: "1px dashed rgba(255,255,255,0.28)",
            zIndex: 45,
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              position: "absolute",
              right: 6,
              top: -16,
              fontSize: 9,
              fontWeight: 700,
              color: "#A1A1AA",
              backgroundColor: "rgba(0,0,0,0.72)",
              padding: "1px 5px",
              borderRadius: 4,
            }}
          >
            {viewportHeight}px fold
          </span>
        </div>
      )}
      <style>{`
        .editor-interacting .isolated-glass-layer,
        .editor-interacting [data-glass-layer="true"] {
          backdrop-filter: blur(2px) !important;
          -webkit-backdrop-filter: blur(2px) !important;
          filter: none !important;
        }
        .editor-interacting [data-element-id] {
          box-shadow: none !important;
        }
      `}</style>

      <PageBackgroundLayer
        background={pageBg}
        scopeId={`editor-page-bg-${currentSlug}`}
        fallbackColor={currentSlug === "home" ? "#062C2B" : "#F8FAFC"}
        fallbackImageUrl={currentSlug === "home" ? "/images/alif-botanical-bg.webp" : undefined}
        isEditorStage
      />

      {doc.sections.map((section) => {
        const isSelectedSec = selectedSectionId === section.id;

        if (section.kind === "builtin") {
          const handleBuiltinTap = (e: React.MouseEvent<HTMLDivElement>) => {
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const converted = convertBuiltinSection(section, homeData);
            if (converted.kind !== "artboard" || !converted.artboards) {
              selectSection(section.id);
              return;
            }
            const ab = getActiveArtboard(converted, breakpoint);
            commit(`Edit ${section.name}`, (prev) => ({
              ...prev,
              sections: prev.sections.map((s) =>
                s.id === section.id ? converted : s
              ),
            }));
            if (ab && rect.width > 0 && rect.height > 0) {
              const scaleX = ab.width / rect.width;
              const scaleY = ab.height / rect.height;
              const lx = (e.clientX - rect.left) * scaleX;
              const ly = (e.clientY - rect.top) * scaleY;
              const hits = [...ab.elements]
                .filter((el) => !el.hidden && !el.locked)
                .sort((a, b) => b.z - a.z)
                .filter(
                  (el) =>
                    lx >= el.x &&
                    lx <= el.x + el.w &&
                    ly >= el.y &&
                    ly <= el.y + el.h
                );
              const best =
                hits.find((el) => el.kind === "text" || el.kind === "smart") ??
                hits[0];
              if (best) {
                selectElement(section.id, best.id);
                return;
              }
            }
            selectSection(section.id);
          };

          return (
            <div
              key={section.id}
              ref={(el) => {
                sectionRefs.current[section.id] = el;
              }}
              onClick={handleBuiltinTap}
              style={{
                position: "relative",
                zIndex: 10,
                width: "100%",
                cursor: "pointer",
                outline: isSelectedSec
                  ? "1.5px dashed rgba(255, 255, 255, 0.6)"
                  : "none",
                outlineOffset: -2,
                opacity: section.visible ? 1 : 0.4,
                backgroundColor: "transparent",
              }}
            >
              <View pointerEvents="none">
                <SectionRenderer section={{ ...section, visible: true }} />
              </View>
            </div>
          );
        }

        if (section.kind === "artboard" && section.artboards) {
          const secAb = getActiveArtboard(section, breakpoint);
          const sectionScale = secAb
            ? zoom * (stageLogicalW / Math.max(1, secAb.width))
            : zoom;
          const isInteractiveHere =
            Platform.OS === "web" &&
            Boolean(interactiveTool) &&
            interactiveTool?.sectionId === section.id &&
            Boolean(secAb);
          const interactiveTargetEl =
            isInteractiveHere && interactiveTool?.elementId && secAb
              ? secAb.elements.find((x) => x.id === interactiveTool.elementId) ?? null
              : null;

          return (
            <div
              key={section.id}
              ref={(el) => {
                sectionRefs.current[section.id] = el;
              }}
              style={{
                position: "relative",
                zIndex: 10,
                width: scaledFrameW,
                outline: isSelectedSec
                  ? "1.5px dashed rgba(255, 255, 255, 0.45)"
                  : "none",
                outlineOffset: -2,
                backgroundColor: "transparent",
                opacity: section.visible ? 1 : 0.4,
              }}
            >
              <div
                style={{
                  position: "relative",
                  marginTop: Platform.OS === "web" && showRulers && isSelectedSec ? 18 : 0,
                  marginLeft: Platform.OS === "web" && showRulers && isSelectedSec ? 18 : 0,
                }}
              >
                {Platform.OS === "web" &&
                  showRulers &&
                  isSelectedSec &&
                  secAb && (
                    <PixelRulers
                      width={secAb.width}
                      height={secAb.height}
                      zoom={sectionScale}
                    />
                  )}

                <ArtboardView
                  artboards={section.artboards}
                  mode="edit"
                  forcedBreakpoint={breakpoint}
                  zoom={sectionScale}
                  showGrid={showGrid}
                  sectionId={section.id}
                  selectedElementId={isSelectedSec ? selectedElementId : null}
                  editingElementId={editingElementId}
                  onSelectElement={(elId) => {
                    onEndCropElement();
                    if (editingElementId && editingElementId !== elId) {
                      onEndEditElement();
                    }
                    selectElement(section.id, elId);
                  }}
                  onDoubleClickElement={(el) => onStartEditElement(el)}
                  onLongPressElement={(el) => {
                    setGestureActive(false);
                    onGestureStateChange?.(false);
                    selectElement(section.id, el.id);
                    setOptionsOpenNonce((n) => n + 1);
                  }}
                  onBackgroundPress={() => {
                    onEndCropElement();
                    if (editingElementId) onEndEditElement();
                    selectSection(section.id);
                  }}
                />

                {isInteractiveHere && secAb && interactiveTool && (
                  <BezierTool
                    mode={interactiveTool.mode}
                    artboard={secAb}
                    sectionId={section.id}
                    existingElement={interactiveTargetEl}
                    onCancel={() => setInteractiveTool(null)}
                    onCommitElement={(savedEl, openTextOnPath) => {
                      const isUpdate = secAb.elements.some((x) => x.id === savedEl.id);
                      commit(
                        isUpdate
                          ? interactiveTool.mode === "draw"
                            ? "Update drawing"
                            : "Update bezier path"
                          : interactiveTool.mode === "draw"
                          ? "Add freehand drawing"
                          : "Add bezier path",
                        (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (cur) => ({
                            ...cur,
                            elements: isUpdate
                              ? cur.elements.map((x) =>
                                  x.id === savedEl.id ? savedEl : x
                                )
                              : [...cur.elements, savedEl],
                          }))
                      );
                      setInteractiveTool(null);
                      selectElement(section.id, savedEl.id);
                      if (openTextOnPath) {
                        onOpenToolDrawer?.("path.textOnPath");
                      }
                    }}
                  />
                )}

                {/* Pure 60fps Canva Selection Box, Handles, Snap Lines & Bottom Rotate/Move */}
                {Platform.OS === "web" &&
                  isSelectedSec &&
                  selectedElement &&
                  activeArtboard &&
                  !selectedElement.locked &&
                  !editingElementId &&
                  !cropElementId &&
                  !interactiveTool && (
                    <CanvaSelectionBox
                      element={selectedElement}
                      artboard={activeArtboard}
                      zoom={sectionScale}
                      snapEnabled={snapEnabled}
                      keepRatio={keepRatio}
                      shiftHeld={shiftHeld}
                      sectionEl={sectionRefs.current[section.id] ?? null}
                      groupBox={activeGroupBox}
                      onGestureStart={() => {
                        setGestureActive(true);
                        onGestureStateChange?.(true);
                      }}
                      onGestureEnd={() => {
                        setGestureActive(false);
                        onGestureStateChange?.(false);
                      }}
                      onLongPress={() => {
                        setOptionsOpenNonce((n) => n + 1);
                      }}
                      onTapInside={(clientX, clientY) => {
                        const now = Date.now();
                        const hitIdsFromPoint: string[] = [];
                        if (typeof document !== "undefined") {
                          const hitNodes = document.elementsFromPoint(clientX, clientY);
                          for (const node of hitNodes) {
                            const host = (node as HTMLElement).closest?.(
                              "[data-element-id]"
                            ) as HTMLElement | null;
                            const hitId = host?.getAttribute("data-element-id");
                            if (hitId && !hitIdsFromPoint.includes(hitId)) {
                              hitIdsFromPoint.push(hitId);
                            }
                          }
                        }

                        if (wholeGroupActive && selectedElement.groupId) {
                          const gid = selectedElement.groupId;
                          const hitInGroup = hitIdsFromPoint
                            .map((id) => activeArtboard.elements.find((x) => x.id === id))
                            .find((x) => x && !x.hidden && x.groupId === gid);
                          enterGroup(gid);
                          if (hitInGroup) {
                            selectElement(section.id, hitInGroup.id);
                          }
                          lastTapInsideRef.current = { id: hitInGroup?.id ?? selectedElement.id, ts: now };
                          return;
                        }

                        if (
                          lastTapInsideRef.current.id === selectedElement.id &&
                          now - lastTapInsideRef.current.ts < 350
                        ) {
                          lastTapInsideRef.current = { id: "", ts: 0 };
                          onStartEditElement(selectedElement);
                          return;
                        }
                        lastTapInsideRef.current = { id: selectedElement.id, ts: now };

                        // Allow tapping an overlapping higher-z or sibling child element cleanly
                        for (const hitId of hitIdsFromPoint) {
                          if (hitId !== selectedElement.id) {
                            const other = activeArtboard.elements.find((x) => x.id === hitId);
                            if (
                              other &&
                              !other.hidden &&
                              (other.z > selectedElement.z ||
                                (enteredGroupId && other.groupId === enteredGroupId))
                            ) {
                              selectElement(section.id, other.id);
                              return;
                            }
                          }
                        }
                      }}
                      onCommitMove={(_x, _y, dx, dy) => {
                        const targetIds = new Set(
                          getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                        );
                        commit(wholeGroupActive ? "Move group" : "Move element", (prev) =>
                          moveTargetElementsInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            targetIds,
                            dx,
                            dy
                          )
                        );
                      }}
                      onCommitResize={({
                        x,
                        y,
                        w,
                        h,
                        fontSize,
                        isImageEdgeCrop,
                        focusX,
                        focusY,
                      }) => {
                        const gid = selectedElement.groupId;
                        if (wholeGroupActive && gid && activeGroupBox) {
                          const sx = w / Math.max(1, activeGroupBox.w);
                          const sy = h / Math.max(1, activeGroupBox.h);
                          const ox = activeGroupBox.x;
                          const oy = activeGroupBox.y;
                          commit("Scale group", (prev) =>
                            updateArtboardInDoc(prev, section.id, breakpoint, (ab) => {
                              const scaled = ab.elements.map((cur) => {
                                if (cur.groupId === gid && !cur.locked) {
                                  return {
                                    ...cur,
                                    x: Math.round(x + (cur.x - ox) * sx),
                                    y: Math.max(0, Math.round(y + (cur.y - oy) * sy)),
                                    w: Math.max(4, Math.round(cur.w * sx)),
                                    h: Math.max(4, Math.round(cur.h * sy)),
                                  };
                                }
                                return cur;
                              });
                              const maxBottom = scaled.reduce(
                                (m, e) => Math.max(m, e.y + e.h),
                                ab.height
                              );
                              const nextH = Math.max(ab.height, Math.round(maxBottom + 16));
                              return {
                                ...ab,
                                height: nextH,
                                elements: scaled.map((e) =>
                                  withSyncedPct(e, ab.width, nextH)
                                ),
                              };
                            })
                          );
                          return;
                        }

                        const label =
                          fontSize !== undefined
                            ? "Scale text"
                            : isImageEdgeCrop
                            ? "Crop image frame"
                            : "Resize element";

                        commit(label, (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (cur) => {
                              if (fontSize !== undefined && cur.kind === "text") {
                                return {
                                  ...cur,
                                  x,
                                  y,
                                  w,
                                  h,
                                  props: { ...cur.props, fontSize },
                                };
                              }
                              if (isImageEdgeCrop && cur.kind === "image") {
                                return {
                                  ...cur,
                                  x,
                                  y,
                                  w,
                                  h,
                                  props: {
                                    ...cur.props,
                                    fit: "cover",
                                    focus: {
                                      x: focusX ?? 50,
                                      y: focusY ?? 50,
                                    },
                                  },
                                };
                              }
                              return { ...cur, x, y, w, h };
                            }
                          )
                        );
                      }}
                      onCommitRotate={(rotation) => {
                        const gid = selectedElement.groupId;
                        if (wholeGroupActive && gid) {
                          commit("Rotate group", (prev) =>
                            updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((cur) =>
                                cur.groupId === gid && !cur.locked
                                  ? {
                                      ...cur,
                                      rotation:
                                        Math.round(((cur.rotation ?? 0) + rotation) * 10) / 10,
                                    }
                                  : cur
                              ),
                            }))
                          );
                        } else {
                          commit("Rotate element", (prev) =>
                            updateElementInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.id,
                              (cur) => ({ ...cur, rotation })
                            )
                          );
                        }
                      }}
                    />
                  )}

                {/* Floating Selection Pill */}
                {Platform.OS === "web" &&
                  isSelectedSec &&
                  selectedElement &&
                  activeArtboard &&
                  !gestureActive &&
                  !editingElementId &&
                  !cropElementId &&
                  !interactiveTool && (
                    <SelectionToolbar
                      element={selectedElement}
                      zoom={sectionScale}
                      artboardWidth={activeArtboard.width}
                      artboardHeight={activeArtboard.height}
                      groupBox={activeGroupBox}
                      openOptionsNonce={optionsOpenNonce}
                      onEnterGroup={
                        wholeGroupActive && selectedElement.groupId
                          ? () => enterGroup(selectedElement.groupId!)
                          : undefined
                      }
                      onUngroup={
                        selectedElement.groupId
                          ? () => {
                              const gid = selectedElement.groupId!;
                              commit("Ungroup", (prev) =>
                                ungroupInDoc(prev, section.id, breakpoint, gid)
                              );
                              enterGroup(null);
                            }
                          : undefined
                      }
                      onEditText={() => onStartEditElement(selectedElement)}
                      onSplitText={
                        !wholeGroupActive && canSplitTextElement(selectedElement)
                          ? () => {
                              const mode = canSplitTextElement(
                                selectedElement,
                                "lines"
                              )
                                ? "lines"
                                : "words";
                              const maxZ =
                                activeArtboard.elements.reduce(
                                  (m, e) => Math.max(m, e.z),
                                  0
                                ) + 1;
                              const parts = splitTextElement(
                                selectedElement,
                                mode,
                                maxZ,
                                activeArtboard.width
                              );
                              if (parts.length <= 1) return;
                              commit(`Split text (${mode})`, (prev) =>
                                updateArtboardInDoc(
                                  prev,
                                  section.id,
                                  breakpoint,
                                  (ab) => ({
                                    ...ab,
                                    elements: [
                                      ...ab.elements.filter(
                                        (x) => x.id !== selectedElement.id
                                      ),
                                      ...parts,
                                    ],
                                  })
                                )
                              );
                              selectElement(section.id, parts[0].id);
                            }
                          : undefined
                      }
                      onCropImage={() => onStartCropElement(selectedElement.id)}
                      onReplaceImage={onOpenReplaceImage}
                      onCopyStyle={() => copyElementStyle(selectedElement)}
                      onMoveNudge={() =>
                        onOpenToolDrawer?.(
                          selectedElement.kind === "text"
                            ? "text.position"
                            : "el.position"
                        )
                      }
                      onDuplicate={() => {
                        if (wholeGroupActive && selectedElement.groupId) {
                          let createdId: string | null = null;
                          commit("Duplicate group", (prev) => {
                            const res = duplicateGroupInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.groupId!
                            );
                            createdId = res.firstElementId;
                            return res.doc;
                          });
                          if (createdId) selectElement(section.id, createdId);
                          return;
                        }
                        const maxZ =
                          activeArtboard.elements.reduce(
                            (m, e) => Math.max(m, e.z),
                            0
                          ) + 1;
                        const dup = cloneElementWithOffset(selectedElement, maxZ);
                        commit("Duplicate element", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: [...ab.elements, dup],
                          }))
                        );
                        selectElement(section.id, dup.id);
                      }}
                      onDelete={() => {
                        if (wholeGroupActive && selectedElement.groupId) {
                          commit("Delete group", (prev) =>
                            deleteGroupInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.groupId!
                            )
                          );
                          selectElement(section.id, null);
                          return;
                        }
                        commit("Delete element", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.filter(
                              (x) => x.id !== selectedElement.id
                            ),
                          }))
                        );
                        selectElement(section.id, null);
                      }}
                      onToggleLock={() => {
                        const targetIds = new Set(
                          getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                        );
                        const nextLocked = !selectedElement.locked;
                        commit(nextLocked ? "Lock" : "Unlock", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((c) =>
                              targetIds.has(c.id) ? { ...c, locked: nextLocked } : c
                            ),
                          }))
                        );
                      }}
                      onToggleHidden={() => {
                        const targetIds = new Set(
                          getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                        );
                        commit("Hide layer", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((c) =>
                              targetIds.has(c.id) ? { ...c, hidden: !c.hidden } : c
                            ),
                          }))
                        );
                        selectElement(section.id, null);
                      }}
                      onForward={() => {
                        const targetIds = new Set(
                          getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                        );
                        commit("Bring forward", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((c) =>
                              targetIds.has(c.id) ? { ...c, z: c.z + 1 } : c
                            ),
                          }))
                        );
                      }}
                      onBackward={() => {
                        const targetIds = new Set(
                          getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                        );
                        commit("Send backward", (prev) =>
                          updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                            ...ab,
                            elements: ab.elements.map((c) =>
                              targetIds.has(c.id)
                                ? { ...c, z: Math.max(1, c.z - 1) }
                                : c
                            ),
                          }))
                        );
                      }}
                      onAlignCenter={() => {
                        if (activeGroupBox && wholeGroupActive && selectedElement.groupId) {
                          const dx =
                            Math.round((activeArtboard.width - activeGroupBox.w) / 2) -
                            activeGroupBox.x;
                          const targetIds = new Set(
                            getActiveTargetIds(activeArtboard, selectedElement, enteredGroupId)
                          );
                          commit("Align group center", (prev) =>
                            moveTargetElementsInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              targetIds,
                              dx,
                              0
                            )
                          );
                          return;
                        }
                        commit("Align center", (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (c) => ({
                              ...c,
                              x: Math.round((activeArtboard.width - c.w) / 2),
                            })
                          )
                        );
                      }}
                    />
                  )}

                {Platform.OS === "web" &&
                  isSelectedSec &&
                  editingElementId &&
                  selectedElement &&
                  selectedElement.id === editingElementId &&
                  selectedElement.kind === "text" && (
                    <InlineTextEditor
                      element={selectedElement}
                      zoom={sectionScale}
                      onCommit={(nextText) => {
                        commit("Edit text", (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (cur) => {
                              const nextProps: Record<string, unknown> = {
                                ...cur.props,
                                text: nextText,
                              };
                              const measuredH = measureTextAutoHeight(nextProps, cur.w);
                              const nextH = nextProps.autoHeight
                                ? measuredH
                                : Math.max(cur.h, measuredH);
                              return { ...cur, h: nextH, props: nextProps };
                            }
                          )
                        );
                        onEndEditElement();
                      }}
                      onCancel={onEndEditElement}
                      onChangeFontSize={(delta) => {
                        commit(
                          "Font size",
                          (prev) =>
                            updateElementInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.id,
                              (cur) => {
                                const nextProps: Record<string, unknown> = {
                                  ...cur.props,
                                  fontSize: Math.min(
                                    400,
                                    Math.max(
                                      6,
                                      Number(cur.props.fontSize ?? 18) + delta
                                    )
                                  ),
                                };
                                const measuredH = measureTextAutoHeight(nextProps, cur.w);
                                const nextH = nextProps.autoHeight
                                  ? measuredH
                                  : Math.max(cur.h, measuredH);
                                return { ...cur, h: nextH, props: nextProps };
                              }
                            ),
                          `fs-${selectedElement.id}`
                        );
                      }}
                    />
                  )}

                {Platform.OS === "web" &&
                  isSelectedSec &&
                  cropElementId &&
                  selectedElement &&
                  selectedElement.id === cropElementId &&
                  selectedElement.kind === "image" && (
                    <CropOverlay
                      element={selectedElement}
                      zoom={sectionScale}
                      onCommitCrop={(focus, imgZoom) => {
                        commit(
                          "Crop image",
                          (prev) =>
                            updateElementInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.id,
                              (cur) => ({
                                ...cur,
                                props: { ...cur.props, focus, zoom: imgZoom },
                              })
                            ),
                          `crop-${selectedElement.id}`
                        );
                      }}
                      onExit={onEndCropElement}
                    />
                  )}
              </div>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
});
