# RecoverIQ Frontend Implementation Plan (Phase 0)

Sources of truth:
- `docs/BACKEND_CONTRACT.md` (data, RPCs, API routes, roles, contact rules, hardening)
- `docs/DESIGN.md` (visual tokens, typography, spacing, component rules, accessibility)
- `docs/FRONTEND_SPEC.md` (phased delivery)
- `.agents/rules/00-guardrails.md` & `.agents/rules/10-frontend-quality.md`
- `src/types/database.ts` (generated Supabase schema)

> Note: `docs/PRD.md` is currently empty (0 bytes). All product requirements in this plan are derived from `docs/BACKEND_CONTRACT.md`, `docs/DESIGN.md`, `docs/FRONTEND_SPEC.md`, and `.agents/rules/*`.

---

## 1. Audit of Existing Frontend Code

| Area / File | Current State | Findings & Gaps |
| :--- | :--- | :--- |
| `src/app/layout.tsx` | Loads `Public_Sans` and `Geist_Mono` via `next/font/google`. | **Bug:** `publicSans` sets `variable: "--font-sans"`, whereas `src/app/globals.css` expects `--font-public-sans`. As a result, `--font-sans` resolves to an undefined variable and falls back to `system-ui`. |
| `src/app/globals.css` | Defines Tailwind v4 `@theme inline` tokens, light-only `oklch` palette, semantic status colors, sidebar colors, and `prefers-reduced-motion` rule. | **Gaps:** Missing `--shadow-overlay`, `--color-primary-hover`, `--color-destructive-foreground`, and typography scale utilities (`text-caption`, `text-title`, `text-page-heading`, `text-kpi`, `tabular-nums` helper) that existing components already reference. |
| `src/components/ui/app-shell.tsx` | Responsive shell with collapsible 240px desktop sidebar, mobile top bar with sign-out, and mobile bottom tab bar. | **Contrast Bug:** Uses `bg-sidebar` (dark teal `oklch(0.27 0.045 195)`) paired with `text-foreground` (dark ink `oklch(0.22 0.02 200)`), `border-border`, and `bg-accent text-primary` instead of `text-sidebar-foreground`, `border-sidebar-border`, `bg-sidebar-accent`, and `text-sidebar-accent-foreground`. Also references undefined `var(--shadow-overlay)`. |
| `src/components/role-shell.tsx` | Maps `agent`, `manager`, `executive` to `AppShell` nav items. | **Gap:** Uses hash links (`/agent#visits`, `/manager#team`, etc.), which do not route to dedicated pages and break `usePathname()` active-state matching. |
| `src/components/ui/button.tsx` | CVA button with `default`, `field` (48px), `sm`, `icon`, `icon-field` sizes. | **Keep + minor fix:** `bg-primary-hover` and `text-destructive-foreground` need matching tokens in `globals.css`. |
| `src/components/ui/badge.tsx` | `StatusBadge` with semantic tones (`risk-low`, `risk-medium`, `risk-high`, `risk-critical`, `info`, `paid`) + Lucide icon + label. | **Keep:** Aligns with `DESIGN.md`. Add helper mapping from backend `risk_band` / `cases.status` / `disputes.status` / `nudges.status` to `StatusTone`. |
| `src/components/ui/card.tsx` | Basic `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`. | **Keep.** |
| `src/components/ui/input.tsx` | `InputField` with label, required asterisk, `aria-invalid`, `aria-describedby`, hint, and `role="alert"` error. | **Keep + minor fix:** `text-caption` needs a utility definition in `globals.css`. |
| `src/components/ui/states.tsx` | `SkeletonBlock`, `EmptyState`, `ErrorState`. | **Keep:** Matches `DESIGN.md`. Add layout-specific skeleton presets in Phase 1. |
| `src/lib/format.ts` | `formatINR`, `formatDateTimeIST`, `formatMaskedValue`. | **Keep + extend:** Matches `en-IN` INR and `Asia/Kolkata` `"05 Jan 2027, 4:30 pm"` format. Add date-only IST helper (`formatDateIST`), relative/day-group label helper for timelines, and duration formatter (`formatDuration`). |
| `src/lib/utils.ts` | `export { cn } from "cn"`. | **Keep or standardize** to `clsx` + `tailwind-merge` (both already in `package.json`). |
| `src/app/login/page.tsx` & `login-form.tsx` | Accessible card form using `useActionState(signIn)` and `?error=no-access` handling. | **Refactor:** Improve hierarchy, fix `text-title` / `text-caption` tokens, ensure no demo passwords or PII leak, and prepare slot for optional desktop 3D hero in Phase 8. |
| `src/app/agent/page.tsx`, `manager/page.tsx`, `executive/page.tsx` | Placeholder pages calling `requireRole(...)` and rendering `EmptyState`. | **Replace** with real Server Component routes backed by typed queries, pagination, and feature modules. |
| `src/features/`, `src/hooks/`, `src/lib/ui/` | Do not exist yet. | **Create** per `10-frontend-quality.md`. |
| `public/` | Default Next.js SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`). | **Add** `manifest.webmanifest`, app icons (self-hosted), `sw.js` (Phase 4), and `/offline` fallback route. |

---

## 2. Sitemap per Role

Every role page calls `requireRole(...)` on the server as its first operation.

### Public & System Routes
- `/login` — Sign-in page (`?error=no-access` supported). Redirects signed-in users via `/`.
- `/` — Protected role router (`src/app/page.tsx`, existing).
- `/offline` — Static offline fallback page for PWA service worker (Phase 4).
- `/dev/components` — Development-only component & state showcase; returns `notFound()` when `NODE_ENV === "production"` (Phase 1).

### Field Agent (`/agent`) — Mobile-first (390px), bottom tab bar (4 items)
- `/agent` — **Cases**: Risk-sorted worklist (`case_worklist`), filters (`dpd_bucket`, `next_action`, `status`), server pagination (25/page), `"x of cap today"` indicator, offline sync banner.
- `/agent/cases/[id]` — **Case Detail**: Tabs for `Overview`, `Risk reasons`, `Timeline`, `Notes` (typed + voice), `Visits & calls`, `Promises`, `Nudges`, `Payments` (QR + link + Realtime confirmation + receipt).
- `/agent/visits` — **Visits & Calls**: Today's field activity log (`visits`, `call_logs`) + offline queue status.
- `/agent/promises` — **Promises**: Agent's open/kept/broken promises (`promises_to_pay`) sorted by `promised_date`.
- `/agent/progress` — **Progress**: Agent's own metrics (`agent_performance`) + branch ranking (`branch_leaderboard`).

### Managers (`/manager`) — Desktop-first (sidebar), L2 (branch) & L1 (region)
- `/manager` — **Portfolio**: Branch/region KPI summary (`dashboard_kpis`), filterable & server-paginated case table (`case_worklist`), quick reassign action (`reassign_case`).
- `/manager/cases/[id]` — **Case Detail**: Same tabbed view as agent, scoped by role (`L2` sees `borrower_pii`/`loan_accounts` and can `collectPayment`; `L1` sees masked fields only).
- `/manager/team` — **Team**: Agent workload (`agent_workload`), performance (`agent_performance`), and branch leaderboard (`branch_leaderboard`).
- `/manager/disputes` — **Disputes**: Disputes inbox (`disputes`) with `resolve_dispute` form (`resolved` / `rejected` + required note).
- `/manager/escalations` — **Escalations**: Broken-promise escalated cases (`status = 'escalated'`) with `reassign_case` workflow.
- `/manager/live` — **Live Field Activity**: OpenStreetMap/Leaflet map + 24h activity feed (`live_field_activity` + Supabase Realtime on `visits`).
- `/manager/learning` — **Learning Loop (L1 only; L2 redirected/403)**: `weight_proposals` review + `propose_risk_weights` / `review_weight_proposal`.

### Executive (`/executive`) — Desktop-first (sidebar), masked data only
- `/executive` — **Overview**: KPI cards (`dashboard_kpis` with `CountUp` and assumed-cost label), ageing (`dashboard_ageing`), collections by day (`collections_by_day`), optional Phase 8 3D Branch Skyline with data-table fallback.
- `/executive/branches` — **Branches**: Branch comparison (`dashboard_by_branch`), agent performance (`agent_performance`), leaderboard (`branch_leaderboard`).
- `/executive/sentiment` — **Sentiment**: `state_sentiment` and `city_sentiment` (honest `insufficient_data` state, labelled `keyword-based`).
- `/executive/learning` — **Learning Loop**: `weight_proposals` current vs proposed weights, factor evidence, approve/reject with required note.
- `/executive/audit` — **Audit Trail**: Paginated `audit_log` viewer + `verify_audit_chain()` verification banner & head hash.
- `/executive/config` — **Config & Operations**: Read-only `config` thresholds (`contact_cap`, `risk_weights`, `cost_model`, `demo_data`), plus honest empty-state placeholders for unbuilt admin features (CSV import, user administration).

---

## 3. Target Folder Structure

```text
src/
  app/
    globals.css
    layout.tsx
    page.tsx                  # existing (protected)
    loading.tsx
    error.tsx
    not-found.tsx
    offline/page.tsx          # Phase 4
    dev/components/page.tsx   # Phase 1 (dev-only, 404 in prod)
    login/
      actions.ts              # existing (protected)
      page.tsx
      login-form.tsx
    agent/
      layout.tsx
      loading.tsx
      error.tsx
      not-found.tsx
      page.tsx
      cases/[id]/page.tsx
      visits/page.tsx
      promises/page.tsx
      progress/page.tsx
    manager/
      layout.tsx
      loading.tsx
      error.tsx
      not-found.tsx
      page.tsx
      cases/[id]/page.tsx
      team/page.tsx
      disputes/page.tsx
      escalations/page.tsx
      live/page.tsx
      learning/page.tsx
    executive/
      layout.tsx
      loading.tsx
      error.tsx
      not-found.tsx
      page.tsx
      branches/page.tsx
      sentiment/page.tsx
      learning/page.tsx
      audit/page.tsx
      config/page.tsx
  components/
    role-shell.tsx
    ui/
      app-shell.tsx
      badge.tsx
      button.tsx
      card.tsx
      demo-badge.tsx
      dialog.tsx
      input.tsx
      pagination.tsx
      select.tsx
      sheet.tsx
      states.tsx
      table.tsx
      tabs.tsx
      textarea.tsx
      toast.tsx
    layout/
      page-header.tsx
      stat-card.tsx
    motion/
      primitives.tsx          # FadeIn, Stagger, CountUp, PageTransition
    three/                    # Phase 8 only
      webgl-guard.tsx
      login-hero-canvas.tsx
      branch-skyline-canvas.tsx
  features/
    cases/
      components/             # Worklist, filters, CaseDetailTabs, RiskReasons, Timeline, Notes, VisitsCalls, Promises, Nudges, Payments
      queries.ts
      schemas.ts
      types.ts
    field-activity/
      components/             # GpsCheckInSheet, CallLogSheet, NoteForm, VoiceRecorder, PromiseSheet, DisputeSheet, PaymentSheet, OfflineQueueBanner
      hooks/                  # useVoiceRecorder, useOfflineQueue
      schemas.ts
    manager/
      components/             # WorkloadTable, ReassignDialog, DisputeResolveDialog, LiveFieldMap, LiveActivityFeed
      queries.ts
      schemas.ts
    executive/
      components/             # KpiGrid, AgeingChart, CollectionsChart, BranchTable, SentimentTables, LearningLoopReview, AuditLogTable, ConfigReadOnly
      queries.ts
      schemas.ts
  hooks/
    use-realtime-table.ts
    use-online-status.ts
  lib/
    format.ts
    utils.ts
    ui/
      pagination.ts
      search-params.ts
      status-maps.ts          # StatusBadge tone/label/icon mappings, nudge blocked_reason labels
    offline/
      db.ts                   # Dexie schema (Phase 4)
      sync.ts                 # sync_agent_batch runner (Phase 4)
