import React from "react";
import { sanitizeStyleProps } from "./sanitizeStyleProps";

type PatchedCreateElement = typeof React.createElement & {
  __styleSanitized?: boolean;
};

const originalCreateElement = React.createElement as PatchedCreateElement;

if (!originalCreateElement.__styleSanitized) {
  const patchedCreateElement = function (
    type: Parameters<typeof React.createElement>[0],
    props: Parameters<typeof React.createElement>[1],
    ...children: unknown[]
  ) {
    return originalCreateElement.call(
      React,
      type,
      sanitizeStyleProps(
        type,
        props as Record<string, unknown> | null | undefined
      ) as typeof props,
      ...(children as [])
    );
  } as PatchedCreateElement;

  patchedCreateElement.__styleSanitized = true;
  React.createElement = patchedCreateElement;
}
