/**
 * Sanitizes `props.style` before it reaches React DOM host elements.
 * - Flattens array (or nested array) styles into a single plain style object,
 *   extracting any NativeWind `$$css` class names into `className`.
 * - Parses CSS string styles into a camelCase React style object.
 */

function parseCssString(cssText: string): Record<string, string> {
  const result: Record<string, string> = {};
  const declarations = cssText.split(";");
  for (const decl of declarations) {
    const colonIdx = decl.indexOf(":");
    if (colonIdx === -1) continue;
    const rawProp = decl.slice(0, colonIdx).trim();
    const rawVal = decl.slice(colonIdx + 1).trim();
    if (!rawProp || !rawVal) continue;
    const prop = rawProp.startsWith("--")
      ? rawProp
      : rawProp.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
    result[prop] = rawVal;
  }
  return result;
}

function extractCssInteropClasses(
  obj: Record<string, unknown>,
  extraClasses: string[]
): void {
  for (const [k, v] of Object.entries(obj)) {
    if (k !== "$$css" && k !== "$$css$localize" && typeof v === "string" && v) {
      extraClasses.push(v);
    }
  }
}

function collectStyleEntry(
  entry: unknown,
  merged: Record<string, unknown>,
  extraClasses: string[]
): void {
  if (!entry) return;
  if (Array.isArray(entry)) {
    for (const item of entry) {
      collectStyleEntry(item, merged, extraClasses);
    }
    return;
  }
  if (typeof entry === "string") {
    Object.assign(merged, parseCssString(entry));
    return;
  }
  if (typeof entry === "object") {
    const obj = entry as Record<string, unknown>;
    if (obj.$$css === true) {
      extractCssInteropClasses(obj, extraClasses);
      return;
    }
    Object.assign(merged, obj);
  }
}

function appendClasses(
  existing: unknown,
  extraClasses: string[]
): string | undefined {
  if (extraClasses.length === 0) {
    return typeof existing === "string" ? existing : undefined;
  }
  const joined = extraClasses.join(" ");
  return typeof existing === "string" && existing ? `${existing} ${joined}` : joined;
}

export function sanitizeStyleProps<T extends Record<string, any> | null | undefined>(
  type: unknown,
  props: T
): T {
  if (typeof type !== "string" || !props || props.style == null) {
    return props;
  }

  const { style } = props;
  if (Array.isArray(style)) {
    const merged: Record<string, unknown> = {};
    const extraClasses: string[] = [];
    collectStyleEntry(style, merged, extraClasses);

    const nextProps: Record<string, any> = { ...props, style: merged };
    const nextClassName = appendClasses(props.className, extraClasses);
    if (nextClassName !== undefined) {
      nextProps.className = nextClassName;
    }
    return nextProps as T;
  }

  if (typeof style === "string") {
    return { ...props, style: parseCssString(style) } as T;
  }

  if (typeof style === "object" && (style as Record<string, unknown>).$$css === true) {
    const extraClasses: string[] = [];
    extractCssInteropClasses(style as Record<string, unknown>, extraClasses);
    const nextProps: Record<string, any> = { ...props };
    delete nextProps.style;
    const nextClassName = appendClasses(props.className, extraClasses);
    if (nextClassName !== undefined) {
      nextProps.className = nextClassName;
    }
    return nextProps as T;
  }

  return props;
}

export function wrapJsxRuntimeFn<F extends (...args: any[]) => any>(fn: F): F {
  if (typeof fn !== "function") return fn;
  return ((type: any, props: any, ...rest: any[]) =>
    fn(type, sanitizeStyleProps(type, props), ...rest)) as F;
}
