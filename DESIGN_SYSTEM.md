# OBCREW ADMIN — Enterprise Design System Specification

## 1. Design Philosophy Allocation

Rather than applying every visual trend everywhere, each philosophy has a dedicated architectural role:

| Philosophy | Role in OBCREW Admin |
|---|---|
| **Deep Charcoal Command** | Sidebar (`#0E1715`), Command Hero Banners (`#101817` → `#172522`), Login Telemetry Radar Panel (`#0B1211`), Spatial Map HUD |
| **Restrained Lime Accent** | `#D5E24A` reserved strictly for primary action triggers, active navigation state, driver radar markers, active telemetry indicators, and focus rings |
| **Frosted & Light Mineral Surfaces** | Lighter translucent mineral/slate-tinted white surfaces (`#F6FAF7` / `rgba(255,255,255,0.84)`) on the `#D2DFD7` ambient canvas for data-heavy tables, KYC document inspection, ledgers, and forms—preventing dark-mode eye fatigue |
| **Neumorphism & Skeuomorphism** | Tactile recessed inputs (`inset` depth), raised button bevels, physical switch/radio controls, and realistic press states (`scale(0.985)`) |
| **Claymorphism** | Soft inflated `KpiCard` surfaces, rounded floating `ob-clay-icon` containers, and elevated list rows (`ob-clay-row`) |
| **Glassmorphism & Liquid Glass** | Sticky `Header`, modal/drawer shells, pointer-reactive specular sheen on `/login`, subtle top-edge light reflections (`inset 0 1px 0`) |
| **Brutalism & Minimalism** | High-contrast tabular KPI figures (`Microgramma Bold` + `tabular-nums`), sharp data alignment, disciplined whitespace, zero clutter |
| **Bento Grid** | Modular asymmetric command grids on `/admin` and detail inspection modals |
| **Spatial UI** | Z-layered telemetry HUD over Leaflet map, radar sweep, 5km radius ring, and docked crew surveillance drawer |

---

## 2. Color & Surface Tokens

### Brand & Command Surfaces
- `--ob-void: #0B1211` — Deepest telemetry backdrop (Login radar, map HUD backdrop)
- `--ob-dark: #101817` — Primary command surface & high-contrast primary ink
- `--ob-charcoal: #172421` — Elevated dark command panel / active dark pill
- `--ob-charcoal-soft: #22322E` — Dark interactive hover surface

### Ambient Canvas & Data Surfaces (Fatigue-Free Data Layer)
- `--ob-canvas: #D2DFD7` — Ambient mineral sage backdrop with subtle radial light fields
- `--ob-surface-elevated: rgba(255, 255, 255, 0.86)` — Primary cards & table containers
- `--ob-surface-tint: #EAF2EE` — Table headers, recessed panels, subtle chips
- `--ob-surface-row: rgba(255, 255, 255, 0.72)` — Interactive list rows

### Accents & Semantics
- `--ob-lime: #D5E24A` / `--ob-lime-hover: #C8D63B` — Signature OBCREW primary action & telemetry highlight
- `--ob-sage: #839D92` — Structural muted accent
- `--ob-ink: #101817` — Primary text on light surfaces
- `--ob-ink-secondary: #394A43` — Secondary body text (WCAG AA+ on light surfaces)
- `--ob-muted: #52645D` — Muted labels/metadata (≥4.8:1 contrast on white)
- `--ob-text-light: #F3F7F4` / `--ob-text-light-muted: #A5B7AE` — Text on dark command surfaces
- `--ob-success: #1B744C` (bg tint `rgba(27, 116, 76, 0.12)`)
- `--ob-warning: #D9861C` / text `#93550B` (bg tint `rgba(233, 154, 53, 0.16)`)
- `--ob-danger: #C83731` (bg tint `rgba(200, 55, 49, 0.12)`)
- `--ob-info: #1E5F74` (bg tint `rgba(30, 95, 116, 0.12)`)

---

## 3. Typography Scale

