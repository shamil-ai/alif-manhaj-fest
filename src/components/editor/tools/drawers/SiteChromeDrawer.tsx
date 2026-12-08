import React, { useState } from "react";
import { View } from "react-native";
import { ChromePanel } from "@/components/editor/ChromePanel";
import type { DrawerProps } from "@/components/editor/tools/registry";
import type { ChromeRegion } from "@/lib/siteEditor/types";

function ChromeDrawerWrapper({ initialRegion }: { initialRegion: ChromeRegion }) {
  const [region, setRegion] = useState<ChromeRegion>(initialRegion);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  return (
    <View className="rounded-xl bg-[#0A0A0A] border border-[#262626] overflow-hidden">
      <ChromePanel
        selectedRegion={region}
        selectedItemId={selectedItemId}
        onSelectRegion={(next) => {
          setRegion(next);
          setSelectedItemId(null);
        }}
        onSelectItem={(next, id) => {
          setRegion(next);
          setSelectedItemId(id);
        }}
      />
    </View>
  );
}

export function NavbarEditorDrawer(_props: DrawerProps) {
  return <ChromeDrawerWrapper initialRegion="navbar" />;
}

export function FooterEditorDrawer(_props: DrawerProps) {
  return <ChromeDrawerWrapper initialRegion="footer" />;
}
