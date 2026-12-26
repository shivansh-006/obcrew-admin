# OBCREW ADMIN — UI/UX & Codebase Audit

**Audit Date:** 2026-12-26  
**Codebase:** `obcrew-admin` (Next.js 16.2.6, React 19.2.4, TypeScript 5, Tailwind CSS 3.4.14)

---

## 1. Repository & Stack Inventory

| Layer | Technology / Files | Notes |
|---|---|---|
| Framework | Next.js 16.2.6 App Router (`app/`) | React 19.2.4, Strict Mode enabled |
| Styling | Tailwind CSS 3.4.14 + `tailwindcss-animate`, `app/globals.css`, `tailwind.config.js`, `lib/theme.ts` | Local fonts `geist-variable.woff2` and `microgramma-bold.otf` via `next/font/local` (`lib/fonts.ts`) |
| State & Data | `@tanstack/react-query` v5 (`components/providers/QueryProvider.tsx`), `zustand` v5 (`store/auth.store.ts`, `store/useSpatialTelemetryStore.ts`) | Memory-only JWT access token + HttpOnly refresh cookie + BroadcastChannel cross-tab sync |
| Forms & Validation | `react-hook-form` + `zod` + `@hookform/resolvers` | Used in KYC detail document/final rejection forms |
| Visualization & Map | `leaflet` + `react-leaflet` v4, `socket.io-client` v4, `recharts` v2.13.0 | `recharts` is installed in `package.json` but currently unused in any component |
| Motion & Icons | `framer-motion` v11.11.0, `lucide-react` v0.453.0, `@radix-ui/react-dialog` | Framer Motion currently only used on `/admin/vendors` |
| Tests | Vitest v5.1.1 (`tests/*.test.ts`) | 7 test files, 48 tests passing; baseline `tsc --noEmit` & `eslint` clean |

---

## 2. Route & Component Map

1. **`/login` (`app/login/page.tsx`)** — Split-screen authentication with dark radar SVG panel + frosted glass login card. Uses `useAuth().loginWithCredentials` and `useAuthStore`. Handles `?expired=1`, `?unauthorized=1`, and validated `?next=` redirects.
2. **`/admin` (`app/admin/layout.tsx`, `app/admin/page.tsx`)** — Protected shell (`Sidebar`, `Header`) + Operations Hub using `ob-hero-glass`, `ob-clay-card`, `ob-glass-surface`, `ob-clay-row`. Fetches driver/mechanic counts, surveillance summary, open incidents, pending KYC, billing summary, and recent ledger rows.
3. **`/admin/bookings` (`app/admin/bookings/page.tsx`)** — Dispatch Operations table, `BookingStatusBadge`, `BookingDetailsModal`, `CancelBookingModal`. Uses `useAdminBookingsQuery`, `useBookingDetailQuery`, `useCancelBookingMutation`.
4. **`/admin/crew` (`app/admin/crew/page.tsx`)** — Dual-tab Crew Management (`PendingKycReviewSection`, `ActiveCrewRosterSection`, `CrewProfileDrawer`, `CrewStatusActionModal`).
5. **`/admin/crew/[id]` (`app/admin/crew/[id]/page.tsx`)** — Individual Crew KYC Verification with `ReadinessChecklist`, `DocumentRow`, `FinalDecisionCard`, `DocumentViewerModal` (zoom, PDF iframe, selfie side-by-side compare, keyboard shortcuts).
6. **`/admin/vendors` (`app/admin/vendors/page.tsx`)** — Corporate Fleet Agencies directory using `KpiCard` and Framer Motion cards. **Audit Finding: Missing from `Sidebar.tsx` navigation!**
7. **`/admin/vendors/[id]` (`app/admin/vendors/[id]/page.tsx`)** — Agency profile, masked bank info, adjudication desk, document review/preview, fleet workforce roster, `InviteDriverModal`. Uses `window.confirm` and `window.prompt`.
8. **`/admin/live-map` (`app/admin/live-map/page.tsx`)** — Spatial Telemetry map (`SpatialMap`, `MapControls`, `CrewDetailsDrawer`) backed by `useAdminSurveillance` Socket.IO `/admin-surveillance` and `fetchActiveDispatches`.
9. **`/admin/settlements` (`app/admin/settlements/page.tsx`)** — Payouts & Ledgers across 3 tabs (`PENDING_PAYOUTS`, `PAYOUT_RECORDS`, `GLOBAL_LEDGER`), `PayoutConfirmationModal` (RazorpayX Auto + Manual Record), `CrewPayoutHistoryDrawer`, CSV export.
10. **`/admin/incidents` (`app/admin/incidents/page.tsx`, `components/incidents/IncidentsDesk.tsx`)** — Quality & Incidents desk with `IncidentDetailModal` and `DisputeResolutionModal`. Uses `alert()` on quick review error.

