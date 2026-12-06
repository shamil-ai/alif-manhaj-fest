import React, { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { CanvaSelectionBox } from "@/components/editor/CanvaSelectionBox";
import { CropOverlay } from "@/components/editor/CropOverlay";
import { BezierTool } from "@/components/editor/BezierTool";
import { PixelRulers } from "@/components/editor/RulersAndGrid";
import {
  cloneElementWithOffset,
  getActiveArtboard,
  updateArtboardInDoc,
  updateElementInDoc,
} from "@/components/editor/editorHelpers";
import { SelectionToolbar } from "@/components/editor/SelectionToolbar";
import {
  InlineTextEditor,
  measureTextAutoHeight,
} from "@/components/editor/InlineTextEditor";
import { canSplitTextElement, splitTextElement } from "@/components/editor/textSplitHelper";
import { useEditorStore } from "@/components/editor/useEditorStore";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { useHomeData } from "@/components/home/HomeDataContext";
import { SectionRenderer } from "@/components/site/SectionRenderer";
import { ArtboardView } from "@/components/site/ArtboardView";
import { PageBackgroundLayer } from "@/components/site/PageBackgroundLayer";
import { resolveChromeConfig } from "@/lib/siteEditor/chromeDefaults";
import { convertBuiltinSection } from "@/lib/siteEditor/convert";
import type { ChromeRegion, SiteElement } from "@/lib/siteEditor/types";

export const EditorStage = React.memo(function EditorStage({
  keepRatio,
  shiftHeld,
  editingElementId,
  cropElementId,
  selectedChromeItemId,
  onSelectChromeItem,
  onStartEditElement,
  onEndEditElement,
  onStartCropElement,
  onEndCropElement,
  onOpenReplaceImage,
  onOpenToolDrawer,
  onGestureStateChange,
  sectionRefs,
  showGrid = false,
}: {
  keepRatio: boolean;
  shiftHeld: boolean;
  editingElementId: string | null;
  cropElementId: string | null;
  selectedChromeItemId?: string | null;
  onSelectChromeItem?: (region: ChromeRegion, itemId: string | null) => void;
  onStartEditElement: (el: SiteElement) => void;
  onEndEditElement: () => void;
  onStartCropElement: (elementId: string) => void;
  onEndCropElement: () => void;
  onOpenReplaceImage: () => void;
  onOpenToolDrawer?: (toolId: string) => void;
  onGestureStateChange?: (active: boolean) => void;
  sectionRefs: React.MutableRefObject<Record<string, HTMLElement | null>>;
  showGrid?: boolean;
}) {
  const doc = useEditorStore((s) => s.doc);
  const currentSlug = useEditorStore((s) => s.currentSlug);
  const selectedSectionId = useEditorStore((s) => s.selectedSectionId);
  const selectedElementId = useEditorStore((s) => s.selectedElementId);
  const breakpoint = useEditorStore((s) => s.breakpoint);
  const previewViewport = useEditorStore((s) => s.previewViewport);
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

  useEffect(() => {
    if (gestureActive || sliderDragging) {
      setInteracting(true);
      return;
    }
    const timer = setTimeout(() => setInteracting(false), 100);
    return () => clearTimeout(timer);
  }, [gestureActive, sliderDragging]);

  const stageLogicalW =
    previewViewport === "desktop" ? 1280 : previewViewport === "tablet" ? 768 : 390;

  const chrome = useMemo(() => resolveChromeConfig(doc), [doc]);
  const pageBg = doc.pageBackground;

  return (
    <div
      className={interacting ? "editor-interacting" : undefined}
      data-dragging={gestureActive ? "true" : undefined}
      style={{
        position: "relative",
        minHeight: "100%",
        width: "100%",
        maxWidth: Math.max(320, Math.round(stageLogicalW * zoom)),
        margin: "0 auto",
        paddingTop: 0,
        paddingBottom: 96,
        backgroundColor: currentSlug === "home" ? "#062C2B" : "#F8FAFC",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0,
        boxShadow: "0 20px 50px rgba(0, 0, 0, 0.38)",
        borderRadius: 16,
        overflow: "hidden",
        isolation: "isolate",
      }}
    >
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

      {/* Interactive Navbar Layer Frame */}
      <div
        style={{
          position: "relative",
          zIndex: 20,
          width: "100%",
          maxWidth:
            previewViewport === "desktop"
              ? 1160
              : Math.max(320, Math.round(stageLogicalW * zoom)),
        }}
      >
        <View className="mb-1 flex-row items-center justify-between px-2 pt-1">
          <Text className="text-[10px] font-black uppercase tracking-wider text-[#60A5FA]">
            Header / Navbar
          </Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onSelectChromeItem?.("navbar", null);
            }}
            className="rounded-lg bg-white/90 border border-slate-200 px-2 py-0.5"
          >
            <Text className="text-[10px] font-bold text-slate-700">
              Edit Navbar
            </Text>
          </Pressable>
        </View>
        <Navbar
          chromeOverride={chrome.navbar}
          editable
          selectedItemId={selectedChromeItemId}
          onSelectChromeItem={(id) => onSelectChromeItem?.("navbar", id)}
        />
      </div>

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
                  ? "1.5px dashed rgba(139, 61, 255, 0.7)"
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
                outline: isSelectedSec
                  ? "1.5px dashed rgba(139, 61, 255, 0.45)"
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
                      zoom={zoom}
                    />
                  )}

                <ArtboardView
                  artboards={section.artboards}
                  mode="edit"
                  forcedBreakpoint={breakpoint}
                  zoom={zoom}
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
                      zoom={zoom}
                      snapEnabled={snapEnabled}
                      keepRatio={keepRatio}
                      shiftHeld={shiftHeld}
                      sectionEl={sectionRefs.current[section.id] ?? null}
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
                        if (
                          lastTapInsideRef.current.id === selectedElement.id &&
                          now - lastTapInsideRef.current.ts < 350
                        ) {
                          lastTapInsideRef.current = { id: "", ts: 0 };
                          onStartEditElement(selectedElement);
                          return;
                        }
                        lastTapInsideRef.current = { id: selectedElement.id, ts: now };

                        // Allow tapping an overlapping higher-z element cleanly
                        if (typeof document !== "undefined") {
                          const hitNodes = document.elementsFromPoint(clientX, clientY);
                          for (const node of hitNodes) {
                            const host = (node as HTMLElement).closest?.(
                              "[data-element-id]"
                            ) as HTMLElement | null;
                            const hitId = host?.getAttribute("data-element-id");
                            if (hitId && hitId !== selectedElement.id) {
                              const other = activeArtboard.elements.find((x) => x.id === hitId);
                              if (other && !other.hidden && other.z > selectedElement.z) {
                                selectElement(section.id, other.id);
                                return;
                              }
                            }
                          }
                        }
                      }}
                      onCommitMove={(x, y, dx, dy) => {
                        const gid = selectedElement.groupId;
                        if (gid) {
                          commit("Move group", (prev) =>
                            updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((cur) =>
                                cur.groupId === gid && !cur.locked
                                  ? { ...cur, x: cur.x + dx, y: cur.y + dy }
                                  : cur
                              ),
                            }))
                          );
                        } else {
                          commit("Move element", (prev) =>
                            updateElementInDoc(
                              prev,
                              section.id,
                              breakpoint,
                              selectedElement.id,
                              (cur) => ({ ...cur, x, y })
                            )
                          );
                        }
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
                        const groupCollapsed = gid
                          ? Boolean(activeArtboard.groups?.[gid]?.collapsed)
                          : false;
                        if (gid && groupCollapsed) {
                          const sx = w / Math.max(1, selectedElement.w);
                          const sy = h / Math.max(1, selectedElement.h);
                          const ox = selectedElement.x;
                          const oy = selectedElement.y;
                          commit("Scale group", (prev) =>
                            updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((cur) => {
                                if (cur.id === selectedElement.id) {
                                  return { ...cur, x, y, w, h };
                                }
                                if (cur.groupId === gid && !cur.locked) {
                                  return {
                                    ...cur,
                                    x: Math.round(x + (cur.x - ox) * sx),
                                    y: Math.round(y + (cur.y - oy) * sy),
                                    w: Math.max(4, Math.round(cur.w * sx)),
                                    h: Math.max(4, Math.round(cur.h * sy)),
                                  };
                                }
                                return cur;
                              }),
                            }))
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
                        const groupCollapsed = gid
                          ? Boolean(activeArtboard.groups?.[gid]?.collapsed)
                          : false;
                        if (gid && groupCollapsed) {
                          const dRot = rotation - (selectedElement.rotation ?? 0);
                          commit("Rotate group", (prev) =>
                            updateArtboardInDoc(prev, section.id, breakpoint, (ab) => ({
                              ...ab,
                              elements: ab.elements.map((cur) =>
                                cur.groupId === gid && !cur.locked
                                  ? {
                                      ...cur,
                                      rotation:
                                        Math.round(((cur.rotation ?? 0) + dRot) * 10) / 10,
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
                      zoom={zoom}
                      artboardWidth={activeArtboard.width}
                      artboardHeight={activeArtboard.height}
                      openOptionsNonce={optionsOpenNonce}
                      onEditText={() => onStartEditElement(selectedElement)}
                      onSplitText={
                        canSplitTextElement(selectedElement)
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
                      onDuplicate={() => {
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
                      onToggleLock={() =>
                        commit("Toggle lock", (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (c) => ({ ...c, locked: !c.locked })
                          )
                        )
                      }
                      onForward={() =>
                        commit("Bring forward", (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (c) => ({ ...c, z: c.z + 1 })
                          )
                        )
                      }
                      onBackward={() =>
                        commit("Send backward", (prev) =>
                          updateElementInDoc(
                            prev,
                            section.id,
                            breakpoint,
                            selectedElement.id,
                            (c) => ({ ...c, z: Math.max(1, c.z - 1) })
                          )
                        )
                      }
                      onAlignCenter={() =>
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
                        )
                      }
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
                      zoom={zoom}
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
                      zoom={zoom}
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

      {/* Interactive Footer Layer Frame */}
      <div
        style={{
          position: "relative",
          zIndex: 20,
          width: "100%",
          maxWidth:
            breakpoint === "mobile"
              ? Math.max(320, Math.round(390 * zoom))
              : 1160,
        }}
      >
        <View className="mb-1 flex-row items-center justify-between px-2 pt-2">
          <Text className="text-[10px] font-black uppercase tracking-wider text-[#F472B6]">
            Footer
          </Text>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onSelectChromeItem?.("footer", null);
            }}
            className="rounded-lg bg-white/90 border border-slate-200 px-2 py-0.5"
          >
            <Text className="text-[10px] font-bold text-slate-700">
              Edit Footer
            </Text>
          </Pressable>
        </View>
        <Footer
          embedded
          chromeOverride={chrome.footer}
          editable
          selectedItemId={selectedChromeItemId}
          onSelectChromeItem={(id) => onSelectChromeItem?.("footer", id)}
        />
      </div>
    </div>
  );
});
