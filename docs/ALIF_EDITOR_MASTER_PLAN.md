# ALIF PAGE EDITOR — MASTER BUILD PLAN
Single source of truth for building the Alif visual page editor (Canva-style pages and layers, PixelLab-style text / shape / texture tools, Lightroom-style adjustments, Photoshop-style blending, PhotoRoom-style smart blending) inside `my-fest-platform`.

> Owner note (ഉടമയ്ക്ക്): ഈ ഫയൽ പ്രോജക്ടിന്റെ `docs/` ഫോൾഡറിൽ ഇടുക. ഓരോ തവണയും Antigravity-യോട് "ഈ ഫയൽ വായിച്ച് Phase N മാത്രം ചെയ്യുക" എന്ന് പറഞ്ഞാൽ മതി. ഒരു ഘട്ടം കഴിഞ്ഞാൽ ഏജന്റ് നിർത്തും, റിപ്പോർട്ട് തരും. അത് പരിശോധിച്ച ശേഷം അടുത്ത ഘട്ടം.

---------------------------------------------------------------------------------------------------

## 0. HOW TO USE THIS FILE (for the coding agent)

Kickoff prompt the owner will use:

```
Read docs/ALIF_EDITOR_MASTER_PLAN.md completely (sections 0 to 3 and the phase list).
Then execute ONLY Phase <N>. Start with its AUDIT step and show me the audit first.
Implement only what is missing or broken; never rewrite working code.
When finished: run the checks, tick the phase in the status board, report in the format of section 1.15, and STOP.
Do not start the next phase.
```

Phase protocol (applies to every phase):
1. AUDIT FIRST: compare the current code with the phase requirements. List what already exists, what is missing, what is broken (with root cause: file and function). If a phase was already built with an older, weaker prompt, treat this phase as a hardening pass: fix gaps, keep what works.
2. IMPLEMENT: smallest correct change, in the order of the numbered requirements. Commit after each numbered requirement.
3. VERIFY: run every check in the phase's DONE WHEN list.
4. REPORT and STOP.

## 1. GLOBAL RULES (apply to EVERY phase)

1.1 Stack (do not change): Expo Router (web export, `npm run build:web`), React Native Web, NativeWind, TypeScript (`npm run typecheck`), Supabase (Postgres, RLS, Storage, Realtime), Zustand, React Query. The editor is web-only DOM code, lazy-loaded behind the `/editor` route. No Firebase. No rewrite of existing code. The ONLY new dependency allowed in the whole plan is `react-moveable` (Phase 4). Anything else must be proposed in the report first and wait for approval.

1.2 Geometry: all element geometry is in PIXELS in artboard space (mobile artboard 390 wide, desktop artboard 1280 wide). The artboard is scaled as a whole to the viewport. Never store element geometry as percentages. x, y, w, h are whole pixels; rotation has 0.1 degree resolution. x, y, w, h describe the UNROTATED box; rotation is about its centre.

1.3 One mutation path: every document change goes through `commit(label, producer)` in `useEditorStore` (immutable updates, no immer). Drags, resizes and rotations update DOM styles during the gesture and call `commit()` once at the end.

1.4 One renderer: `ArtboardView` has `mode: 'live' | 'edit'` and is the ONLY code that draws artboards. Every visual feature must render identically in both modes. Shared helpers live in `src/components/site/fx/` and `src/lib/siteEditor/`.

1.5 Security (non-negotiable):
- No HTML strings, no `dangerouslySetInnerHTML`, no `contentEditable`, no user text inside style strings, no user-provided SVG, no user-provided `url()`.
- All element props go through `sanitizeElementProps(kind, props)`: whitelist keys, clamp numbers, regex-check colours (`#rgb`, `#rrggbb`, `rgb()`, `rgba()`), regex-check storage paths (`^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|png|jpe?g|avif)$`), allow only built-in ids from registries.
- Links: internal paths starting with `/`, `https:`, `mailto:`, `tel:` only.
- SVG filter ids and CSS class names are generated from a hash of validated parameters, never from user strings.
- Database writes only through the admin RPCs from Phase 2. Never run SQL against a real database: write migration files and tell the owner how to apply them.
- No external CDN, font or API request from the public page or the editor.

1.6 Performance:
- Public page with no effects must cost nothing extra.
- `will-change` only on the element being manipulated, removed afterwards.
- CSS filters, SVG filters, backdrop effects and blend modes are applied to ONE wrapper per element, never nested.
- Each effect has a weight (blur 3, svg filter 2, blend 1, reflection 3, 3D 2, emboss 3, noise 2, curve 2, texture 1, shadow 1). Show a soft warning in the editor when one page exceeds 40 total weight or one element exceeds 10. Never block.
- Memoise sections and elements by their own props; changing one element must not re-render the others.
- Check at 4x CPU throttling on a 1280 x 4000 artboard with 100 elements: median drag frame under 32 ms.

1.7 Compatibility: target current Chrome (Android and desktop), Edge, Firefox, Safari. When a feature is not universal, use `@supports` / feature detection and a fallback, or hide the control and say so in the report. Never ship a control that silently does nothing.

1.8 Touch and accessibility: targets at least 44px on coarse pointers, `aria-label` on every icon-only button, visible focus rings, contrast at least 4.5:1 in editor chrome, respect `prefers-reduced-motion`.

1.9 Git: branch per phase `editor/phase-NN-<name>`. Commit after each numbered requirement. Never create backup folders inside the project (tsc picks them up); put backups outside the project directory.

1.10 TypeScript: `npm run typecheck` must pass with zero errors. Do not add `// @ts-expect-error` unless tsc needs it; remove unused ones (error TS2578). No `any` without a one-line reason.

1.11 DO NOT TOUCH (every phase): existing migrations (add new numbered files only), judge / team / candidate portals, the poster generator, the curtain script, auth, other public pages (except where a phase says so).

1.12 Public safety: with no published document the public pages must look exactly as before. A broken or hostile document must be rejected or sanitised and the page must still render.

1.13 Documentation: update `docs/site-editor.md` in every phase (new props, ranges, behaviours, limits).

1.14 Editor chrome theme (dark, editor UI only, never the public page):
`bg #0F1115`, `panel #181B22`, `border #262B36`, `text #E5E7EB`, `muted #9CA3AF`, `accent #3B82F6`, `danger #EF4444`, `success #22C55E`. Define once in `src/components/editor/theme.ts`.

1.15 Report format (end of every phase): (a) audit result, (b) files created and changed, (c) the DONE WHEN list with pass or fail for each line, (d) anything dropped, approximated or unsure, (e) the exact SQL files to apply and the order, if any, (f) the next phase number.

1.16 Recommended Antigravity setting (owner): Gemini 4 Hydrogen at High for every phase. Use Neon, Carbon or Orchestrator for Phases 2, 7, 13 and 17 if available. Medium only for small fixes.

## 1B. STATUS BOARD (the agent ticks a phase when its DONE WHEN list passes)

| Phase | Name | Done |
|---|---|---|
| 1 | Home page into section components | [x] |
| 2 | Database and API | [x] |
| 3 | Public renderer (artboards) | [x] |
| 4 | Editor shell: pages, background layer, canvas, layers | [x] |
| 5 | Content editing: text, images, shapes, smart elements | [x] |
| 6 | Convert built-in sections to editable | [x] |
| 7 | History, autosave, publish, versions, unpublish | [x] |
| 8 | Pro workspace UI: tabs, toolbars, drawers | [x] |
| 9 | Blend modes and PhotoRoom smart blending | [x] |
| 10 | Shapes pro, texture, relative position, mask, stroke | [x] |
| 11 | Text pro, part 1 | [x] |
| 12 | Text pro, part 2 (effects) | [x] |
| 13 | Adjust: Lightroom tools | [x] |
| 14 | Canva completeness | [x] |
| 15 | Stickers, arrow, draw, bezier | [x] |
| 16 | Image tools: eraser, erase colour, crop presets | [x] |
| 17 | Extended Photoshop blend modes (bake) | [x] |
| 18 | Custom font upload | [x] |
| 19 | Touch, performance and accessibility polish | [ ] |
| 20 | Final QA and release | [ ] |

---------------------------------------------------------------------------------------------------

## 2. DOCUMENT SCHEMA (final reference; types live in `src/lib/siteEditor/types.ts`)

All of these must be mirrored by `validateSiteDocument` and `sanitizeElementProps`. Unknown keys are dropped. Old documents stay valid through `normalizeDocument()` applied on load.