---

## 3. Identified UI/UX & Architectural Issues

### A. Visual System Fragmentation
- **Two competing visual languages coexist:** `/login`, `/admin`, `/admin/settlements`, `Sidebar`, `Header`, and `KpiCard` use the newer `ob-glass-surface` / `ob-clay-card` / `#101817` ink palette, whereas `/admin/bookings`, `/admin/crew`, `/admin/vendors`, `/admin/live-map`, `/admin/incidents`, and most modals/drawers still use flat white boxes (`bg-white border-[#A3B197]/45 shadow-sm`), older `#2A2720` headings, and low-contrast `#78857F` secondary text on white.
- **No unified UI primitive library:** Only `KpiCard.tsx` and `BookingStatusBadge.tsx` exist under `components/ui/` and `components/booking/`. Buttons, inputs, selects, tabs, modals, drawers, pagination, empty states, error states, and table containers are re-implemented with inconsistent classes on every single page.

### B. Typography & Contrast
- `#78857F` on `#FFFFFF` gives a contrast ratio below WCAG AA (~3.6:1) for small 10px–12px metadata and table headers. Shifting secondary text on light surfaces to `#465851` / `#52645D` and on dark surfaces to `#A5B7AE` solves readability.
- Microgramma Bold is sometimes applied to tiny 10px labels where Geist uppercase tracking is cleaner and far more legible.

### C. Missing Navigation & Discoverability
- `/admin/vendors` has no entry in `components/layout/Sidebar.tsx`, making Vendor Agencies unreachable from the sidebar without typing the URL.
- Header search bar routes `OB-...` to `/admin/bookings?search=...` and other queries to `/admin/crew?tab=roster&search=...`, which is great, but lacks keyboard shortcut hint (`/` or `⌘K` focus) and clear button.

### D. Interaction & Dialog Inconsistencies
- `app/admin/vendors/[id]/page.tsx` uses blocking native `window.confirm()` for agency approval/suspension and `window.prompt()` for document rejection reasons.
- `components/incidents/IncidentsDesk.tsx` uses native `alert()` if quick review fails.
- Custom modal overlays lack consistent Escape-key handling, uniform padding, focus styles, and animated enter/exit transitions.
- Toast notifications exist only locally in `bookings/page.tsx` instead of a unified system.

### E. Data Visualization & Spatial Presentation
- `/admin` lacks a visual GMV / commission / payout distribution chart despite `recharts` being installed and billing data already fetched.
- `/admin/live-map` renders Leaflet inside a plain white card rather than a deep charcoal spatial command viewport with refined dark HUD overlays, crisp legend, and high-contrast drawer.

### F. Mobile & Responsive Gaps
- Wide tables (`bookings`, `crew roster`, `settlements`, `vendors/[id]`) rely solely on horizontal scroll without mobile-friendly card summaries or compact responsive header controls.
- `Header` search input (`w-52`) + `Live Operations` badge + bell can crowd `360px` viewports.
- Global scrollbars outside `.custom-scrollbar` containers are unstyled.
- `prefers-reduced-motion` is handled in `globals.css` and `vendors/page.tsx`, but needs systematic enforcement across all Framer Motion transitions and CSS animations.

---

## 4. Strict Preservation Contract

All existing endpoints, payload schemas, Zod validators, JWT claim hydration, `useAuthStore` memory-only token policy, `BroadcastChannel` sync, `apiFetch` Web Lock refresh, React Query keys/invalidations, Socket.IO `/admin-surveillance` events, coordinate bounds validation, CSV exports, and route paths remain **100% intact**.
