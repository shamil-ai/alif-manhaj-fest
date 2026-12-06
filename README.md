# Alif 2k26 — Manhaj Art Fiesta Platform

Multi-tenant Festival & Competition Management Platform for **Al Manhajul Hidaya Da'wa Campus** (Nediyiruppu, Malappuram, Kerala), built with **Expo + Expo Router + React Native Web**, **NativeWind / Tailwind CSS**, **TanStack React Query**, **Zustand**, and **Supabase** (Auth, Postgres, RPCs, RLS, Storage, and Realtime).

> **Current Build Stage:** Live Supabase Production Architecture + Hand-Crafted Editorial Front Page + 6-Template `1080×1350` Result Poster Studio + Unified Role Portals + `>_ JSON Terminal` + Vercel SPA Deployment.

---

## 1. Architecture Overview

### Public Festival Hub (`app/(public)/*`)
- **Hand-Crafted Editorial Home (`/`):** Full-bleed scenic layout over `/showcase/main-bg.webp` featuring staggered geometric team bars, intersecting tilted dual-ribbon marquee, organic `.sibaq-orb` dew-drop countdown (`CountdownTimer`), sculpted floating `AnimatedCounter` stats, `OUR STORY • 2026` timeline, live standings bars, tactile `.conso-cream-pill` navigation stack, live announcements, and upcoming stage events hydrated from `get_public_snapshot` + Supabase Realtime.
- **Results & 6-Template Poster Studio (`/results`):** Category/search filters, live `LatestResultsTicker`, and client-side Canvas `1080×1350` Result Poster Generator (`src/lib/resultCardExporter.ts`) with 6 custom templates (`template-1`..`template-6`) and custom Orbitron/Poppins poster fonts.
- **Standings & Category Toppers (`/leaderboard`):** Live team leaderboard with medal tallies plus **Category Toppers** (top 3 individual point scorers per category) with tap-to-open candidate medal breakdown modal.
- **Individual Lookup (`/candidate-search`):** Search by chest number, name, or slug with live results and stage status.
- **Schedule & Programs (`/schedule`, `/programs`):** Real-time stage timetable and stage/off-stage competition item directory.
- **Media Gallery (`/gallery`) & Downloads Hub (`/downloads`):** Real-time Supabase Storage photo archive with lightbox (`useSupabaseRealtime` on `gallery`), plus SIBĀQ-inspired Downloads Hub with brochures (`day_label = 'downloads'`), official notices, and live CSV/Print exports.

### Lazy-Loaded Role Portals (`app/admin.tsx`, `app/team.tsx`, `app/judge.tsx`, `app/candidate.tsx`, `app/login.tsx`)
All private portal views are code-split via `React.lazy` + `Suspense` (`LazyFallback`) to keep the public bundle fast:
- **Admin ERP (`AdminPortalView.tsx`):**
  - `OverviewSection`: Live KPI dashboard and festival status.
  - `FestivalSection`: Institution metadata, `tenants.modules_json` public module toggles (`results`, `leaderboard`, `schedule`, `programs`, `gallery`, `downloads`, `candidate_search`), and `tenants.branding_json` accent controls.
  - `ProgramsSection`: Categories, competition items, scoring criteria, scoring rule revisions, search/filters, and `25/page` pagination.
  - `TeamsSection`: Team creation, color/code management, and team-leader assignments.
  - `SchedulesSection`: Stage scheduling with `preview_schedule_conflicts` RPC checks, topic management, and stage status ops.
  - `CandidatesSection`: Search/filters (`25/page`), **Bulk CSV / TSV Importer** (`CandidateCsvImporter.tsx`), **Auto-Assign Chest Numbers** (sequential or category-grouped `101+`, `201+`), automatic URL-safe `slug` sync on `updateCandidate`, unit transfers with rollback logs, and printable **QR Chest Cards** (`CandidateChestCardsPrint.tsx` using `https://quickchart.io/qr`).
  - `JudgesSection`: Judge directory, schedule assignments, and approval-gated `judge_tokens`.
  - `ResultsSection`: Judge mark tabulation, inline winner editing, publish toggles, grace marks workflow, search/filters (`25/page`).
  - `MediaAndUsersSection`: Supabase Storage `gallery` uploads (including `downloads` label preset for brochures), public announcements, and portal user/role management (`25/page`).
  - `AdminReportsTab`: 13 printable `@media print` & CSV reports (Program Participants, Team Items, Participant Slips, Team Results, Master/Venue/Team/Blank Schedules, Team Attendance, Chance Sheet, **Blind Judge Evaluation Sheet**, **Team Standings**, and **A4 4-up / A3 20-up QR Chest Cards**).
  - `AdminJsonTerminalTab`: Batch JSON command runner (`src/lib/adminJsonRunner.ts`) for rapid admin operations.