```ts
type BlendMode = 'normal'|'multiply'|'screen'|'overlay'|'darken'|'lighten'|'color-dodge'|'color-burn'
  |'hard-light'|'soft-light'|'difference'|'exclusion'|'hue'|'saturation'|'color'|'luminosity';
type ImageRef = { assetId?: string; path?: string; builtinId?: string };   // exactly one is set

interface SiteDocument { schema: 1; pageBackground?: Background; sections: SiteSection[] }   // max 40 sections

interface SiteSection {
  id: string; name: string; visible: boolean;
  kind: 'builtin' | 'artboard';
  builtinType?: HomeSectionType;               // kind 'builtin'
  origin?: { builtinType: HomeSectionType };   // set when converted, enables "Reset to built-in"
  artboards?: { mobile: Artboard; desktop?: Artboard };   // kind 'artboard'
}

interface Artboard {
  width: 390 | 1280; height: number;           // 100..6000
  background: Background;
  guides?: { v: number[]; h: number[] };       // user guides in px, max 20 each
  elements: SiteElement[];                     // max 300
}

interface Background {
  type: 'solid'|'linear'|'radial'|'image'|'transparent';
  color?: string;
  gradient?: { stops: { color: string; at: number }[]; angle: number };   // 2..6 stops, at 0..100, angle 0..360
  image?: ImageRef & { fit: 'cover'|'contain'; focus: { x: number; y: number }; zoom: number };  // NO 'fill'/'stretch'
  overlay?: { color: string; opacity: number };
  fx?: { adjust?: Adjust; blend?: { mode: BlendMode } };
}

interface SiteElement {
  id: string; name: string;
  kind: 'text'|'image'|'shape'|'path'|'draw'|'sticker'|'smart';
  x: number; y: number; w: number; h: number;     // px, whole numbers
  rotation: number;                               // -360..360, 0.1 steps
  opacity: number;                                // 0..1
  z: number;                                      // normalised 1..N on every commit
  locked: boolean; hidden: boolean;
  groupId?: string;
  link?: { href: string; newTab?: boolean };
  anim?: { type: 'none'|'fade'|'slide-up'|'slide-left'|'slide-right'|'zoom'; delay: number; duration: number; once: boolean };
  props: Record<string, unknown>;                 // per-kind whitelist (see phases)
  fx?: Fx;
}

interface Fx {
  blend?: { mode: BlendMode };                    // element opacity doubles as "blend opacity"
  adjust?: Adjust;
  texture?: { source: ImageRef; maintainRatio: boolean; scale: number /*10..400*/; offset: { x: number; y: number } };
  effects?: Effects;
  mask?: { kind: 'shape'; shape: 'circle'|'rounded'|'triangle'|'star'|'heart'|'hexagon'|'diamond' }
       | { kind: 'polygon'; points: { x: number; y: number }[] /*0..100, 3..24 points*/ };
  original?: ImageRef;                            // kept by eraser / chroma-key / bake so "Restore original" works
}

interface Adjust {
  exposure: number; brightness: number; contrast: number;            // -100..100
  highlights: number; shadows: number; whites: number; blacks: number; // -100..100
  hue: number;                                                       // -180..180
  saturation: number; vibrance: number;                              // -100..100
  temperature: number; tint: number;                                 // -100..100
  clarity: number; sharpen: number;                                  // 0..100
  curve?: { master: Pt[]; r?: Pt[]; g?: Pt[]; b?: Pt[] };            // Pt = {x:0..255,y:0..255}, 2..12 points, x ascending
  blur?: { mode: 'gaussian'|'radial'|'linear'; amount: number /*0..40px*/; focusSize: number /*0..100*/;
           feather: number /*0..100*/; invert: boolean; center: { x: number; y: number } /*0..100*/; angle: number /*0..360*/ };
  vignette?: { amount: number; feather: number; color: string; alpha: number };
  noise?: { amount: number; alpha: number; roughness: number };
  stripes?: { opacity: number; repeat: number /*2..60*/; angle: number; color: string };
}

interface Effects {
  stroke?: { enabled: boolean; width: number /*0..40*/; color: string; gradient?: Gradient; opacity: number };
  shadow?: { enabled: boolean; x: number; y: number; blur: number; color: string; opacity: number };
  innerShadow?: { enabled: boolean; x: number; y: number; blur: number; color: string };
  emboss?: { enabled: boolean; angle: number /*0..360*/; intensity: number; ambient: number; specular: number; bevel: number };
  reflection?: { enabled: boolean; offset: number; opacity: number; fade: number };
  rotate3d?: { x: number; y: number; perspective: number /*200..2000*/ };           // degrees -80..80
  perspective?: { tl: Pt; tr: Pt; br: Pt; bl: Pt };                                 // corner offsets in px, -300..300
  extrude?: { enabled: boolean; depth: number /*0..60*/; darken: number /*0..100*/; mode: 'straight'|'oblique'|'perspective'; rx: number; ry: number; rz: number };
  floorShadow?: { enabled: boolean; opacity: number; blur: number; expand: number };
  glow?: { enabled: boolean; color: string; blur: number; opacity: number };
  blurRadius?: number;                                                              // shapes: 0..40
  edgeFeather?: number;                                                             // 0..50 px
  colorMatch?: { enabled: boolean; intensity: number /*0..100*/; sampled?: string /*#rrggbb stored at edit time*/ };
  contactShadow?: { enabled: boolean; distance: number; softness: number; opacity: number; angle: number };
  rimLight?: { enabled: boolean; color: string; size: number; opacity: number; angle: number };
}
type Gradient = { stops: { color: string; at: number }[]; angle: number; kind: 'linear'|'radial' };
type Pt = { x: number; y: number };
```

Per-kind `props` (whitelisted):
- text: `text, fontFamily (allow-list), fontSize 6..400, fontWeight, italic, underline, uppercase, align, valign, lineHeight 0.8..3, letterSpacing -5..40, wordSpacing -10..60, color | gradient, tag h1|h2|h3|p, overflow, autoHeight, padL, padR, highlight {color|gradient, padL, padR, padT, padB, radius}, curve -100..100`.
- image: `source: ImageRef, alt, decorative, fit cover|contain, focus {x,y}, zoom 1..5, radius 0..1000, flipX, flipY, lockRatio (default true), shadow preset`.
- shape: `shape: rect|rounded|circle|triangle|star|polygon|heart|bubble, sides 3..12, radius 0..50 (%), fill: color | Gradient | texture, stroke {width 0..100, color|gradient, opacity}`.
- path: `points[] with handles, closed, fill, stroke`; draw: `strokes[] {points, size, color, dashed, glow}`; sticker: `stickerId (built-in registry), color`.
- smart: `type: cta-button|stat-counter|countdown-unit|live-status|event-date|event-venue|marquee|festival-badge` plus per-type props.

## 3. FEATURE COVERAGE MATRIX (nothing the owner asked for may be missing)

| Source | Feature | Phase |
|---|---|---|
| Alif fixes | No fixed hero, full-page blocks, add/duplicate/delete/reorder pages | 4, 6 |
| Alif fixes | Isolated background layer at z 0, never blocks clicks, never stretches | 4 |
| Alif fixes | Layers: All / Overlapping, drag reorder, lock, hide, select-through | 4 |
| Alif fixes | Image: ratio lock, in-place replace, non-destructive crop | 5 |
| Canva | Drag, resize, rotate, exact X/Y/W/H, snapping, guides, zoom, grid | 4 |
| Canva | Text, images, shapes, uploads, gallery, links | 5 |
| Canva | Undo/redo, autosave, publish, version history | 7 |
| Canva | Elements / Text / Uploads / Gallery tabs, templates | 8, 14 |
| Canva | Multi-select, group, align, distribute, rulers, copy style, flip, animations | 14 |
| PixelLab | Add text, quotes, edit, delete, copy, to front/back, position nudge, relative position | 5, 8, 10 |
| PixelLab | Size, padding, colour, gradient, texture (maintain ratio, scale), opacity, rotate, mask | 10, 11 |
| PixelLab | Font, style, curve, background box, align, spacing, line spacing | 11 |
| PixelLab | Stroke, shadow, inner shadow, emboss, perspective, 3D rotate, 3D text, 3D shadow, reflection | 12 |
| PixelLab | Shapes (all), border radius, stroke, blur radius | 10 |
| PixelLab | Stickers, draw, bezier, arrow | 15 |
| PixelLab | Import, replace, crop presets, circle crop, flip, rotate 90, eraser, erase colour | 5, 16 |
| PixelLab | Custom font upload | 18 |
| Lightroom | Tone curve (RGB, R, G, B), light, colour, temperature, tint | 13 |
| Lightroom | Vignette, noise, stripes, clarity, sharpen, manual blur (gaussian, radial, linear) | 13 |
| Photoshop | 16 native blend modes in 5 groups with live preview | 9 |
| Photoshop | Extended modes (dissolve, linear burn/dodge, darker/lighter colour, vivid/linear/pin light, hard mix, subtract, divide) | 17 |
| PhotoRoom | Edge feather, colour match, contact shadow, rim light | 9 |

---------------------------------------------------------------------------------------------------

# PHASES

---------------------------------------------------------------------------------------------------
## PHASE 1 — Home page into section components
Goal: split `app/(public)/index.tsx` into reusable section components with ZERO visual or behavioural change.
Branch: `editor/phase-01-sections`.

AUDIT: read `app/(public)/index.tsx` and `src/components/home/*`. Save "before" screenshots of `/` at 360, 390, 430, 768, 1280 px (full page).

REQUIREMENTS
1. Create `src/components/home/sections/`, one component per visual block, in the order currently shown (hero, marquee ribbons, countdown, stats, story, plus a component for every other block such as live scoreboard, schedule and event highlights, results / downloads / gallery hub). Use only blocks that exist today.
2. `src/components/home/sections/registry.ts` exports `HomeSectionType`, `HomeSectionConfig { id, type, visible, props? }`, `HOME_SECTION_REGISTRY: Record<HomeSectionType, ComponentType<any>>` and `DEFAULT_HOME_SECTIONS` (current order, all visible).
3. Shared data (festival config, Supabase realtime snapshot, countdown target, stats) is fetched ONCE in the page and shared through `HomeDataContext` (`src/components/home/HomeDataContext.tsx`). Sections never fetch. Keep realtime wiring exactly as is.
4. `app/(public)/index.tsx` becomes thin: provides the context, maps `DEFAULT_HOME_SECTIONS`, skips `visible=false`, renders through the registry inside a `View` with the testID `home-section-<id>`. Keep ScrollView, background artwork, navbar and footer.
5. Move constants (HERO_TEAMS, STORY_TEAMS, stats fallbacks) next to the section using them; delete anything that becomes unused.
6. Keep IntersectionObserver gating of the countdown, AnimatedCounter, curtain transition, routes and handlers.

DONE WHEN: typecheck and build:web pass; `/` identical to the "before" screenshots at all five widths (list every difference, even 1px); every section has its testID.

---------------------------------------------------------------------------------------------------
## PHASE 2 — Database and API
Goal: storage and RPC layer for editable pages. NO UI. Do not run SQL anywhere.
Branch: `editor/phase-02-db`.

AUDIT: read `supabase/migrations/001..009` (tenants, RLS helpers `is_tenant_admin`, `is_tenant_stage_ops`, `current_user_role`, `has_tenant_admin`, storage policies in the gallery bucket migration, SECURITY DEFINER RPC style, `get_public_snapshot`, `bump_tenant_snapshot_revision`) and `src/lib/api/adminApi.ts`, `publicApi.ts`. Follow their conventions exactly.