public/
  manifest.webmanifest        # Phase 4
  sw.js                       # Phase 4
  icons/                      # Self-hosted PWA icons (Phase 4)
```

---

## 4. Component Inventory (Keep / Refactor / Replace / Add)

| Component / Module | Action | Notes |
| :--- | :--- | :--- |
| `src/lib/format.ts` | **Keep & Extend** | Keep `formatINR`, `formatDateTimeIST`, `formatMaskedValue`; add `formatDateIST`, `formatDayGroupIST`, `formatDurationSeconds`, `formatPercent`. |
| `src/components/ui/badge.tsx` | **Keep** | Matches `DESIGN.md` semantic rules. |
| `src/components/ui/button.tsx` | **Keep** | Add missing `--color-primary-hover` & `--color-destructive-foreground` in `globals.css`. |
| `src/components/ui/card.tsx` | **Keep** | Matches `DESIGN.md`. |
| `src/components/ui/input.tsx` | **Keep** | Add `text-caption` class in `globals.css`. |
| `src/components/ui/states.tsx` | **Keep** | `SkeletonBlock`, `EmptyState`, `ErrorState`. |
| `src/components/ui/app-shell.tsx` | **Refactor** | Fix dark-on-dark sidebar contrast (`text-sidebar-foreground`, `bg-sidebar-accent`, `border-sidebar-border`), support active-route matching for sub-routes, accept optional `demoMode` badge & offline status slot. |
| `src/components/role-shell.tsx` | **Refactor** | Replace `#hash` links with real role sub-routes; split L1 vs L2 nav items (Learning Loop only for L1). |
| `src/app/login/page.tsx` & `login-form.tsx` | **Refactor** | Keep `signIn` action and `?error=no-access` handling; refine layout, typography, and Phase 8 3D slot. |
| `src/app/{agent,manager,executive}/page.tsx` | **Replace** | Replace placeholders with real Server Components + feature modules. |
| `src/components/ui/{select,textarea,tabs,sheet,dialog,table,toast,pagination,demo-badge}.tsx` | **Add (Phase 1)** | Built with `radix-ui` primitives already installed, styled strictly to `DESIGN.md` (44px+ targets, 8px/12px radius, no shadows except dialogs/sheets/sticky bars). |
| `src/components/motion/primitives.tsx` | **Add (Phase 1)** | `FadeIn`, `Stagger` (max 12 items), `CountUp` (exact end value), `PageTransition`, all respecting `prefers-reduced-motion`. |
| `src/components/three/*` | **Add (Phase 8)** | Optional `LoginHeroCanvas` and `BranchSkylineCanvas` behind `WebGLGuard` + `next/dynamic`. |

