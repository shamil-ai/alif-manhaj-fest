import * as nativewindJsxDev from "nativewind/jsx-dev-runtime";
import { wrapJsxRuntimeFn } from "./sanitizeStyleProps";

const runtime = nativewindJsxDev as Record<string, any>;

export const Fragment = runtime.Fragment;
export const jsx = wrapJsxRuntimeFn(runtime.jsx);
export const jsxs = wrapJsxRuntimeFn(runtime.jsxs);
export const jsxDEV = wrapJsxRuntimeFn(runtime.jsxDEV);
export const createInteropElement = wrapJsxRuntimeFn(runtime.createInteropElement);
export const createElement = wrapJsxRuntimeFn(runtime.createElement);
