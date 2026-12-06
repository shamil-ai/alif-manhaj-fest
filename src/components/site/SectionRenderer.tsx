import React from "react";
import { Platform, View, type ViewStyle } from "react-native";
import { HOME_SECTION_REGISTRY } from "@/components/home/sections/registry";
import { ArtboardView } from "@/components/site/ArtboardView";
import type { SiteSection } from "@/lib/siteEditor/types";

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Isolates section rendering failures so one broken section never blanks the page.
 */
export class SectionErrorBoundary extends React.Component<
  { sectionId: string; children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error(
      `[SectionErrorBoundary] Section "${this.props.sectionId}" failed to render:`,
      error
    );
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

/**
 * Renders a single SiteSection (either a built-in registry component or an ArtboardView).
 */
export const SectionRenderer = React.memo(function SectionRenderer({
  section,
}: {
  section: SiteSection;
}) {
  if (!section.visible) return null;

  const wrapWithContain = (node: React.ReactNode) =>
    Platform.OS === "web" ? (
      <View
        style={
          {
            contain: "layout style paint",
            contentVisibility: "auto",
          } as unknown as ViewStyle
        }
      >
        {node}
      </View>
    ) : (
      node
    );

  if (section.kind === "builtin") {
    const BuiltinComponent = section.builtinType
      ? HOME_SECTION_REGISTRY[section.builtinType]
      : undefined;
    if (!BuiltinComponent) {
      console.error(
        `[SectionRenderer] Unknown builtinType "${String(section.builtinType)}" for section "${section.id}"`
      );
      return null;
    }
    return wrapWithContain(<BuiltinComponent />);
  }

  if (section.kind === "artboard" && section.artboards) {
    return wrapWithContain(
      <ArtboardView artboards={section.artboards} mode="live" sectionId={section.id} />
    );
  }

  return null;
});
