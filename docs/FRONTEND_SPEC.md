# Frontend build plan (phases; stop for review after each)
Sources of truth: docs/BACKEND_CONTRACT.md (data and actions), docs/DESIGN.md (visuals), docs/PRD.md (requirements). Existing code from an earlier pass (src/components/role-shell.tsx, src/components/ui/*, src/lib/format.ts, pages under src/app/login, agent, manager, executive) may be refactored or replaced.

## Phase 0: Recon and plan (NO code changes)
Read all docs and audit the existing frontend. Write docs/FRONTEND_PLAN.md: sitemap per role, folder structure, component inventory (keep/refactor/replace), data queries per screen mapped to contract views and tables, package list with exact versions, motion and 3D plan, risks, and an acceptance checklist per phase.

## Phase 1: Foundation
Design tokens from DESIGN.md in globals.css, self-hosted fonts, base components (button, input, select, textarea, badge, card, tabs, sheet, dialog, table, skeleton, empty state, error state, toast), motion primitives (FadeIn, Stagger, CountUp, page transition), role-aware app shell (desktop sidebar, mobile bottom navigation), format helpers, pagination and search-param helpers, Realtime hook, Demo-data badge, loading/error/not-found boundaries, and a development-only /dev/components page (404 in production) to review everything.
Accepted when: build, lint, types and guard pass; /dev/components shows every component and state.

## Phase 2: Login
A real login page (accessible form, generic error, handles ?error=no-access). No 3D yet.

## Phase 3: Agent app core (390 px first)
Worklist from case_worklist (risk-sorted, filters for dpd_bucket, next_action, status; "x of cap today" per case) with server pagination. Case detail with tabs: Overview, Risk reasons (points per factor with detail), Timeline (case_events, friendly labels, grouped by day), Notes, Visits and calls, Promises, Nudges (blocked reasons labelled per contract), Payments. Actions: GPS check-in (handle denied permission and accuracy), call log, typed note, promise to pay, raise dispute, collect payment (amount defaults to amount_remaining, QR + copy link, "Waiting for payment confirmation" until Realtime flips the case to Paid, then receipt). Disable contact actions outside 08:00-19:00 IST or at the daily cap, with the reason shown; the database remains the authority and its messages are displayed.

## Phase 4: Voice notes, offline queue, PWA
Voice recorder using /api/notes/transcribe (30 s clips, editable transcript, never auto-save), Dexie queue with sync_agent_batch, manifest, hand-written service worker, offline indicator, per-item sync status, sign-out wipe.

## Phase 5: Manager (L2 and L1)
Team workload (agent_workload), case table with filters and pagination, reassign dialog (agents of the same branch under capacity, reason), disputes inbox with resolve form, escalations, broken promises, branch leaderboard (honest empty state), live field activity (Leaflet + OpenStreetMap tiles, feed).

## Phase 6: Executive and trust
KPI cards (CountUp ending on exact values), ageing, collections by day, branch comparison, agent performance table, city and state sentiment (insufficient_data shown honestly, labelled keyword-based), learning-loop review (current vs proposed weights, evidence, approve or reject with note), audit trail page with Verify button, read-only view of key config thresholds, Demo-data badge.

## Phase 7: Polish and hardening
Accessibility pass, keyboard paths, responsive pass, Lighthouse, bundle review, empty/error state audit, console clean, CSP report-only check on every screen, security checklist from the guardrails, short user guide for the demo.

## Phase 8 (optional): Visual wow
Login 3D hero and executive branch skyline per the 3D rules, motion polish, feature flag, fallbacks, performance budget. Only after Phases 0 to 7 are accepted.