import * as nativewindJsx from "nativewind/jsx-runtime";
import { wrapJsxRuntimeFn } from "./sanitizeStyleProps";

const runtime = nativewindJsx as Record<string, any>;

export const Fragment = runtime.Fragment;
export const jsx = wrapJsxRuntimeFn(runtime.jsx);
export const jsxs = wrapJsxRuntimeFn(runtime.jsxs);
export const jsxDEV = wrapJsxRuntimeFn(runtime.jsxDEV);
export const createInteropElement = wrapJsxRuntimeFn(runtime.createInteropElement);
export const createElement = wrapJsxRuntimeFn(runtime.createElement);