REQUIREMENTS
1. Migration `supabase/migrations/010_site_editor.sql` (next free number), idempotent:
   - `site_pages(id, tenant_id, slug, title, published_version_id, created_at, updated_at)` unique(tenant_id, slug).
   - `site_page_versions(id, page_id, tenant_id, version_no, status draft|published|archived, document jsonb, note, created_by, created_at)` unique(page_id, version_no); partial unique index: one `draft` per page; checks: `jsonb_typeof(document)='object'`, `(document->>'schema')='1'`, `octet_length(document::text) <= 1048576`.
   - `site_assets(id, tenant_id, storage_path, kind text default 'image' check in ('image','font'), mime, bytes, width, height, alt, created_by, created_at)`.
   - FK `site_pages.published_version_id`. Seed a `home` page per existing tenant with no version (the app falls back to code defaults).
   - RLS on all three: only `is_tenant_admin(tenant_id)` can select/insert/update/delete. No direct anon access.
   - Storage: public bucket `site-assets` (5 MB limit; image/webp, png, jpeg, avif; NO svg); fonts are added in Phase 18. Policies: public read; write only for `is_tenant_admin` of the tenant id in the FIRST path folder (`<tenant_id>/<uuid>.<ext>`), mirroring the gallery bucket policies.
   - RPCs (SECURITY DEFINER, `set search_path = public`, auth checked inside, revoke from public, explicit grants): `get_public_site_page(p_tenant_id, p_slug)` (anon + authenticated, returns only the published document or null), `admin_get_site_draft(p_page_id)` (creates a draft from the published document or an empty one), `admin_save_site_draft(p_page_id, p_document, p_expected_version_id)` (optimistic lock, raises `DRAFT_CONFLICT`), `admin_publish_site_draft(p_page_id, p_note)` (new published version, archives the previous, keeps newest 50, logs to `system_events`, calls `bump_tenant_snapshot_revision` the way other admin writes do), `admin_restore_site_version(p_version_id)`, `admin_delete_site_asset(p_asset_id)` (refuses when the asset id appears in draft or published document).
2. Types `src/lib/siteEditor/types.ts` (section 2 of this file), `validate.ts` (`validateSiteDocument`, hand-written; reject unknown kinds, NaN, abs(x,y) > 10000, w/h <= 0 or > 10000, > 300 elements per artboard, > 40 sections, strings > 5000 chars, bad paths, bad colours, `javascript:` / `data:` links), `defaultDocument.ts` (`buildDefaultHomeDocument()` from `DEFAULT_HOME_SECTIONS`), `normalizeDocument()`.
3. `src/lib/api/siteEditorApi.ts`: `getPublicSitePage, adminGetDraft, adminSaveDraft, adminPublish, adminListVersions, adminRestoreVersion, adminUploadAsset, adminListAssets, adminDeleteAsset`; map `DRAFT_CONFLICT` to a typed error.
4. `supabase/tests/010_site_editor_checks.sql`: manual checks (anon cannot read the tables, anon can call `get_public_site_page`, non-admin cannot call `admin_*`, conflict works, publish gives version 1 then 2, restore works).

DONE WHEN: typecheck and build:web pass; SQL reads cleanly with explicit grants; report lists every RPC signature and how to apply the migration (Supabase dashboard, SQL Editor).

---------------------------------------------------------------------------------------------------
## PHASE 3 — Public renderer (artboards)
Goal: the public home page renders from a `SiteDocument`; with no published document it is identical to today.
Branch: `editor/phase-03-renderer`.

AUDIT: confirm Phase 1 registry and Phase 2 API exist; take "before" screenshots at 360/390/430/768/1280.

REQUIREMENTS
1. `useSiteDocument(slug, { preview? })`: first paint from the localStorage cache (`fest_site_doc_v1_<slug>`) or the code default; background fetch via `getPublicSitePage` (React Query, staleTime 60 s, refetch on focus); validate; invalid / null / RPC missing -> silently use defaults with a `console.warn`. `preview=true` is honoured only for signed-in admins (loads the draft and shows a small "Draft preview" ribbon). Dev only: `?siteDoc=sample` loads `__fixtures__/sampleDocument.ts`.
2. `app/(public)/index.tsx` renders sections from the document: skip hidden ones, wrap each in `SectionErrorBoundary` (a crash or unknown type renders nothing plus `console.error`). `SectionRenderer`: builtin -> registry; artboard -> `ArtboardView`.
3. `ArtboardView` (`mode: 'live'|'edit'`, react-native-web Views, no canvas): choose `mobile` when container width < 768, otherwise `desktop` if present else `mobile` centred with max scale 1.25. Scale = containerWidth / artboard.width using one scaled inner View (transform scale, origin top left) inside a wrapper whose height is `artboard.height * scale` with `overflow: hidden`; measure with `onLayout` / ResizeObserver (rAF throttled). No horizontal scroll at any width.
   - Container: `position: relative; overflow: hidden; isolation: isolate`.
   - Layers: background layer at z-index 0 with `pointer-events: none` ALWAYS; elements from z-index 1 upward; never negative z-index.
   - Elements sorted by z then array order; skip hidden; absolute at x, y, w, h with rotation about the centre and opacity.
   - text: plain text only, `dir="auto"`, font stack ends with `'Noto Sans Malayalam'`, allow-listed fonts from `src/lib/siteEditor/fonts.ts` (fonts loaded in `app/_layout.tsx`).
   - image: `getPublicUrl` from `site-assets` (path regex enforced), `object-fit` with focus and zoom, explicit width/height, `loading="lazy"` below the first screen.
   - shape: rect / rounded / circle / line with solid or gradient fill (basic here, full set in Phase 10).
   - smart elements: `SMART_ELEMENT_REGISTRY` with `cta-button, stat-counter, countdown-unit, live-status, event-date, event-venue` reading from `HomeDataContext` (no own fetching), reusing AnimatedCounter and the countdown logic with IntersectionObserver gating.
   - links: internal navigation through the project's existing helper, external https/mailto/tel with `rel="noopener noreferrer"`.
   - `mode='live'`: non-link elements get `pointer-events: none` so touch scrolling stays smooth.
4. `sanitizeElementProps(kind, props)` per-kind whitelist with clamping, used by both the validator and the renderer.
5. Fixture: one builtin hero + one artboard section (mobile 390 x 520, desktop 1280 x 560) with heading, paragraph, shape, cta-button, stat-counter, countdown-unit (no uploaded images).
6. `docs/site-editor.md`: format, props, scaling rules, security rules.

DONE WHEN: typecheck and build:web pass; `/` unchanged without a published document; `/?siteDoc=sample` fits at 360, 390, 430, 768, 1280 without horizontal scroll; a deliberately broken document is sanitised and the page still renders.

---------------------------------------------------------------------------------------------------
## PHASE 4 — Editor shell: pages, background layer, canvas, layers panel
Goal: the `/editor` route with a Canva-style canvas: full pages, an isolated background layer, drag / resize / rotate / snap, a Layers panel with All and Overlapping tabs, and a properties panel. Web only.
Branch: `editor/phase-04-shell`. New dependency allowed: `react-moveable` ONLY, lazy-loaded (must not enter the public bundle).

AUDIT (this phase doubles as the bug-fix pass). Reproduce and give the root cause (file and function) for each of: (a) any assumption of a special hero or built-in first section in editor or renderer; (b) background stretching on resize or blocking taps and drags on elements; (c) overlapping elements impossible to select or z-order lost after duplicate, paste, reload or publish; (d) images losing aspect ratio or shifting. Say which are real and which already work.

