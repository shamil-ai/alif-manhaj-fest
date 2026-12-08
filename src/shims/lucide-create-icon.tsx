import React, { forwardRef } from "react";

type IconNode = ReadonlyArray<readonly [string, Record<string, any>]>;

export interface LucideIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
}

/**
 * Lightweight web-native SVG icon factory for `lucide-react-native` subpath imports.
 * Renders crisp inline `<svg>` DOM elements with uniform strokeWidth (1.75) without
 * routing through `react-native-svg` WebShape wrappers.
 */
export default function createLucideIcon(iconName: string, iconNode: IconNode) {
  const Component = forwardRef<SVGSVGElement, LucideIconProps>(
    (
      {
        color = "currentColor",
        size = 18,
        strokeWidth = 1.75,
        absoluteStrokeWidth,
        children,
        className,
        style,
        ...rest
      },
      ref
    ) => {
      const numericSize = Number(size) || 18;
      const computedStrokeWidth = absoluteStrokeWidth
        ? (Number(strokeWidth) * 24) / numericSize
        : strokeWidth;

      return (
        <svg
          ref={ref}
          xmlns="http://www.w3.org/2000/svg"
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={color}
          strokeWidth={computedStrokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          style={{
            flexShrink: 0,
            display: "inline-block",
            ...(style && typeof style === "object" && !Array.isArray(style)
              ? style
              : {}),
          }}
          {...rest}
        >
          {iconNode.map(([tag, attrs], idx) =>
            React.createElement(tag, { key: attrs?.key ?? idx, ...attrs })
          )}
          {children}
        </svg>
      );
    }
  );
  Component.displayName = iconName;
  return Component;
}