- **Team Portal (`/team`):** Team leader roster & entry registration.
- **Judge Portal (`/judge`):** Token-authenticated blind code-letter scoring interface.
- **Candidate Portal (`/candidate`):** Automatically links the signed-in user (by phone, email/username, or name) to their personal chest number, registered stage schedule, and medal results.

---

## 2. Customizing Details, Text & Brand Assets

- **Institution, Contacts, Dates & Palette:** Edit `src/config/festival.ts`.
- **UI Copy:** Edit `src/config/i18n.ts`.
- **Poster Templates & Fonts:** `public/poster-templates/template-{1..6}.webp` and `public/fonts/poster/{orbitron,poppins}-*.ttf`.
- **Showcase Background & Brand Assets:** `public/showcase/main-bg.webp`, `public/brand/logo.webp`, `public/brand/logo.svg`, `public/brand/og-banner.png`, `public/brand/favicon.png`, `public/brand/icon-{192,512}.png`.
- **Styles & Print Rules:** `global.css` (organic `.sibaq-orb`, `.conso-cream-pill`, dual marquee keyframes, and `@media print` black-on-white sheet styles).

---

## 3. Local Preview on Termux (Android)

Because Android shared storage (`/storage/emulated/0/`) does not support POSIX symlinks, `package.json` invokes `node node_modules/...` directly, and `metro.config.js` / `metro-worker-transformer.js` activate a `lightningcss` fallback **only when `process.platform === "android"`**.

```bash
cd /storage/emulated/0/my-fest-platform
npm run web
```

Open `http://localhost:8081` in your browser once Metro is listening.

---

## 4. Production Build & Vercel Deployment

### A. Typecheck & Export Web Bundle
```bash
cd /storage/emulated/0/my-fest-platform
npm run typecheck
npm run build:web
```
Exports the static SPA bundle (with lazy portal chunks preserved) into `dist/`. On Linux/Vercel (`process.platform === "linux"`), Metro uses native `lightningcss` directly.

### B. Deploy to Vercel
`vercel.json` is preconfigured with:
- **Install Command:** `npm install`
- **Build Command:** `npm run build:web`
- **Output Directory:** `dist`
- **SPA Rewrites:** Public routes (`/results`, `/leaderboard`, `/programs`, `/schedule`, `/candidate-search`, `/gallery`, `/downloads`, `/login`, `/admin`, `/team`, `/judge`, `/candidate`) rewrite cleanly to `/index.html`, while static assets (`/brand/*`, `/showcase/*`, `/poster-templates/*`, `/fonts/*`, `/_expo/*`) are cached immutably.

Set these environment variables in Vercel Project Settings (or `.env` locally):
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_DEFAULT_TENANT_SLUG` (`alif-2k26`)
- `EXPO_PUBLIC_DEFAULT_TENANT_ID` (`00000000-0000-4000-8000-000000000001`)

---

## 5. Supabase Database, RPCs & RLS

Migrations live in `supabase/migrations/` (`001_core_multi_tenant.sql` through `006_storage.sql`, plus `supabase/seed.sql`).
All public reads run against tenant-scoped RPCs and views (`get_public_snapshot`, `get_public_leaderboard`, `get_public_published_results`, `get_public_schedules_scoped`, `vw_public_participants`, `vw_public_results`) while respecting Row-Level Security policies across all tenant tables.