REQUIREMENTS
1. ROUTE AND GUARD: `app/(app)/editor/index.tsx` lazy-loads `src/components/editor/EditorView.tsx` (same pattern as `/admin` -> `AdminPortalView`). Roles `super_admin` and `festival_admin` only; others see "Not allowed" with a link home. Non-web: "web only" message. Add a "Page Editor" entry for those roles in the portal switcher. Report editor chunk size and any growth of the main chunk.
2. STORE (`useEditorStore`, Zustand): pageId, draftVersionId, doc, selectedSectionId, selectedElementId, breakpoint ('mobile'|'desktop'), zoom (0.25..3), dirty, saving, saveError, conflict, clipboard. ALL document changes through `commit(label, producer)`. New ids: `el_` / `sec_` + 10 random chars (crypto.getRandomValues). Load: find `site_pages` row with slug `home`, call `adminGetDraft`; empty draft starts from `buildDefaultHomeDocument()`. Save draft button and Ctrl/Cmd+S call `adminSaveDraft` with the expected version; on `DRAFT_CONFLICT` show a banner with "Reload latest" (confirm). Warn on tab close while dirty. Validate before saving.
3. LAYOUT: wide (>= 900px): top bar, left panel (Sections | Layers), centre stage, right Properties. Narrow: top bar, full-width stage, bottom tab bar (Sections | Layers | Properties) opening ONE bottom sheet (max 45vh). Top bar: back to /admin, title, breakpoint toggle (Mobile 390 / Desktop 1280), zoom (-, %, +, Fit width), Undo and Redo (disabled until Phase 7), Preview (`/?preview=1`, admins only, wire it if Phase 3 did not), Save draft with status text.
4. STAGE: sections stacked vertically; artboard sections via `ArtboardView mode='edit'` at the current zoom, centred, checkerboard around, subtle shadow; builtin sections as a non-interactive preview with a chip "Built-in: <type>". Wrap in the same `HomeDataContext` provider as the public page. In edit mode: `data-element-id` on elements, links disabled, hidden elements not rendered and not hit-testable, locked elements do not catch taps (tap reaches the one below) but are selectable in Layers.
5. PAGES (every section is an independent full page; none is special). A document with zero builtin sections must work; any builtin (including the hero) can be hidden, deleted, moved. Compact page header strip above each artboard: editable "Page N" name, size badge (390 x 844), icons Move up, Move down, Duplicate, Delete (confirm), Add page below. Same actions in the Sections panel (rename, eye, up, down, duplicate, delete, add). "Add page" menu with presets for the active breakpoint: Full screen (390 x 844 / 1280 x 720), Tall (390 x 1200 / 1280 x 900), Custom height (100..6000). New page = blank artboard (mobile and desktop), white background. Active page = the one with the selected element, else the most visible in the viewport (IntersectionObserver); never change while an element is selected.
6. BACKGROUND LAYER: separate absolutely positioned layer, z-index 0, `pointer-events: none` always. Types solid, linear, radial, image, transparent (checkerboard in the editor only). Extend types, validator, `normalizeBackground()` for old documents. Image background: `cover` or `contain` with focus and zoom; there is NO 'fill'/'stretch', so it can never be distorted. Optional overlay colour + opacity. Page properties (nothing selected) has a "Background" section with type tabs; the Layers panel has a fixed non-draggable "Background" row at the bottom that opens it. A "Reposition" mode lets the user drag the image focus on the stage; only then does the background receive pointer events; Done or Escape exits. Optional `pageBackground` (shared behind all sections, `scroll: 'normal'|'fixed'`) with its own row at the top of the Sections panel.
7. SELECTION AND MOVEABLE: click selects (also activates its page); empty area deselects; single selection. Moveable on the selected element: drag, 8 resize handles (corners keep ratio when the lock is on or Shift is held), rotate handle, snapping to artboard edges and centre lines and to other elements (threshold about 6 px, distance labels), live X/Y/W/H/deg tooltip. During gestures update only DOM styles; at gesture end round x, y, w, h to whole px and rotation to 0.1 degree and `commit()` once. Verify at zoom 25%, 100%, 300%. Rotated and resized elements must look identical in `mode='live'`. Moveable's own pinch stays OFF.
8. KEYBOARD (ignored while typing in inputs): arrows nudge 1 px, Shift+arrows 10 px, Delete/Backspace delete, Ctrl/Cmd+D duplicate (offset 16, placed directly above the original), Ctrl/Cmd+C then V (paste on top), Escape deselect, Ctrl/Cmd+S save, Ctrl+wheel zoom. Grid overlay toggle and Snap-to-centre / edge guides.
9. ADD TOOLBAR (floating): Text, Rectangle, Ellipse, Button (smart cta-button). New elements land centred in the visible part of the active artboard with sane defaults. If there is no artboard yet, "Add page" creates one.
10. LAYERS PANEL (Canva style), for the active page and breakpoint:
   - Two tabs. `All`: elements topmost first, fixed Background row at the bottom. `Overlapping`: only elements whose rotated box intersects the selected element's rotated box (separating axis test on x, y, w, h and rotation about the centre); exclude the selected one and hidden ones; hint when nothing is selected or nothing overlaps.
   - Row: drag handle (Pointer Events, touch friendly, auto-scroll near edges, up/down buttons kept as fallback), thumbnail (image preview, "T" for text, swatch for shape), name (double tap to rename), eye, lock, delete. Tap selects.
   - Select-through: tapping again at the same spot, or Alt+click, selects the next element underneath (`document.elementsFromPoint`, cycle).
   - Z integrity: after every reorder, duplicate, paste, delete, load and before save normalise z to 1..N, no gaps, no duplicates (ties by array index). Must survive save, reload, publish and the live page.
11. PROPERTIES PANEL: numeric inputs with steppers for X, Y, W, H (whole px), rotation, opacity (0..100%), lock-aspect toggle, align to artboard (left, centre, right, top, middle, bottom), z-order (front, forward, backward, back), duplicate, delete. Nothing selected: artboard height (100..6000), background, section name. If the breakpoint is 'desktop' and no desktop artboard exists, show "Desktop uses the mobile layout scaled up" + "Create desktop layout" (copies mobile to 1280 wide).
12. TOUCH BASICS: all targets >= 44 px on coarse pointers; Moveable handles >= 18 px with a 44 px hit area; `touch-action: none` only on the selected element and Moveable box (full gestures in Phase 19).

DONE WHEN: typecheck and build:web pass; non-admin blocked; add text / rectangle / button; drag, resize from all 8 handles, rotate; type exact X/Y/W/H; guides and snapping; nudge; duplicate / copy / paste / delete; add, reorder (buttons and drag), duplicate, delete pages; the hero can be deleted and everything still works; background never blocks taps and never stretches; each background type identical in editor and live; Overlapping tab lists exactly the intersecting elements including rotated ones; tap-again selects the one beneath; z-order survives duplicate, paste, reload; Save draft + reload keeps the draft; works at a 390 px viewport; zero console errors.

---------------------------------------------------------------------------------------------------
## PHASE 5 — Content editing: text, images, shapes, smart elements, links
Goal: rich basic editing. Everything through `commit()` and `sanitizeElementProps`.
Branch: `editor/phase-05-content`. No new dependencies.

AUDIT: check what Phase 4 already offers; list gaps.

