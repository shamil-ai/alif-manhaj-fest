import React, { useRef, useState } from "react";
import { Text, View } from "react-native";
import { updateElementInDoc } from "@/components/editor/editorHelpers";
import type { DrawerProps } from "@/components/editor/tools/registry";
import {
  arrayBufferToBase64,
  uploadBinaryAssetToLocalAndGitHub,
} from "@/lib/siteEditor/siteContentSync";
import { DrawerPillButton, DrawerSectionLabel } from "./DrawerPrimitives";

export function FontUploadDrawer({ ctx }: DrawerProps) {
  const el = ctx.selectedElement;
  const sec = ctx.selectedSection;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!el || !sec || el.kind !== "text") return null;

  const handleFile = async (file: File) => {
    if (busy) return;
    if (file.size > 4 * 1024 * 1024) {
      setStatus("Font file must be under 4 MB.");
      return;
    }
    const fontName =
      file.name
        .replace(/\.(woff2|woff|ttf|otf)$/i, "")
        .replace(/[^a-zA-Z0-9 _-]+/g, " ")
        .trim()
        .slice(0, 64) || "Custom Font";
    const extMatch = /\.(woff2|woff|ttf|otf)$/i.exec(file.name);
    const fallbackExt = extMatch ? extMatch[1].toLowerCase() : "woff2";

    setBusy(true);
    setStatus("Uploading & loading font...");
    try {
      const buf = await file.arrayBuffer();
      const face = new FontFace(fontName, buf);
      await face.load();
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);

      const contentBase64 = arrayBufferToBase64(buf);
      const uploaded = await uploadBinaryAssetToLocalAndGitHub({
        filename: file.name,
        fallbackExt,
        contentBase64,
        mime: file.type || `font/${fallbackExt}`,
      });

      ctx.commit(`Use font ${fontName}`, (d) => {
        const prevFonts = Array.isArray(d.customFonts) ? d.customFonts : [];
        const filtered = prevFonts.filter((f) => f.family !== fontName);
        const nextDoc = {
          ...d,
          customFonts: [...filtered, { family: fontName, url: uploaded.publicUrl }],
        };
        return updateElementInDoc(nextDoc, sec.id, ctx.breakpoint, el.id, (cur) =>
          cur.kind === "text"
            ? {
                ...cur,
                props: {
                  ...cur.props,
                  fontFamily: fontName,
                  fontUrl: uploaded.publicUrl,
                },
              }
            : cur
        );
      });
      setStatus(`Loaded ${fontName} (${uploaded.publicUrl})`);
    } catch {
      setStatus("Failed to load font file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="gap-3">
      <DrawerSectionLabel>Custom Font (.woff2, .woff, .ttf, .otf)</DrawerSectionLabel>
      <input
        ref={inputRef}
        type="file"
        accept=".woff2,.woff,.ttf,.otf"
        style={{ display: "none" }}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handleFile(f);
        }}
      />
      <DrawerPillButton
        label={busy ? "Uploading Font..." : "Upload Font File (max 4 MB)"}
        active
        onPress={() => {
          if (!busy) inputRef.current?.click();
        }}
      />
      {status ? (
        <Text className="text-xs font-bold text-[#A1A1AA]">{status}</Text>
      ) : null}
    </View>
  );
}
