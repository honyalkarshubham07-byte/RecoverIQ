# RecoverIQ Design System

## Principles
1. **Calm and trustworthy.** A bank officer should read this as serious software, not a startup toy.
2. **Numbers first.** Amounts, DPD and status are the hero of every screen; decoration never competes with them.
3. **One status language.** A status or risk band looks identical in the agent, manager and executive views.
4. **Field-ready.** Agent screens are designed at 390px, one-handed, in sunlight: large tap targets, high contrast.
5. **No fake data and no fake UI:** nothing that implies paid/closed unless the backend says so.

## Palette (light only for now; dark mode is out of scope)
- Canvas (background): warm off-white `oklch(0.985 0.004 95)`
- Surface (cards): white `oklch(1 0 0)`
- Ink (text): near-black blue-green `oklch(0.22 0.02 200)`
- Muted text: `oklch(0.50 0.02 200)` (must stay >= 4.5:1 on canvas)
- Border: `oklch(0.91 0.008 95)`
- Primary: deep teal `oklch(0.40 0.07 195)` (buttons, active nav, links)
- Primary hover: `oklch(0.34 0.07 195)`
- Focus ring: `oklch(0.62 0.12 195)`, 2px with 2px offset
- No purple, no gradients, no glow, no glassmorphism.

## Semantic colours (status and risk; always paired with a text label and an icon, never colour alone)
- Risk low: green `oklch(0.52 0.12 150)`
- Risk medium: amber `oklch(0.68 0.14 80)`
- Risk high: orange `oklch(0.60 0.16 50)`
- Risk critical: red `oklch(0.52 0.19 27)`
- Info / neutral status: slate `oklch(0.50 0.03 250)`
- Paid/closed (shown only when the backend says so): green, with a check icon

## Typography
- Body and headings: Public Sans (`next/font/google`), weights 400, 500, 600, 700
- Mono (account numbers, IDs): Geist Mono
- Numerals: `font-variant-numeric: tabular-nums` on every amount, DPD and count
- Scale (px): 12 caption, 14 body-sm, 16 body (mobile minimum for inputs), 18 lead, 22 title, 28 page heading, 36 KPI number
- Line height: 1.5 for body, 1.2 for headings and KPIs
- No all-caps paragraphs; small caps labels only at 12px with `+0.04em` tracking

## Spacing, radius, elevation
- Spacing: 4px base grid (4, 8, 12, 16, 24, 32, 48)
- Radius: 8px controls, 12px cards, 999px pills and badges
- Elevation: borders instead of shadows. One soft shadow only for sticky bars and dialogs.
- Mobile page padding 16px; desktop content max-width 1200px

## Components
- Buttons: 44px minimum height on mobile (48px for primary field actions), 8px radius, solid primary, outline secondary, destructive reserved for irreversible actions
- Inputs: 48px high, visible label above (never placeholder-only), error text below in destructive colour with an icon
- Cards: white surface, 1px border, 12px radius, 16px padding
- Badges: pill, tinted background + dark text + icon + label (e.g. "High risk")
- Tables (desktop managers): sticky header, row height 48px, numeric columns right-aligned
- Lists (mobile agent): full-width rows, minimum 64px, one primary line (name or masked name), one secondary line (city and DPD), amount right-aligned
- Icons: Lucide only, 20px default, 1.75 stroke, always paired with a visible label or `aria-label`

## Navigation
- Mobile (agent): bottom tab bar with 3 to 4 items, safe-area padding
- Desktop (managers, executive): left sidebar 240px, collapsible, user menu and sign-out at the bottom
- Sign-out is always reachable in two taps or fewer

## States (every screen needs all three)
- Loading: skeletons that match the final layout; no spinners over empty screens
- Empty: icon, one-line explanation, and the next action if one exists
- Error: plain-language message, retry action, never raw error text from the database

## Formatting
- Money: `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })`
- Dates and times: Asia/Kolkata, format `"05 Jan 2027, 4:30 pm"`
- Masked values are displayed as received; never reconstruct or hint at the hidden part

## Accessibility
- WCAG AA contrast, visible focus on every interactive element, tap targets >= 44px
- All form fields labelled, errors announced with `aria-live`, status never conveyed by colour alone
- Respect `prefers-reduced-motion`; motion limited to 150 to 200ms fades and slides

## Anti-patterns (reject in review)
Stock shadcn grey look, purple or blue-to-pink gradients, emoji icons, giant hero banners, card-in-card nesting, centred everything, lorem ipsum, invented numbers.