REQUIREMENTS
1. TEXT: double-click / double-tap edits in place with a plain `<textarea>` overlay matching font, size, line-height, spacing, colour, alignment and scale (never contentEditable). Enter = newline, Ctrl/Cmd+Enter or blur commits, Escape cancels; IME composition must not be interrupted (Malayalam, Arabic, voice typing); render with `dir="auto"`. Properties: font (allow-list, each option rendered in its own font), size 6..400, weight (only loaded weights), italic, uppercase, align, vertical align, line-height 0.8..3, letter-spacing -5..40, colour, shadow preset (none, soft, medium, strong, glow), overflow, tag (h1, h2, h3, p), "Auto height" (measure and commit h when text, font, size or width change). Presets in the Add menu: Heading, Subheading, Body, Caption. Font stacks end with Noto Sans Malayalam. No external font requests.
2. COLOUR PICKER (shared): hex input, native colour input, alpha slider (stores `#rrggbb` or `rgba()`), theme swatches, last 8 colours, regex validated.
3. IMAGES:
   - Upload (button + drag and drop; accept png, jpeg, webp, avif): reject over 15 MB or undecodable; draw to canvas (strips EXIF), longest side at most 2400 px, encode WebP quality 0.85 (PNG fallback), result under 5 MB; upload through `adminUploadAsset` at `<tenant_id>/<uuid>.<ext>` (never the user's filename) with width, height, alt. Uploads one at a time with progress and clear errors.
   - Insert: centred, natural ratio, at most 60% of the artboard width.
   - Assets panel (tab + picker dialog): thumbnails newest first (lazy), insert, replace selected, set as background, edit alt, delete (shows the refusal message when in use).
   - ASPECT LOCK: `lockRatio` default ON for images, visible toggle in Properties and in the floating bar. Lock on = proportional resize. Lock off = the frame changes and the picture re-fits with object-fit; content is NEVER stretched (always `cover` or `contain` with focus and zoom).
   - REPLACE IMAGE: keeps x, y, w, h, rotation, z, opacity, radius, flip, shadow, link, name, locked and fit mode; resets focus and zoom to centre and 1; never stretches. Secondary button "Fit frame to image" (changes the frame to the new ratio, keeping centre and width).
   - CROP (non-destructive): double-click enters crop mode; frame fixed, drag the image inside (focus), zoom slider / wheel / pinch; Enter or outside click exits; "Reset crop".
   - Properties: fit, zoom 1..5, focus, flip X/Y, radius 0..1000, opacity, shadow preset, alt text, "Decorative" toggle (soft warning when neither alt nor decorative).
   - Artboard background image: choose from Assets, fit, focus, overlay colour + opacity.
4. SHAPES (basic): rectangle (radius), ellipse, line; solid or linear gradient fill; stroke colour and width; opacity; shadow preset.
5. SMART ELEMENTS (props panels matching the renderer): `cta-button` (label, link, variant filled|outline, colours, radius, font size and weight); `stat-counter` (field teams|categories|candidates|programs, "+" suffix, font, size, colour, optional label); `countdown-unit` (field days|hours|minutes|seconds, style bubble|plain); `live-status`, `event-date`, `event-venue` (font, size, colour, optional label). Add menu group "Live data".
6. LINKS on any element: internal path, https, mailto, tel; inline error otherwise (never save `javascript:`, `data:`, `http:`); "Open in new tab" for external.
7. SAFETY: every new prop is whitelisted, range-clamped and regex-checked in `sanitizeElementProps`; gradient strings, shadows and font stacks are built only from validated values. Update `docs/site-editor.md`.

DONE WHEN: typecheck and build:web pass; Malayalam ("അലിഫ് 2k26") and Arabic typing works with the phone keyboard and voice typing in editor and live page; Auto height grows the box; 6000 px JPEG becomes a small WebP; a `.txt` renamed `.png` and a 20 MB file are rejected clearly; replace with a different aspect ratio keeps the frame and never stretches; crop and reset work; resize keeps ratio by default; smart elements show live data; `javascript:` link refused; deleting an in-use asset is refused; all of it works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 6 — Convert built-in sections to editable
Goal: "Make editable" turns convertible built-in sections into artboards that look the same.
Branch: `editor/phase-06-convert`.

SCOPE: convert hero, marquee ribbons, countdown, stats, story (with team list). Keep built-in (movable, hideable, deletable): live scoreboard, schedule and event highlights, results / downloads / gallery hub, other data-heavy blocks. Reproduce what the page renders RIGHT NOW; do not redesign or re-add anything that was removed. Take "before" screenshots at 360, 390, 430, 768, 1280 (full page).

REQUIREMENTS
1. MEASURE, DO NOT GUESS: for each convertible section read real geometry in the browser (getBoundingClientRect of every visible text, image, badge, counter relative to the section's top-left) at 390 and 1280, plus computed font family, size, weight, colour, letter-spacing, line-height, alignment, transform. Encode in `src/lib/siteEditor/convert/<type>.ts` (`convertHero(ctx)` etc.) returning mobile (390) and desktop (1280) artboards with whole-pixel geometry. Add missing fonts to the allow-list (only fonts already loaded).
2. BACKGROUND ARTWORK: find how the bundled artwork is placed. If one image spans several sections use `pageBackground`; if each section owns one, map to that artboard's background. Document which in `docs/site-editor.md`.
3. BUILT-IN ASSETS: `src/lib/siteEditor/builtinAssets.ts` allow-list `{ id, label, source, width, height }`; image elements and backgrounds accept `{ path }` or `{ builtinId }`; Assets panel gets a read-only "Built-in artwork" group.
4. SMART ELEMENTS: `marquee` (items up to 30 strings of 60 chars, speed, direction, colours, font, letter-spacing, separator, `icons: 'teams'|'none'`; element rotation gives the tilt; honour `prefers-reduced-motion` exactly as today); `countdown-unit` style `bubble` matching the glass bubbles (keep IntersectionObserver gating); `stat-counter` matching today's look; story team list and all static text become plain text elements (replaces HERO_TEAMS / STORY_TEAMS for converted sections); simple badges and SVG emblems become image or shape elements, component-based ones become a `festival-badge` smart element. What cannot be reproduced faithfully (parallax, canvas effects): keep the static look, drop the effect, list it. Never fake silently.
5. EDITOR ACTIONS: "Make editable" on each convertible section (confirm text) and "Convert all editable sections"; the new section keeps position, name, visibility; store `origin: { builtinType }`; "Reset to built-in" (confirm). Conversions use `commit()`. Nothing is public until published.
6. VISUAL CHECK: dev-only side-by-side helper (built-in vs converted) at 390 and 1280. Compare against the "before" screenshots at all five widths: positions within 2 px, same fonts, sizes, colours, no clipping, no horizontal scroll. List every remaining difference with its size.
WORK ORDER: story, stats, countdown, marquee, hero; commit after each ("convert <section>"). If one cannot meet the targets, leave it built-in and explain.

DONE WHEN: typecheck and build:web pass; `/` unchanged without a published document; each converted section matches within targets in `/?preview=1`; Reset to built-in restores the original.

---------------------------------------------------------------------------------------------------
## PHASE 7 — History, autosave, publish, versions, unpublish
Goal: undo / redo, safe autosave, Draft / Publish, version history, kill switch.
Branch: `editor/phase-07-history`.

REQUIREMENTS
1. UNDO / REDO inside `useEditorStore` on top of `commit()`: entries `{ label, docBefore, selection }` (immutable snapshots share structure), max 100, redo stack cleared by a new commit. Coalescing: consecutive commits with the same key (label + target ids + changed prop) within 800 ms merge into ONE entry (nudges, typing in fields, steppers, sliders, colour drags, text typing). API `undo, redo, canUndo, canRedo, undoLabel, redoLabel`; restore selection if the element still exists. Clear history on load, "Reload latest", and version restore. Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl+Y; IGNORED while focus is in an input, textarea or inline text editor. Top-bar buttons with `aria-label` "Undo: <label>" and a toast "Undid: <label>".
2. AUTOSAVE (draft only; the public site never changes until Publish): debounce 2 s with max wait 15 s; never during a drag / resize / rotate or an open inline text edit; validate first ("Not saved: <first error>"); serialised (one save in flight, one more afterwards if needed); status text Saved <time> / Unsaved changes / Saving... / Offline, will retry / Not saved: <reason> / Conflict. Exponential backoff 2, 4, 8 ... 60 s, "Retry now", retry on the `online` event. `DRAFT_CONFLICT`: stop autosave, banner with "Reload latest" (confirm) and "Keep mine and overwrite" (confirm, re-reads latest id then saves). Flush on `visibilitychange` hidden. Keep beforeunload warning and Ctrl/Cmd+S.
3. PUBLISH: button + badge "Unpublished changes" / "Live" (compare stable JSON of draft and latest published). Dialog: summary (sections added, removed, hidden, changed; element counts; images used), optional note (200 chars), pre-checks: (a) document validates, (b) every image path / assetId exists in `site_assets` (block and list missing), (c) warn only: images without alt or decorative flag, elements fully outside their artboard, hidden unconverted sections. Flush autosave, call `adminPublish`, toast with "View live", invalidate the React Query keys of `useSiteDocument`. "Discard draft changes" restores the published document into the draft (confirm).
4. VERSION HISTORY panel: list from `adminListVersions` (number, Live / Archived / Draft, note, date, who if resolvable), "Restore to draft" (confirm, reload, clear history), "Preview" in a read-only overlay (ArtboardView live) with breakpoint toggle.
5. UNPUBLISH: migration `011_site_editor_unpublish.sql` (next free number): `admin_unpublish_site_page(p_page_id)` SECURITY DEFINER, auth check `is_tenant_admin`, sets `published_version_id` null, archives the published version, logs to `system_events`, calls `bump_tenant_snapshot_revision` like publish, revoke from public, grant to authenticated, idempotent; add checks to the tests file. `adminUnpublish` in the API and a strong-confirm action "Unpublish (go back to built-in page)". Missing RPC -> clear message, no crash.
6. PUBLIC CACHE: when a newly fetched document differs from the cache, replace it and update localStorage without a layout jump; document that returning visitors may see the previous version for one visit.

DONE WHEN: typecheck and build:web pass; move + resize + rotate then undo / redo x3; held-arrow nudge undoes as one step; Ctrl+Z inside text fields stays native; edit, wait 2 s: Saving then Saved, reload keeps it; offline edit says "Offline, will retry" and saves after going online; two tabs produce a conflict banner and both resolutions work; publish changes `/` and the badge; publish blocked when an image in the draft was deleted; restore an old version then publish; Discard returns to published; Unpublish returns `/` to the built-in page; all works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 8 — Pro workspace UI: tabs, toolbars, drawers
Goal: the mobile-first dark pro workspace that all later tools plug into.
Branch: `editor/phase-08-workspace`.

REQUIREMENTS (theme tokens from 1.14)
1. TOP HEADER BAR (44 px, space-between): left `[+]` Add menu (Text, Current date, Sticker (Phase 15), Shape, From gallery, New page); `[Save]` menu (Save draft, Export JSON, Export PNG of the active page via canvas if feasible, otherwise hide); `[Eye]` Live preview mode (hides editor chrome, grid and handles); `[“”]` Quotes (built-in preset snippets list in English and Malayalam, insert as text); right `[⋮]` More (Project settings, Import JSON (validated), Reset page (confirm), Fullscreen, History, Publish menu).
2. SUB-TOP UTILITY BAR (40 px): left `[Pencil]` quick edit selected, `[Trash]` delete; centre `[Undo] [Redo] [Zoom] [Grid + snap]` (zoom 50%..300%, slider, reset 100%); right `[Layers]` opens the Layers panel with a badge showing the layer count.
3. STAGE: pages stacked, each with its header strip (Phase 4). Selected element: floating pill (Duplicate, Replace (images), Lock, Delete); 4 corner + 4 edge handles + rotation handle; live X/Y/W/H/deg tooltip.
4. CONTEXTUAL SUB-TOOLBAR (60 px, above the bottom nav): horizontally scrollable icon + label buttons (min width 56 px) for the active bottom tab and selected element kind. Tapping opens a PROPERTY DRAWER above it with sliders, swatches, toggles and a header with `[✕]` Cancel and `[✓]` Apply. The drawer edits a transient draft: live preview while dragging sliders, ONE `commit()` on Apply, full revert on Cancel.
5. BOTTOM NAV (56 px, six equal tabs): Pages, Text, Elements, Canvas, Adjust, Blend (inline SVG icons, no icon CDN). Tabs for tools that arrive in later phases show only the tools that already exist.
6. TOOL REGISTRY: `src/components/editor/tools/registry.ts` with `registerTool({ tab, id, icon, label, appliesTo: ElementKind[] | 'background' | 'none', Drawer })`. Later phases only register tools; they never edit the shell. The existing Properties / Layers / Sections panels stay reachable (Layers via the sub-top bar, Properties via a "Details" tool, Sections via the Pages tab).
7. Tab content now: PAGES (page manager, presets, reorder, templates arrive in Phase 14); TEXT (add text, quotes, edit, copy, front, back, position nudge, relative position (6 alignment buttons), size, colour, opacity, rotate, font, style B/I/U, align, spacing, line spacing); ELEMENTS (Import, Shapes basic; selected image: Replace, Crop, Copy, Front, Back, Position, Relative position, Relative size with ratio lock, Opacity); CANVAS (background colour, gradient, transparent, image + fit + focus, page size and ratio presets 16:9, 9:16, 4:5, 1:1, custom px, From gallery); ADJUST and BLEND show "coming in a later phase" only if empty (hide the tab when it has no tool).
8. Relative position / size tools: align to page (left, centre-H, right, top, centre-V, bottom), size as % of the page with ratio lock.

DONE WHEN: typecheck and build:web pass; every icon sits in its slot at 390 x 844 and at 1280; drawer Cancel reverts fully, Apply is one undo step; Eye mode shows exactly the live page; the registry is used by every tool; zero console errors.

---------------------------------------------------------------------------------------------------
## PHASE 9 — Blend modes and PhotoRoom smart blending
Goal: Photoshop-style blending (the 16 modes the browser supports natively) and PhotoRoom-style natural integration of cut-outs into backgrounds. Also creates the shared FX pipeline used by Phases 10 to 16.
Branch: `editor/phase-09-blend`.

REQUIREMENTS
1. FX PIPELINE (`src/components/site/fx/`): `buildFxStyle(element)` returns deterministic output `{ wrapperStyle, filterChain, overlays[], svgDefs[] }`. `FxDefs` renders ONE hidden `<svg width=0 height=0>` per artboard containing generated filters (ids = hash of validated params). Both modes use it. Elements without `fx` take a zero-cost fast path. Effect weights from rule 1.6 are computed here and exposed to the editor warning.
2. BLEND MODES: `fx.blend.mode` applied with `mix-blend-mode` on the element wrapper (and `background-blend-mode` where a layer has several backgrounds). The artboard already has `isolation: isolate`, so blending never leaks to the page; the background layer is part of that isolated group. The element's own opacity is the "blend opacity". Backgrounds can blend too (`background.fx.blend`) against the page behind them.
3. BLEND TAB UI (registers into the tool registry): mode picker grouped exactly as Photoshop does, each option with a LIVE preview thumbnail (small canvas or CSS composite of the selected element over a sample): Normal / Darken: Darken, Multiply, Color Burn / Lighten: Lighten, Screen, Color Dodge / Contrast: Overlay, Soft Light, Hard Light / Inversion: Difference, Exclusion / Component: Hue, Saturation, Color, Luminosity. Opacity slider 0..100%. Applies to the selected element or the page background (toggle `[Element | Page BG]`). Drawer semantics from Phase 8 (Apply / Cancel).
4. PHOTOROOM SMART BLENDING (all offline, no AI, no network), for image elements and shapes:
   - Edge Feather 0..50 px: soften alpha at the edges. Cut-outs with transparency: SVG filter that blurs `SourceAlpha` and recomposites; opaque rectangles: `mask-image` with four linear gradients combined by `mask-composite`.
   - Color Match / Harmonize, intensity 0..100: at EDIT time compute the dominant colour of the page background around the element (solid and gradient colours evaluated mathematically; image backgrounds sampled on a canvas with `crossOrigin='anonymous'`; if sampling is blocked, fall back to the background colour). Store the result in `colorMatch.sampled` (so the public page never samples) and render as a tint overlay with `mix-blend-mode: soft-light` at the chosen intensity. "Re-sample" button.
   - Contact Shadow: elliptical blurred shadow under the object, parameters distance, softness, opacity, angle; built from the element box (about 80% width, 10 to 14% height) as a separate sibling layer under the element inside the same stacking group.
   - Rim Light / Edge Glow: light wrap along the edge in a chosen colour, size, opacity, angle, built with `drop-shadow` filters on the element's alpha (no extra bitmaps).
5. Sanitiser entries for every new field; weights counted; `docs/site-editor.md` updated.

DONE WHEN: typecheck and build:web pass; each of the 16 modes visibly changes an image placed over a gradient background and matches between editor and `/?preview=1`; blending never affects other sections or the navbar; Edge Feather on a PNG cut-out and on a rectangular photo; Color Match stores a sampled colour and the live page does not run any sampling code; Contact Shadow and Rim Light follow the angle; drawer Apply is one undo step; 4x CPU throttle drag still under 32 ms median on a page with 20 blended images.

---------------------------------------------------------------------------------------------------
## PHASE 10 — Shapes pro, texture, relative position, mask, stroke
Goal: PixelLab shape and element tools.
Branch: `editor/phase-10-shapes`.

REQUIREMENTS
1. SHAPES (`kind: 'shape'`, drawn as inline SVG paths in a normalised viewBox so they scale; stroke uses `vector-effect: non-scaling-stroke`): Square, Rounded rectangle, Circle, Triangle, Star (points 3..12, inner radius), Polygon (sides 3..12), Heart, Speech bubble (tail position). Controls: border radius % (rect), fill colour or gradient (linear / radial with 2..6 stops and angle, with a small gradient editor), stroke width 0..100, stroke colour or gradient, stroke opacity, opacity, blur radius 0..40 (`effects.blurRadius`), shadow preset. Replace the basic shape rendering of Phase 3 without breaking old documents.
2. TEXTURE FILL (`fx.texture`) for shapes and image frames: any gallery or built-in image fills the shape (SVG `<pattern>` or `clip-path` + background). `maintainRatio` toggle (default on), `scale` 10..400%, `offset` drag in the shape, "Delete texture". Image never distorted when `maintainRatio` is on.
3. COLOUR TINT for images: solid or gradient tint using `mix-blend-mode: multiply` / `color` overlay with strength.
4. RELATIVE POSITION AND SIZE: six align buttons (left, centre horizontally, right, top, centre vertically, bottom) relative to the page; fine position nudge pad (up, down, left, right) with a step slider 1..50 px and auto-repeat (400 ms delay, 60 ms repeat, coalesced into one undo step); relative size: width / height as % of the page with ratio lock.
5. MASK (`fx.mask`): clip an image or shape with Circle, Rounded, Triangle, Star, Heart, Hexagon, Diamond, or a custom polygon (draggable points over the element, 3..24, points in 0..100 coordinates). Rendered with `clip-path` (polygon / path); the same in live.
6. STROKE on images and shapes (width, colour or gradient). Opacity everywhere.
7. Register the tools in the Elements tab (Phase 8) for shapes and images; whitelists + docs.

DONE WHEN: typecheck and build:web pass; every shape renders crisply at 25% and 300% zoom with constant stroke width; gradient editor adds / removes stops; texture keeps ratio and scale / offset drags work; masks work on images and shapes and match in live; nudge pad auto-repeat is one undo step; everything works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 11 — Text pro, part 1
Goal: PixelLab typography basics beyond Phase 5.
Branch: `editor/phase-11-text1`.

REQUIREMENTS (Text tab, registered tools, in this order)
1. Add Text (+), Quotes (snippets list), Edit (inline), Delete, Copy, To front, To back, Position (nudge), Relative position — wired to existing features.
2. Size (slider + stepper), Padding (left and right), Colour: solid or multi-stop linear / radial gradient (gradient applied with `background-clip: text` and a transparent text fill).
3. TEXTURE inside text: `background-clip: text` with an image, `maintainRatio`, `scale`, offset, "Delete texture".
4. Opacity, Rotate (-180..180), Mask (same masks as Phase 10, applied to the text box).
5. Font picker: allow-list of loaded fonts including Poppins, Orbitron and Noto Sans Malayalam, each rendered in its own face; preview text uses the user's text. (Upload comes in Phase 18.)
6. Style: Bold, Italic, Underline, Clear formatting; Align: left, centre, right, justify.
7. Spacing: letter spacing (-5..40) and word spacing (-10..60); Line spacing 0.8..3.
8. Text BACKGROUND box (highlight): colour or gradient, padding left / right / top / bottom, border radius; multi-line text uses `box-decoration-break: clone` so every line gets the box.
9. CURVE: text bent along an arc from -100% to +100% using SVG `textPath` with a path computed from the box; the box height adapts; Malayalam and Arabic shaping must still work (test; if `textPath` breaks shaping, fall back to a gentler transform and report).
10. Auto height keeps working with all of the above.

DONE WHEN: typecheck and build:web pass; gradient and texture text identical in editor and live; Malayalam text with every option above keeps correct shaping; curve at -100 and +100 renders without clipping; highlight box wraps multi-line text correctly; Apply / Cancel in drawers behave; works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 12 — Text pro, part 2 (effects)
Goal: PixelLab text effects, also available on shapes and images where noted.
Branch: `editor/phase-12-text2`.

REQUIREMENTS (each effect = a registered tool with an Enable toggle and its sliders; values stored in `fx.effects`)
1. STROKE: width 0..40, colour or gradient, opacity; `paint-order: stroke fill` with `-webkit-text-stroke` (gradient stroke via a duplicated layer).
2. SHADOW: blur, offset X / Y, colour, opacity (text-shadow for text, drop-shadow for shapes and images).
3. INNER SHADOW: blur, offset X / Y, colour (SVG filter using `feComposite` out / in on the glyph alpha; inset shadow for shapes).
4. EMBOSS: light angle 0..360, intensity, ambient light, specular hardness, bevel (SVG `feDiffuseLighting` / `feSpecularLighting` with a distant light, composited over the source). Document the approximation.
5. PERSPECTIVE: warp by dragging four corner handles (offsets -300..300 px), implemented with a computed `matrix3d` homography; also skew X / Y sliders.
6. 3D ROTATE: X and Y axis -80..80 with `perspective` 200..2000.
7. 3D TEXT (extrude): depth 0..60 px built from stacked, progressively darker `text-shadow` layers or duplicated layers, darken 0..100%, modes straight, oblique, perspective, rotation X / Y / Z.
8. 3D SHADOW (floor shadow): skewed, blurred duplicate under the text with opacity, blur, expand.
9. REFLECTION: duplicate flipped with `scaleY(-1)` and a `mask-image` linear-gradient fade, offset slider, opacity, fade length. Do NOT use `-webkit-box-reflect` (not universal).
10. GLOW: colour, blur, opacity.
11. Apply the same tools (shadow, inner shadow, emboss, reflection, rotate 3D, perspective, stroke) to image and shape elements where meaningful (Elements tab).
12. Effect weights (rule 1.6) feed the editor warning; every effect has a "Reset" and the Enable toggle removes its cost completely.

DONE WHEN: typecheck and build:web pass; every effect renders identically in editor and `/?preview=1`; Malayalam text keeps correct shaping under stroke, shadow, emboss and extrude; perspective handles work with touch; combined effects on one text stay under the weight limit warning; 4x CPU throttle drag still under 32 ms median; works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 13 — Adjust: Lightroom tools
Goal: non-destructive photo adjustments for images and for the page background image, with a toggle `[Element | Page BG]`. Offline; no AI; no cloud.
Branch: `editor/phase-13-adjust`.

REQUIREMENTS
1. TONE CURVE: interactive SVG curve editor (touch friendly, 44 px point hit areas) for Master, Red, Green, Blue with 2..12 draggable points, double-tap to delete a point, "Reset curve". Rendering: monotone cubic interpolation to 256 samples, reduced to a `tableValues` table and applied with an SVG `feComponentTransfer` (`feFuncR/G/B type="table"`; Master applied to all three, then per-channel curves) referenced from `filter: url(#id)`.
2. LIGHT: Exposure, Brightness, Contrast, Highlights, Shadows, Whites, Blacks (-100..100). Build from `feComponentTransfer` (linear / gamma / table) and CSS filters; document each mapping.
3. COLOUR: Hue (-180..180, `hue-rotate`), Saturation, Vibrance (selective saturation via `feColorMatrix` weighted toward low-saturation pixels as far as possible), Temperature and Tint (`feColorMatrix`).
4. MANUAL BLUR (offline): Gaussian (full image), Radial (focus circle), Linear (tilt-shift band). Controls: amount 0..40 px, focus size, feather / transition, invert mask, draggable focus centre directly on the canvas, angle for linear. Implementation: sharp base layer + blurred copy on top masked with `mask-image` radial / linear gradients (feather = gradient softness), clipped to the element.
5. EFFECTS: Vignette (amount, feather, colour, alpha) as a radial-gradient overlay with `pointer-events: none`; Noise / Grain (amount, alpha, roughness) as a generated SVG `feTurbulence` overlay with `mix-blend-mode: overlay`; Stripes (opacity, repeat 2..60, angle, colour) as `repeating-linear-gradient`; Clarity and Sharpen as an `feConvolveMatrix` unsharp mask with capped strength; Fine rotate.
6. "Reset all adjustments" and per-slider double-tap reset; before / after toggle (hold to see original).
7. Performance: live preview at reduced resolution while a slider is dragging; full quality on release; per-image filter chains are generated once and cached by hash; never more than one SVG filter chain per element; the weight warning (1.6) counts curve 2, blur 3, noise 2, clarity 2.
8. Compatibility: `filter: url(#id)` on HTML elements works in Chrome and Firefox; test on Android Chrome. If a browser fails, hide the control and report.

DONE WHEN: typecheck and build:web pass; curve edits change the image in real time, are identical in `/?preview=1`, and survive save and reload; each slider has a visible effect and a reset; blur modes with invert and draggable focus; vignette, noise, stripes visible on live page; background image adjustments work; at 4x CPU throttle sliders stay responsive; 390 px works.

---------------------------------------------------------------------------------------------------
## PHASE 14 — Canva completeness
Goal: everything else Canva users expect.
Branch: `editor/phase-14-canva`. Migration allowed: `012_site_templates.sql` (next free number).

REQUIREMENTS
1. MULTI-SELECT: marquee select on empty stage (mouse), Shift / Ctrl+click, "Select all on page", Moveable group targets for move, resize, rotate; one `commit()` per gesture.
2. GROUP / UNGROUP via a flat `groupId`; groups show as one row in Layers (expandable); lock, hide, duplicate and delete apply to the whole group; the Overlapping tab treats a group as one.
3. ALIGN and DISTRIBUTE for 2+ selected elements (left, centre, right, top, middle, bottom; distribute horizontally and vertically; tidy spacing field in px).
4. RULERS and GUIDES: toggle rulers in px; drag from a ruler to create a guide (stored in `artboard.guides`, max 20 each), snapping to guides, drag out to delete, "Clear guides".
5. COPY STYLE / PASTE STYLE (colour, font, fx), FLIP horizontal and vertical for any element, LOCK / UNLOCK, ALT TEXT, LINK, "Position" panel (arrange + advanced numeric).
6. SIDE TABS: Elements (shapes, lines, stickers (Phase 15), live-data elements), Text (presets), Uploads (user uploads), Gallery (`site_assets` + built-in artwork), Templates.
7. TEMPLATES: at least 10 built-in page templates (JSON, text / shape / smart elements and placeholder frames only) for Alif: title page, stats row, schedule teaser, results teaser, team showcase, gallery grid, quote, contact / venue, call to action, countdown. "Add template as page" inserts it. "Save page as template" and "My templates" through a new table `site_templates(id, tenant_id, name, document jsonb, created_by, created_at)` with RLS for tenant admins; checks file updated. Thumbnails rendered with `ArtboardView` scaled down.
8. PAGES MANAGER: thumbnail strip or grid of all pages with drag reorder, duplicate, delete, add from preset or template.
9. SCROLL ANIMATIONS (`anim`): none, fade, slide up / left / right, zoom; delay 0..2000 ms, duration 100..2000 ms, once; IntersectionObserver in live; disabled under `prefers-reduced-motion`; a "Play" button in the editor; no layout shift (animate `transform` and `opacity` only).
10. CANVA-STYLE SHORTCUT CHEAT SHEET (help dialog) and tooltips with shortcuts.

DONE WHEN: typecheck and build:web pass; multi-select, group and align work with mouse and touch; guides persist after save and reload and snap; templates insert correctly and are editable; saved template appears in "My templates"; animations play in live and are off with reduced motion; everything works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 15 — Stickers, arrow, draw, bezier
Goal: PixelLab creation tools (Elements tab, shown when nothing is selected).
Branch: `editor/phase-15-draw`.

REQUIREMENTS
1. STICKERS (`kind: 'sticker'`): built-in SVG registry `src/lib/siteEditor/stickers.ts` with at least 60 simple stickers in categories (shapes, stars and bursts, ribbons and banners, badges, frames, arrows, festival and geometric ornaments), authored as inline path data in the repo (no external files, no user SVG). Recolourable (one or two colours), scalable, usable with every fx tool. Opens from the Add menu and the Elements tab with a searchable grid.
2. ARROW / LINE (`kind: 'path'`): start and end heads (none, triangle, open, circle, diamond, bar), thickness 1..100, colour, opacity, dashed, optional curve handle; heads scale with thickness.
3. DRAW (`kind: 'draw'`): freehand brush with Pointer Events; options pen size, smoothness (stroke smoothing with Catmull-Rom or Chaikin), colour, "fill inside" (closes and fills), dashed, neon glow (drop-shadow chain), and a stroke eraser (removes the strokes touched; partial erasing is NOT required, say so in the UI help). Strokes are simplified (Ramer-Douglas-Peucker) and capped at 200 strokes x 500 points per element. Draw mode disables stage scrolling only on the stage, never the page; only pen and touch draw; a clear "Done" button. Each stroke is one undo step (`commit`).
4. BEZIER PATH (`kind: 'path'`): pen tool: tap to add an anchor, drag to pull handles, tap the first anchor to close; edit mode: move anchors and handles, toggle corner / smooth, delete an anchor, add an anchor on a segment; fill (colour or gradient) and stroke (colour, width, dashed, cap, join). Anchors capped at 200. Rendered as an SVG path with non-scaling stroke.
5. Sanitiser: anchors and points numeric and clamped to the element box; no SVG strings are ever stored; paths are rebuilt from numbers.

DONE WHEN: typecheck and build:web pass; stickers recolour and accept effects; arrow heads render at all thicknesses; drawing works with finger and mouse on a phone-sized viewport without scrolling the page; bezier edit mode handles at least 30 anchors smoothly; saved documents reload identically and `/?preview=1` matches.

---------------------------------------------------------------------------------------------------
## PHASE 16 — Image tools: eraser, erase colour, crop presets
Goal: the remaining PixelLab image tools.
Branch: `editor/phase-16-imagetools`.

REQUIREMENTS
1. ERASER (images): soft / hard brush (size 2..200, hardness 0..100, "restore" brush to paint back), on a canvas copy of the image (max 2400 px longest side). Apply = encode WebP/PNG with alpha, upload as a NEW asset through `adminUploadAsset`, swap the element source, keep the previous reference in `fx.original`. "Restore original" brings it back. Undo within the session before Apply.
2. ERASE COLOUR (chroma key): eyedropper picks a colour from the image, tolerance 0..100, edge smoothing 0..20, live preview, Apply works like the eraser (new asset, original kept). Use a perceptual colour distance (Lab or YUV).
3. CROP PRESETS (non-destructive): Free, 1:1, 16:9, 4:3, 3:2, 9:16, 4:5, Circle. Choosing a ratio changes the frame (keeping centre and the longest side within the artboard) and re-fits the picture through focus and zoom; Circle = 1:1 + circle mask. Rotate 90 degrees (whitelisted prop `contentRotate` 0|90|180|270, re-fitting inside the frame), Flip H / V, "Reset crop".
4. UNUSED ASSETS CLEAN-UP: Assets panel button "Find unused" (not used in the draft or the published document, and not an `original` of a used element) with a confirm and bulk delete through `admin_delete_site_asset`.
5. Limits: show file-size feedback after Apply; refuse results over 5 MB by re-encoding smaller.

DONE WHEN: typecheck and build:web pass; erase part of a photo, publish, view live, restore original; erase a flat-colour background with tolerance and smoothing; all crop presets keep the picture undistorted; rotate 90 and flip render identically in live; unused-asset clean-up never deletes anything referenced; works at 390 px with touch.

---------------------------------------------------------------------------------------------------
## PHASE 17 — Extended Photoshop blend modes (bake)
Goal: the 11 modes the browser cannot do natively: Dissolve, Linear Burn, Linear Dodge (Add), Darker Color, Lighter Color, Vivid Light, Linear Light, Pin Light, Hard Mix, Subtract, Divide.
Branch: `editor/phase-17-bake`. OPTIONAL: skip this phase if the owner says so. Before coding, write a 10-line design note in the report and wait for confirmation only if something below is impossible.

DESIGN (fixed)
- These modes depend on the pixels underneath, so they are BAKED at edit time, never computed on the public page.
- "Bake blend" works on IMAGE elements (and the page background image). Steps: render the backdrop under the element (page background solid, gradient or image; checkbox "include elements below") into an offscreen canvas at the element's size (max 2400 px), blend the element bitmap over it per pixel with the formulas below, encode WebP/PNG, upload as a NEW asset, replace the element source, set blend to `normal`, keep the old reference in `fx.original` and `fx.bake = { mode, backdropHash }`.
- If the element moves, resizes or the backdrop changes, show a badge "Re-bake needed"; "Restore original" and "Re-bake" buttons.
- Text and shapes are not supported by this phase; the UI says so.
- Formulas on channels in 0..1 (b = backdrop, s = source): Linear Burn = max(0, b + s - 1); Linear Dodge = min(1, b + s); Subtract = max(0, b - s); Divide = min(1, b / max(s, epsilon)); Darker Color / Lighter Color = pick the whole pixel with the lower / higher luminance; Vivid Light = Color Burn when s < 0.5 on 2s, else Color Dodge on 2(s - 0.5); Linear Light = Linear Burn on 2s when s < 0.5, else Linear Dodge on 2(s - 0.5); Pin Light = darken(b, 2s) when s < 0.5, else lighten(b, 2(s - 0.5)); Hard Mix = threshold of Vivid Light at 0.5 per channel; Dissolve = per-pixel seeded random compared with the element opacity (seed stored so the result is stable).
- Blend UI: the extended modes appear in the Blend tab in the same groups with a "Bake" marker and a short explanation.

DONE WHEN: typecheck and build:web pass; each of the 11 modes produces a visibly correct result against a gradient and an image background (compare with a reference implementation of the formulas in a tiny unit test file); the public page never runs blend code; Restore original works; stale badge appears after moving the element; works at 390 px.

---------------------------------------------------------------------------------------------------
## PHASE 18 — Custom font upload
Goal: upload `.ttf`, `.otf`, `.woff2` fonts and use them in text elements.
Branch: `editor/phase-18-fonts`. Migration `013_site_fonts.sql` (next free number).

REQUIREMENTS
1. Storage: public bucket `site-fonts` (1.5 MB limit; font mime types only), policies like `site-assets` (path `<tenant_id>/<uuid>.<ext>`, write only `is_tenant_admin`). `site_assets.kind = 'font'` rows with `family` (sanitised `^[A-Za-z0-9 _-]{1,40}$`) and a generated CSS family `uf_<8 hex>`.
2. Client validation before upload: extension and magic bytes (`wOF2`, `00 01 00 00`, `OTTO`), size cap, reject everything else.
3. Fonts panel: upload, list with live preview (English and Malayalam sample text), delete (refused when used in the draft or published document). Show a reminder that the owner is responsible for the font's licence.
4. Loading: `FontFace` API with `document.fonts.add`, `font-display: swap`. The public page loads ONLY the fonts the published document uses. Every font stack still ends with Noto Sans Malayalam and the system sans-serif.
5. Font picker (Phase 11) shows uploaded fonts in their own face. "Test with Malayalam text" shows whether the font covers Malayalam; warn if glyphs fall back.
6. Sanitiser: `fontFamily` accepts the allow-list or an uploaded font id that exists in `site_assets` of the same tenant.

DONE WHEN: typecheck and build:web pass; upload a woff2 and a ttf, use them, publish, view live on another device; a renamed `.exe` and an oversized file are rejected; deleting an in-use font is refused; no external font request is made.

---------------------------------------------------------------------------------------------------
## PHASE 19 — Touch, performance and accessibility polish
Goal: the editor feels like a mobile app. Real device: Android Chrome. Also test desktop Chrome with touch emulation.
Branch: `editor/phase-19-touch`. No new dependencies.

REQUIREMENTS
1. GESTURES (`usePointerGestures.ts`, Pointer Events only): one finger on the selected element moves it; one finger on empty stage or an unselected element scrolls natively; two fingers anywhere = pinch zoom (0.25..3) and pan together, centred on the midpoint, rendered with a CSS transform and committed at the end. Moveable `pinchable` stays OFF. Stage `touch-action: pan-x pan-y`; selected element and Moveable box `touch-action: none`; editor root `overscroll-behavior: contain` (no pull-to-refresh, no back-swipe); prevent `gesturestart` / `gesturechange` inside the editor. Do not change the app's viewport meta tag. Double-tap on empty stage toggles Fit width / 100% (without conflicting with double-tap on text = edit, image = crop). Auto re-fit on rotation and resize unless the user zoomed manually.
2. HANDLES: on `(pointer: coarse)` handles 22 px visible with a 44 px hit area, rotation handle 36 px outside, hide edge handles when the on-screen element is under 64 px, tiny elements (under 24 px) get a 44 px transparent hit pad; snapping and guide labels readable (>= 12 px).
3. SELECTION TOOLBAR: floating, above the element, flips below when no room, stays inside the stage; Duplicate, Delete, Lock, Forward, Backward, "..." (Copy, Paste, Align, Link; Edit text for text; Replace and Crop for images); hides during gestures. Long-press 500 ms (cancelled by movement over 8 px) selects and opens the "..." menu. Nudge pad in Properties with 1 / 10 px toggle, auto-repeat, ONE undo step.
4. SOFT KEYBOARD: `visualViewport` sets a CSS variable `--kb`; sheets and the tab bar lift above it; the element being edited scrolls into view; an input bar above the keyboard with Done, Cancel, size minus / plus (phones have no Ctrl+Enter); IME composition never interrupted by re-renders (test Malayalam typing, autocorrect, voice typing, swipe keyboards); numeric inputs use `inputMode`; use `100dvh` and `env(safe-area-inset-*)`.
5. BOTTOM SHEETS: three snap heights (collapsed = tab bar only, half about 40dvh, tall about 75dvh), drag handle, tapping the active tab collapses; stage keeps receiving touches above the sheet; sheet content scrolls independently (`overscroll-behavior: contain`); remember last tab and height in sessionStorage; selecting on the canvas opens Properties at half height, tapping an empty area collapses.
6. PERFORMANCE: gesture updates touch DOM styles only, rAF batching, `will-change` only while manipulating, expensive effects on the dragged element (blur shadows, backdrop filters, 3D) temporarily lowered while dragging, `decoding="async"` on images, `React.memo` on `ArtboardView` and elements with stable references. Measure at 4x CPU throttle on 1280 x 4000 with 100 elements and 20 effects: report median and worst drag frame times and what you changed.
7. FIRST-USE HELP: dismissible tip (English; Malayalam when `navigator.language` starts with `ml`): pinch to zoom, tap to select, long-press for more, double-tap text to edit.
8. ACCESSIBILITY: `aria-label` on every icon-only button, visible focus rings, contrast >= 4.5:1, `prefers-reduced-motion` respected for panels, toasts and animations.
9. AUDIT every drawer added in Phases 9 to 18 for touch size, keyboard overlap and Apply / Cancel behaviour.

DONE WHEN (test on a real Android phone and in desktop Chrome touch emulation): pinch and two-finger pan smooth, the browser page itself never zooms or refreshes; one-finger select, drag, corner resize, rotate; toolbar flips near the top edge; long-press menu without moving the element; nudge pad is one undo step; Malayalam typing, autocorrect and voice typing work and the keyboard never hides the text or sheet inputs; sheet snap heights and rotation of the phone; Undo, Redo, status and Publish reachable at 360 px; full flow: open /editor, change a heading, upload a photo from the phone gallery, move and resize it, publish, open `/` on the same phone and see it live.

---------------------------------------------------------------------------------------------------
## PHASE 20 — Final QA and release
Goal: make it safe to hand to real admins.
Branch: `editor/phase-20-release`.

REQUIREMENTS
1. CODE: remove dead code, `console.log` calls and unused exports from all phases; typecheck and build:web clean; linter clean if present.
2. BUNDLE: report main chunk size before the whole feature (git main) and now, and the editor chunk size. `react-moveable` and all editor code must be absent from public routes.
3. SECURITY REVIEW (write results into `docs/site-editor-security.md`): as anon and as a non-admin user in the browser console confirm no direct table access works and only `get_public_site_page` is callable; try hostile documents (script strings in text, `javascript:` and `data:` links, absurd numbers, deep or huge arrays, bad colour strings, forged storage paths, unknown element kinds, injected SVG fragments in props) and confirm rejection or sanitising with the page still rendering; storage upload attempts (svg, executable renamed to png, oversized, wrong folder) are refused; RLS test of every `admin_*` RPC with a non-admin of the same tenant and an admin of another tenant.
4. PERFORMANCE and COMPATIBILITY: 4x CPU throttle checks, Android Chrome, desktop Chrome, Firefox, Safari if available; list unsupported features and how the UI degrades.
5. COVERAGE: go through section 3 (coverage matrix) row by row; for each row give the phase, the tool name in the UI and a one-line proof (screenshot path or test result). Any missing row is a failure.
6. DOCS: `docs/site-editor.md` complete: document format, every prop and range, effect list and weights, shortcuts and gestures, the admin "how to use" in 10 short steps (English and Malayalam), release checklist (apply migrations 010, 011, 012, 013 in order; first publish; emergency unpublish; export JSON backup; restore), known limitations.
7. BACKUP TOOL: "Export all versions as JSON" and "Import JSON" (validated) in the More menu.

DONE WHEN: every line above passes and the report contains the filled coverage table.

---------------------------------------------------------------------------------------------------
# APPENDIX A — If a phase fails

Use this fix-run prompt instead of re-running the whole phase:

```
Read docs/ALIF_EDITOR_MASTER_PLAN.md section 1 and Phase <N>.
The previous run reported these failures: <paste the failed lines or console output>.
Fix ONLY these. No new features, no refactors. Re-run the DONE WHEN checks that failed and report in the standard format. STOP.
```

# APPENDIX B — Explicitly out of scope

AI features (ML background removal, AI blur, generative fill), video elements, custom code or HTML blocks, real-time multi-user cursors, per-language page versions, non-blend Photoshop features (layers styles beyond those listed, adjustment layers, smart objects), freeform partial erasing of drawn strokes (stroke-level erase only), Linear / extended blend modes on text and shapes (Phase 17 limits). Add them only by a new, explicit phase.

# APPENDIX C — Migration order

`010_site_editor.sql` (Phase 2) -> `011_site_editor_unpublish.sql` (Phase 7) -> `012_site_templates.sql` (Phase 14) -> `013_site_fonts.sql` (Phase 18). Use the next free number if the project already has higher ones. Apply in the Supabase dashboard SQL Editor, in this order, and run the matching checks file after each.