- **Body & UI Controls:** `Geist Sans` (`--font-geist-sans`) — clean, neutral, highly legible for tables, forms, notes, and dense ledgers.
- **Selected Display, Branding, Section Titles & KPI Figures:** `Microgramma Bold` (`--font-microgramma`) — used intentionally for page titles, KPI numbers (`tabular-nums`), brand marks, and command headings. Never used for long paragraphs or 10px dense table cells.

| Token | Font | Size | Weight | Usage |
|---|---|---|---|---|
| `display-hero` | Microgramma | `1.5rem` (24px) | 700 | Command hero & login titles |
| `heading-page` | Microgramma | `1.25rem` (20px) | 700 | Page headers |
| `heading-section` | Microgramma | `0.875rem` (14px) | 700 | Bento panel headings |
| `kpi-value` | Microgramma | `1.625rem–1.875rem` | 700 | `tabular-nums` KPI readouts |
| `label-micro` | Geist | `0.65rem` (10.5px) | 700 | Uppercase tracked table/section kickers (`tracking-[0.09em]`) |
| `body-sm` | Geist | `0.75rem–0.8125rem` | 400–600 | Table cells, inputs, metadata |

---

## 4. Elevation, Radius & Motion Tokens

- **Radii:** `rounded-xl` (12px) for inputs/buttons/chips; `rounded-2xl` (16px) for KPI cards & nested panels; `rounded-[22px]`–`rounded-[24px]` for main bento shells & modals.
- **Borders:** `1px solid rgba(255, 255, 255, 0.82)` paired with subtle outer hairline `rgba(16, 24, 23, 0.08)` on light glass; `rgba(255, 255, 255, 0.12)` on dark command surfaces.
- **Motion Timing (`lib/motion.ts`):**
  - `easeOutExpo`: `[0.22, 1, 0.36, 1]`
  - `duration.fast`: `0.15s` (hover/press, tooltips)
  - `duration.base`: `0.22s` (card reveals, modals, drawers)
  - `duration.slow`: `0.35s` (page route transitions)
  - Global `MotionConfig reducedMotion="user"` + CSS `@media (prefers-reduced-motion: reduce)` disables transforms/loops cleanly.

---

## 5. Standardized UI Primitives (`components/ui/`)

1. `Button.tsx` — Variants: `lime` (primary CTA), `charcoal` (command dark), `secondary` (glass light), `ghost`, `success`, `danger`, `outline-danger`; sizes: `xs`, `sm`, `md`, `lg`, `icon`; built-in loading spinner state.
2. `Badge.tsx` — Variants: `neutral`, `lime`, `charcoal`, `emerald`, `amber`, `rose`, `cyan`; optional live pulsing dot.
3. `Surface.tsx` — `Surface` (`glass`, `clay`, `charcoal`, `inset`, `data`), `SurfaceHeader`, `SurfaceTitle`.
4. `KpiCard.tsx` — Claymorphic metric card with floating clay icon, `tabular-nums` KPI figure, skeleton loading, and subtle hover lift.
5. `FormControls.tsx` — `Input`, `Textarea`, `Select`, `SearchInput`, `Checkbox`, `Switch`, `RadioCard`, `FormField` with tactile recessed styling, validation message slot, and accessible focus rings.
6. `Tabs.tsx` — Accessible segmented pill tabs (`dark-pill` or `glass`) with optional count badges and keyboard arrow navigation.
7. `Modal.tsx` — `Modal`, `ConfirmDialog` (replaces native `confirm`/`prompt`/`alert`), `Drawer` (slide-over right panel with Escape + backdrop blur + Framer Motion).
8. `DataTable.tsx` — Unified table shell, sticky/clean header, hoverable rows, responsive mobile support, `Pagination`, `EmptyState`, `ErrorState`, `Skeleton`.
9. `PageHeader.tsx` — Consistent command-styled header across all operational pages with optional breadcrumbs, live badge, and right-aligned action slots.
10. `Feedback.tsx` — `Tooltip`, `Popover`, `StatusIndicator`, `Spinner`, and `ToastProvider` / `useToast` for non-blocking action confirmations and errors.
