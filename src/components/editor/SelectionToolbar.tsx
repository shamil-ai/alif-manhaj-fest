import React, { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  ArrowDown,
  ArrowUp,
  EyeOff,
  RefreshCw,
  Split,
  Ungroup,
} from "@/components/editor/icons";
import { getEditorIconMeta } from "@/components/editor/editorIcons";
import type { SiteElement } from "@/lib/siteEditor/types";

export function SelectionToolbar({
  element,
  zoom,
  artboardWidth,
  artboardHeight,
  groupBox = null,
  openOptionsNonce = 0,
  onDuplicate,
  onDelete,
  onToggleLock,
  onToggleHidden,
  onEnterGroup,
  onUngroup,
  onForward,
  onBackward,
  onEditText,
  onSplitText,
  onCropImage,
  onReplaceImage,
  onCopyStyle,
  onAlignCenter,
  onMoveNudge,
}: {
  element: SiteElement;
  zoom: number;
  artboardWidth: number;
  artboardHeight: number;
  groupBox?: { x: number; y: number; w: number; h: number; name?: string } | null;
  openOptionsNonce?: number;
  onDuplicate: () => void;
  onDelete: () => void;
  onToggleLock: () => void;
  onToggleHidden?: () => void;
  onEnterGroup?: () => void;
  onUngroup?: () => void;
  onForward: () => void;
  onBackward: () => void;
  onEditText?: () => void;
  onSplitText?: () => void;
  onCropImage?: () => void;
  onReplaceImage?: () => void;
  onCopyStyle?: () => void;
  onAlignCenter: () => void;
  onMoveNudge?: () => void;
}) {
  const EditVec = getEditorIconMeta("action.edit").icon;
  const MoveVec = getEditorIconMeta("align.nudge").icon;
  const DupVec = getEditorIconMeta("el.duplicate").icon;
  const CopyStyleVec = getEditorIconMeta("action.copyStyle").icon;
  const LockVec = getEditorIconMeta("action.lock").icon;
  const UnlockVec = getEditorIconMeta("action.unlock").icon;
  const DelVec = getEditorIconMeta("action.delete").icon;
  const MoreVec = getEditorIconMeta("action.more").icon;
  const CropVec = getEditorIconMeta("img.crop").icon;
  const AlignVec = getEditorIconMeta("el.align").icon;
  const ForwardVec = getEditorIconMeta("el.bringFront").icon;
  const BackwardVec = getEditorIconMeta("el.sendBack").icon;
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    setMoreOpen(false);
  }, [element.id]);

  useEffect(() => {
    if (openOptionsNonce > 0 && !element.locked) {
      setMoreOpen(true);
    }
  }, [openOptionsNonce, element.locked]);

  const boxX = groupBox ? groupBox.x : element.x;
  const boxY = groupBox ? groupBox.y : element.y;
  const boxW = groupBox ? groupBox.w : element.w;
  const boxH = groupBox ? groupBox.h : element.h;

  const topPx = boxY * zoom;
  const bottomPx = (boxY + boxH) * zoom;
  const centerX = (boxX + boxW / 2) * zoom;
  const maxWidthPx = Math.max(200, artboardWidth * zoom);

  const estToolbarW = element.locked ? 124 : Math.min(260, maxWidthPx - 8);
  const clampedLeft = Math.min(
    Math.max(4, centerX - estToolbarW / 2),
    Math.max(4, maxWidthPx - estToolbarW - 4)
  );
  const belowTop = bottomPx + 10;
  const maxTop = Math.max(4, artboardHeight * zoom - 48);
  const resolvedTop = element.locked
    ? Math.min(maxTop, belowTop)
    : topPx < 64
    ? Math.min(maxTop, belowTop)
    : Math.max(4, topPx - 52);

  const pillStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0A0A0A",
    border: "1px solid #333333",
    borderRadius: 999,
    padding: "3px 6px",
    gap: 2,
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.65)",
  };

  if (element.locked) {
    return (
      <div
        style={{ position: "absolute", left: clampedLeft, top: resolvedTop, zIndex: 98 }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div style={pillStyle}>
          <Pressable onPress={onDuplicate} accessibilityLabel="Duplicate locked element" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <DupVec size={16} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={onToggleLock} accessibilityLabel="Unlock element" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <LockVec size={16} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={onDelete} accessibilityLabel="Delete locked element" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <DelVec size={16} color="#FFFFFF" />
          </Pressable>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ position: "absolute", left: clampedLeft, top: resolvedTop, zIndex: 95 }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div style={pillStyle}>
        {groupBox && onEnterGroup ? (
          <Pressable onPress={onEnterGroup} accessibilityLabel="Edit group children" className="px-2.5 h-9 flex-row items-center gap-1 rounded-full active:opacity-70">
            <EditVec size={15} color="#FFFFFF" />
            <Text className="text-[11px] font-bold text-white">Edit</Text>
          </Pressable>
        ) : element.kind === "text" && onEditText ? (
          <Pressable onPress={onEditText} accessibilityLabel="Edit text" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <EditVec size={16} color="#FFFFFF" />
          </Pressable>
        ) : null}
        {!groupBox && element.kind === "image" && onCropImage && (
          <Pressable onPress={onCropImage} accessibilityLabel="Crop image" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <CropVec size={16} color="#FFFFFF" />
          </Pressable>
        )}
        {onUngroup && element.groupId && (
          <Pressable onPress={onUngroup} accessibilityLabel="Ungroup" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <Ungroup size={15} color="#FFFFFF" />
          </Pressable>
        )}
        {onMoveNudge && (
          <Pressable onPress={onMoveNudge} accessibilityLabel="Move and nudge element" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <MoveVec size={16} color="#FFFFFF" />
          </Pressable>
        )}
        <Pressable onPress={onDuplicate} accessibilityLabel="Duplicate" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
          <DupVec size={16} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={onToggleLock} accessibilityLabel="Lock" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
          <UnlockVec size={16} color="#FFFFFF" />
        </Pressable>
        {onToggleHidden && (
          <Pressable onPress={onToggleHidden} accessibilityLabel="Hide layer" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
            <EyeOff size={15} color="#FFFFFF" />
          </Pressable>
        )}
        <Pressable onPress={onDelete} accessibilityLabel="Delete" className="w-9 h-9 items-center justify-center rounded-full active:opacity-70">
          <DelVec size={16} color="#FFFFFF" />
        </Pressable>
        <Pressable onPress={() => setMoreOpen((v) => !v)} accessibilityLabel="More actions" className="w-8 h-9 items-center justify-center rounded-full active:opacity-70">
          <MoreVec size={16} color="#FFFFFF" />
        </Pressable>
      </div>

      {moreOpen && (
        <View className="mt-1.5 rounded-2xl border border-[#333333] bg-[#0A0A0A] p-1.5 shadow-2xl gap-1 min-w-[160px]">
          {onCopyStyle && (
            <Pressable onPress={() => { setMoreOpen(false); onCopyStyle(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
              <CopyStyleVec size={14} color="#FFFFFF" />
              <Text className="text-xs font-semibold text-white">Copy Style</Text>
            </Pressable>
          )}
          {element.kind === "text" && onSplitText && (
            <Pressable onPress={() => { setMoreOpen(false); onSplitText(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
              <Split size={14} color="#FFFFFF" />
              <Text className="text-xs font-semibold text-white">Split Text</Text>
            </Pressable>
          )}
          {element.kind === "image" && onReplaceImage && (
            <Pressable onPress={() => { setMoreOpen(false); onReplaceImage(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
              <RefreshCw size={14} color="#FFFFFF" />
              <Text className="text-xs font-semibold text-white">Replace Image</Text>
            </Pressable>
          )}
          <Pressable onPress={() => { setMoreOpen(false); onForward(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
            <ForwardVec size={14} color="#FFFFFF" />
            <Text className="text-xs font-semibold text-white">Bring Forward</Text>
          </Pressable>
          <Pressable onPress={() => { setMoreOpen(false); onBackward(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
            <BackwardVec size={14} color="#FFFFFF" />
            <Text className="text-xs font-semibold text-white">Send Backward</Text>
          </Pressable>
          {onUngroup && element.groupId && (
            <Pressable onPress={() => { setMoreOpen(false); onUngroup(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
              <Ungroup size={14} color="#FFFFFF" />
              <Text className="text-xs font-semibold text-white">Ungroup</Text>
            </Pressable>
          )}
          <Pressable onPress={() => { setMoreOpen(false); onAlignCenter(); }} className="min-h-[36px] px-3 flex-row items-center gap-2 rounded-xl bg-[#121212]">
            <AlignVec size={14} color="#FFFFFF" />
            <Text className="text-xs font-semibold text-white">Center Page</Text>
          </Pressable>
        </View>
      )}
    </div>
  );
}
