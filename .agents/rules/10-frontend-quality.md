# Frontend architecture and visual standards

## Architecture (must scale from one branch to many regions)
- Routes are thin. Logic lives in src/features/<feature>/ (components/, queries.ts, schemas.ts, hooks/, types.ts). Shared UI in src/components/ui, layout in src/components/layout, motion in src/components/motion, 3D in src/components/three.
- Server Components by default. "use client" only for interactivity, Realtime, geolocation, offline, charts and 3D.
- Reads: server-only query functions using the server client with the user's session, returning typed DTOs from src/types/database.ts. No `any`. No fetching in useEffect when a Server Component can do it.
- Lists use server-side pagination (.range), filters in URL search params, page size 25. Never load all cases into the browser.
- Writes: only what docs/BACKEND_CONTRACT.md allows (listed direct inserts and columns, listed RPCs, collectPayment, /api/notes/transcribe). Show the database's message on failure.
- Every route group has loading.tsx, error.tsx, not-found.tsx. Every list has skeleton, empty and error states. Every action has pending, success and failure feedback.
- One formatting module: INR via Intl en-IN, IST dates, tabular numerals for money.
- Realtime: one hook per table with cleanup, never in a server component.

## Visual standard (must not look template-built)
- Follow docs/DESIGN.md exactly. Add no colors, fonts or radii that are not in the tokens. If something is missing, propose it in the plan first.
- Hierarchy comes from type scale, weight and spacing, not boxes everywhere. 4/8 px spacing scale. One accent color. Status colors are semantic and always paired with text or an icon.
- Agent app: one-handed, 44 px+ touch targets, bottom navigation, designed at 390 px first. Manager and executive: compact, scannable tables with sticky headers.
- Lucide icons only. No emoji, no stock illustrations, no gradient blobs, no generic hero, no glassmorphism everywhere.
- Copy is specific and plain ("3 of 3 contacts used today", never "Oops!"). Respectful, fair-practice tone.

## Motion
- Use the `motion` library (import from "motion/react"). 150-300 ms, ease-out, transform and opacity only. Allowed: section entrances, list stagger (max 12 items), sheet and dialog transitions, count-up on dashboard numbers (must END on the exact real value), a subtle highlight when a Realtime update arrives (for example a case turning Paid).
- Respect prefers-reduced-motion by disabling non-essential animation. Nothing may delay reading or input. No looping animation on screens where an agent works.

## 3D (optional, only after the core phases are accepted)
- Allowed only: login hero (desktop) and an executive "branch skyline" (bar per branch: height = overdue amount, color = collection rate) that always has a data-table fallback. Never in the agent app.
- Use three and @react-three/fiber (verify React 19 support, pin versions). Procedural geometry and plain lights only: NO external models, textures, HDRI or CDN assets. Load with next/dynamic (ssr: false), behind NEXT_PUBLIC_ENABLE_3D !== "false", only when WebGL exists, viewport >= 1024 px and reduced-motion is off; otherwise render the fallback. frameloop="demand" for charts, DPR capped at 1.5, dispose on unmount. Pages that do not use 3D must not download it.

## Performance and accessibility
- Targets: Lighthouse mobile >= 90 on /login and /agent, no layout shift when data loads, fonts via next/font (self-hosted).
- WCAG AA contrast, visible focus, labelled controls, keyboard-complete dialogs and sheets, aria-live for async status, semantic tables, every chart has a text or table alternative.

## Offline and PWA (agent app)
- Hand-written public/sw.js that caches ONLY static assets and an /offline page. Never cache API calls, Supabase responses or authenticated HTML.
- Offline data lives in IndexedDB (Dexie): only the signed-in agent's own assigned cases and their unsynced queue, expiring after 24 h and wiped at sign-out. Queue items use client-generated ids and go through sync_agent_batch in recorded order.