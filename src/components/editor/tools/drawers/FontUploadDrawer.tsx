import React, { useRef, useState } from "react";
import { Text, View } from "react-native";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import { DrawerPillButton, DrawerSectionLabel } from "./DrawerPrimitives";

export function FontUploadDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  if (!el || !sec || el.kind !== "text") return null;

  const handleFile = async (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      setStatus("Font file must be under 2 MB.");
      return;
    }
    const fontName = file.name.replace(/\.(ttf|otf|woff2)$/i, "");
    try {
      const buf = await file.arrayBuffer();
      const face = new FontFace(fontName, buf);
      await face.load();
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
      ctx.commit(`Use font ${fontName}`, (d) =>
        updateElementInDoc(d, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "text"
            ? { ...cur, props: { ...cur.props, fontFamily: fontName } }
            : cur
        )
      );
      setStatus(`Loaded ${fontName}`);
    } catch {
      setStatus("Failed to load font file.");
    }
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Custom Font (.ttf, .otf, .woff2)</DrawerSectionLabel>
      <input
        ref={inputRef}
        type="file"
        accept=".ttf,.otf,.woff2"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handleFile(f);
        }}
      />
      <DrawerPillButton
        label="Upload Font File (max 2 MB)"
        active
        onPress={() => inputRef.current?.click()}
      />
      {status ? (
        <Text className="text-xs font-bold text-[#9AA3B2]">{status}</Text>
      ) : null}
    </View>
  );
}