---

## 5. Data Queries & Mutations Mapped to Backend Contract

All reads use `src/lib/supabase/server.ts` (user session + RLS). `admin.ts` is never imported in UI code.

| Screen / Feature | Contract Views / Tables (Reads) | Contract Writes / RPCs / APIs | Role & PII Rules |
| :--- | :--- | :--- | :--- |
| **Shell / Global** | `config` (`key = 'demo_data'`) | — | Show `DemoDataBadge` when `demo_data === true`. |
| **Agent Worklist** (`/agent`) | `case_worklist` (`.range`, `risk_score desc`, filters: `dpd_bucket`, `next_action`, `status`) | — | Agent sees only assigned cases; show `contacts_today` / `contact_cap`. |
| **Case Detail** (`/agent/cases/[id]`, `/manager/cases/[id]`) | `case_worklist`, `cases`, `risk_scores` (newest), `case_events`, `borrower_notes`, `visits`, `call_logs`, `promises_to_pay`, `nudges`, `payments`, `disputes`, `case_sentiment`; plus `borrower_pii` & `loan_accounts` **only** for `agent` and `l2_manager`. | Direct inserts (with `crypto.randomUUID()`): `visits`, `call_logs`, `borrower_notes`, `promises_to_pay`, `disputes`. Server action: `collectPayment(caseId, amount)`. API: `POST /api/notes/transcribe`. Realtime: `cases`, `payments`. | Disable contact actions outside `08:00–19:00` IST or when `contacts_today >= contact_cap` or `status in ('paid','closed')`. Display DB error messages as-is (`23514`, `23505`, `42501`). Render `"Anonymised (retention policy)"` when `borrower_pii.full_name === 'Anonymised'`. Never render raw PII for `l1_manager`/`executive`. |
| **Agent Visits / Promises / Progress** | `visits`, `call_logs`, `promises_to_pay`, `agent_performance`, `branch_leaderboard(30)` | `sync_agent_batch(p_items)` (offline queue, max 200) | Handle `"No recoveries in this period yet"` when all leaderboard amounts are 0. |
| **Manager Portfolio & Team** (`/manager`, `/manager/team`) | `dashboard_kpis`, `case_worklist` (paginated), `agent_workload`, `agent_performance`, `branch_leaderboard(30)` | `reassign_case(p_case_id, p_agent_id, p_reason)` | Reassign dialog lists only same-branch agents under `max_active_cases`. |
| **Manager Disputes & Escalations** | `disputes`, `case_worklist` (`status = 'escalated'`) | `resolve_dispute(p_dispute_id, p_outcome, p_note)`, `reassign_case` | Reason/note required. |
| **Manager Live Field** (`/manager/live`) | `live_field_activity` (last 24h) | Realtime subscription on `visits` | Leaflet + OpenStreetMap tiles (`https://*.tile.openstreetmap.org`). |
| **Executive Overview & Branches** | `dashboard_kpis`, `dashboard_ageing`, `collections_by_day`, `dashboard_by_branch`, `agent_performance`, `branch_leaderboard(30)` | — | Label cost metrics: `"estimated, based on assumed unit costs"`. |
| **Executive Sentiment** | `state_sentiment`, `city_sentiment` | — | Label `"keyword-based"`. Show `insufficient_data` neutrally (no color/guess). |
| **Learning Loop** (`/manager/learning`, `/executive/learning`) | `weight_proposals`, `config` (`risk_weights`) | `propose_risk_weights()`, `review_weight_proposal(p_id, p_decision, p_note)` | L1 & Executive only. Show `"Not enough outcomes yet"` when `< 10` recovered/unrecovered. |
| **Executive Audit & Config** | `audit_log` (paginated `id desc`), `config` | `verify_audit_chain()` | Executive only. Display first 12 chars of `head` hash + counts. Honest empty states for unbuilt CSV import / user admin. |

---

## 6. Package List (Exact Versions & Rationale)

All packages below are pre-approved by `.agents/rules/00-guardrails.md` and verified against `react@19.3.1` and `next@16.5.0`. Existing `package.json` dependencies (`dexie@4.4.7`, `recharts@3.11.3`, `lucide-react@1.87.0`, `radix-ui@1.8.2`, `zod@4.6.7`, `react-hook-form@7.92.0`) will be kept.

| Package | Exact Version | Phase | Why Needed |
| :--- | :--- | :--- | :--- |
| `motion` | `15.0.2` | Phase 1 | Approved animation library (`motion/react`), React 19 peer-compatible (`^19.0.0`), used for `FadeIn`, `Stagger`, `CountUp`, and sheet/dialog transitions. |
| `qrcode` | `1.5.4` | Phase 3 | Generates Razorpay `shortUrl` QR codes locally in the browser without external image/QR services (CSP & security requirement). |
| `@types/qrcode` | `1.5.6` | Phase 3 | TypeScript definitions for `qrcode` (devDependency). |
| `leaflet` | `1.9.4` | Phase 5 | Self-hosted map renderer for Manager Live Field Activity using OpenStreetMap tiles. |
| `react-leaflet` | `5.0.0` | Phase 5 | React 19 (`^19.0.0`) bindings for `leaflet`. |
| `@types/leaflet` | `1.9.23` | Phase 5 | TypeScript definitions for `leaflet` (devDependency). |
| `three` | `0.187.0` | Phase 8 | Procedural 3D WebGL scenes for optional Login hero & Executive Branch Skyline. |
| `@types/three` | `0.187.0` | Phase 8 | TypeScript definitions for `three` (devDependency). |
| `@react-three/fiber` | `9.8.2` | Phase 8 | React 19 (`>=19 <19.4`) renderer for `three`. |

> Note: `@react-three/drei` (`10.7.9`) is **not** included initially because procedural geometry, `OrbitControls` (if needed via Three.js directly), and plain lights suffice without extra bundle weight.

---

## 7. Motion & Optional, Safe 3D Plan

### Motion (`motion/react`)
- **Scope**: 150–300 ms, `ease-out`, `transform` and `opacity` only.
- **Primitives**: `FadeIn`, `Stagger` (capped at 12 children), `CountUp` (interpolates visually but always ends on the exact server number), `PageTransition`, and subtle Realtime update highlight (e.g., when a case status flips to `paid`).
- **Safety**: Every primitive checks `useReducedMotion()` and disables non-essential motion when `prefers-reduced-motion: reduce` is active. Zero looping animations on `/agent/*` screens.

### 3D (Phase 8 Only — Optional & Strictly Guarded)
1. **Feature Flag**: Gated by `process.env.NEXT_PUBLIC_ENABLE_3D !== "false"`. Setting it to `"false"` completely disables 3D rendering.
2. **Code-Splitting**: Loaded exclusively via `next/dynamic(..., { ssr: false })` inside `/login` and `/executive`. Routes that do not use 3D (`/agent/*`, `/manager/*`) never download `three` or `@react-three/fiber`.
3. **Runtime Guard (`WebGLGuard`)**: Before mounting the `<Canvas>`, verifies:
   - `typeof window !== "undefined"` and viewport width `>= 1024px` (desktop only; never on mobile/agent).
   - `window.matchMedia("(prefers-reduced-motion: reduce)").matches === false`.
   - WebGL context creation succeeds (`canvas.getContext("webgl2") || canvas.getContext("webgl")`).
   - Wrapped in a React `ErrorBoundary` + `webglcontextlost` listener that immediately falls back to the 2D/table UI if WebGL fails or crashes.
4. **CSP & Asset Safety**: Procedural geometry (`BoxGeometry`, `InstancedMesh`, edges) and plain lights only. **Zero** external `.glb`/`.gltf` models, textures, HDRI, or CDN assets.
5. **Performance & Cleanup**: `dpr={[1, 1.5]}`, `frameloop="demand"` on the Executive Branch Skyline (renders only on data/camera change, not 60fps idle loop), and explicit `.dispose()` on geometries/materials on unmount.
6. **Mandatory Fallback**: The Executive Branch Skyline always renders alongside or falls back to the accessible `dashboard_by_branch` data table.

---

## 8. Offline, Voice Notes & PWA Plan (Phase 4)

- **Dexie (`src/lib/offline/db.ts`)**: Stores only the signed-in agent's assigned cases (`case_worklist` snapshot), pending voice audio blobs (with `recorded_at` & `language`), and unsynced action queue (`visit`, `call`, `note`, `promise`) with client-generated `crypto.randomUUID()` IDs.
- **Retention & Security**: Cached cases expire after 24 hours; **all** IndexedDB stores are wiped on sign-out (`onSignOut` wrapper before `signOut()`). No PII is placed in URLs or `localStorage`.
- **Sync (`sync_agent_batch`)**: Replays queued items in `recorded_at` order (max 200 per batch). `accepted` and `duplicate` are marked synced; `rejected` items stay visible with the database error message.
- **Voice Recorder**: `MediaRecorder` auto-stops at 29s (hard limit 30s / 2MB), sends multipart form-data to `POST /api/notes/transcribe`, displays an **editable** transcript (never auto-saved), shows `"Demo transcript"` badge when `provider === 'mock'`, and offers `"Type instead"` on `502`/`503`/`429`.
- **Service Worker (`public/sw.js`)**: Hand-written, caches **only** static assets (`/_next/static/*`, icons, `manifest.webmanifest`) and `/offline`. Never caches `/api/*`, Supabase requests, or authenticated HTML pages.

---

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Font & CSS token mismatch** in `layout.tsx` / `globals.css` | Wrong font, missing `text-caption`/`text-title`/`text-page-heading`, broken sidebar contrast | Fix in Phase 1 before building any screen; verify visually on `/dev/components`. |
| **Leaflet CSS & marker icons under CSP** | Map tiles or default marker PNGs broken by CSP or missing assets | Self-host Leaflet CSS & marker icon PNGs in `public/leaflet/` (no CDN); `next.config.ts` already allows `https://*.tile.openstreetmap.org` in `img-src`. |
| **Accidental PII exposure to L1 / Executive** | Security/privacy violation | Separate query functions (`getAgentOrL2CaseDetail` vs `getMaskedCaseDetail`) enforced by role check; never query `borrower_pii` or `loan_accounts` in L1/Executive routes. |
| **Empty `docs/PRD.md`** | Ambiguity in edge-case copy or unbuilt admin screens | Rely strictly on `docs/BACKEND_CONTRACT.md` & `docs/DESIGN.md`; use honest empty states for CSV import & user admin. |
| **React 19 + `@react-three/fiber` bundle/runtime issues** | Build failure or WebGL crash on low-end devices | Verified `@react-three/fiber@9.8.2` supports `react@19.3.1`; isolated to Phase 8 behind `dynamic(..., { ssr: false })` + `WebGLGuard`. |

---

## 10. Acceptance Checklist per Phase

Every phase must pass `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `npm run guard`, followed by a stop for owner review.

- **Phase 1 (Foundation)**: Tokens & font variables fixed in `globals.css` & `layout.tsx`; sidebar contrast fixed; all UI primitives (`select`, `textarea`, `tabs`, `sheet`, `dialog`, `table`, `toast`, `pagination`, `demo-badge`), motion primitives, `useRealtimeTable`, `loading/error/not-found` boundaries, and `/dev/components` (404 in prod) complete.
- **Phase 2 (Login)**: Accessible `/login` form, `?error=no-access` handled, generic auth error, no 3D yet, clean mobile & desktop layout.
- **Phase 3 (Agent Core)**: 390px-first worklist (`case_worklist`, server pagination 25, filters, `"x of cap today"`), full tabbed Case Detail, GPS check-in, call log, typed note, promise, dispute, `collectPayment` with local `qrcode` + Realtime `Paid` transition + receipt, contact window/cap enforcement + DB error display.
- **Phase 4 (Voice, Offline, PWA)**: Voice recorder (`29s` auto-stop, editable transcript, `"Demo transcript"` badge), Dexie queue + `sync_agent_batch`, `manifest.webmanifest`, `public/sw.js` (static + `/offline` only), sign-out IndexedDB wipe.
- **Phase 5 (Manager L2 & L1)**: Team workload, paginated portfolio table, `reassign_case` dialog, disputes inbox (`resolve_dispute`), escalations, `branch_leaderboard` (honest empty state), Live Field Activity (Leaflet + OSM + Realtime `visits`).
- **Phase 6 (Executive & Trust)**: `dashboard_kpis` (`CountUp` exact values, assumed-cost label), ageing, collections by day, branch comparison, agent performance, city/state sentiment (`insufficient_data` & `"keyword-based"`), learning loop (`propose_risk_weights` / `review_weight_proposal`), `audit_log` + `verify_audit_chain()`, read-only `config`, honest empty states for CSV import / user admin.
- **Phase 7 (Polish & Hardening)**: WCAG AA & keyboard audit, responsive pass, Lighthouse mobile >= 90 on `/login` and `/agent`, empty/error audit, zero console errors, CSP report-only check on every screen, security checklist verified, short demo user guide written.
- **Phase 8 (Optional Visual Wow)**: Login 3D hero (desktop) + Executive Branch Skyline with data-table fallback, behind `NEXT_PUBLIC_ENABLE_3D` and `WebGLGuard`, zero 3D bytes on `/agent/*` and `/manager/*`.

---

## 11. Decisions Needed Before Phase 1

1. **Package installation**: Approve installing `motion@15.0.2` for Phase 1 (and confirm the exact versions listed in Section 6 for Phases 3, 5, and 8).
2. **Existing `public/*.svg` starter files**: Confirm whether to remove the unused Next.js starter SVGs (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) in Phase 1 or Phase 4.
3. **Unbuilt admin screens (`CSV import`, `User administration`)**: Confirm whether they should live as read-only placeholder tabs under `/executive/config` with honest empty states (recommended) or have dedicated nav items.
