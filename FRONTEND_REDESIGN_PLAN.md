# OBCREW ADMIN — Frontend Redesign Implementation Plan

## Objective
Unify every route, shell, modal, drawer, table, form control, and micro-interaction under the hybrid OBCREW Enterprise Command Design System while preserving 100% of existing API contracts, auth logic, Zustand stores, React Query keys, and Socket.IO telemetry.

---

## Step-by-Step Execution Plan

### Phase 3: Global Design System & Primitives
1. **CSS & Tailwind Tokens (`app/globals.css`, `tailwind.config.js`, `lib/theme.ts`)**
   - Define structured CSS custom properties for deep charcoal surfaces, lighter data surfaces, high-contrast ink/muted tokens, borders, shadows, and global custom scrollbars.
   - Add helper surface classes (`.ob-command-banner`, `.ob-data-surface`, `.ob-inset-panel`, `.ob-input`, `.ob-focus-ring`) and full `prefers-reduced-motion` support.
2. **Motion & App Providers (`lib/motion.ts`, `components/providers/MotionProvider.tsx`, `components/ui/ToastProvider.tsx`, `app/layout.tsx`)**
   - Wrap app in `<MotionConfig reducedMotion="user">` and `<ToastProvider>` while preserving `<QueryProvider>`.
3. **Reusable UI Component Library (`components/ui/`)**
   - Build `Button`, `Badge`, `Surface`, `KpiCard`, `FormControls` (`Input`, `Textarea`, `Select`, `SearchInput`, `Checkbox`, `Switch`, `RadioCard`, `FormField`), `Tabs`, `Modal` + `ConfirmDialog` + `Drawer`, `DataTable` + `Pagination`, `PageHeader`, `EmptyState`, `ErrorState`, `Skeleton`, `Tooltip`, `StatusIndicator`.

### Phase 4: Login Screen Redesign (`app/login/page.tsx`)
- Elevate the split-screen command entrance:
  - Left 50% `#0B1211` spatial fleet radar with crisp telemetry coordinates, dual-channel driver/mechanic blips, animated radar sweep, and waypoint telemetry cards (using `prefers-reduced-motion` safety).
  - Right 50% ambient sage depth field with restrained lime/obsidian lighting orbs, Falcon crest seal, and pointer-reactive liquid-glass login card.
  - Use standardized tactile inputs, password visibility toggle, clear inline states for `?expired=1`, `?unauthorized=1`, and login errors, and preserved `loginWithCredentials` + `nextTarget` validation.

### Phase 5: Dashboard Shell (`app/admin/layout.tsx`, `components/layout/Sidebar.tsx`, `components/layout/Header.tsx`)
- **Sidebar (`#0E1715` deep charcoal glass):**
  - OBCREW brand mark + "COMMAND CENTRE" subtitle, collapsible desktop mode (`w-[17rem]` ↔ `w-[4.75rem]` with tooltips), active lime indicator (`layoutId` animated pill or crisp lime highlight), **added Vendor Agencies (`/admin/vendors`) under Workforce Management**, refined user profile card with role badge and logout button, smooth mobile drawer with Escape close.
- **Header (sticky frosted glass):**
  - Responsive global search bar (`Search crew, phone, or OB-…`) with clear button and `/` shortcut focus, live route breadcrumb/context pill, `Live Operations` status indicator, safety/incidents notification link, and mobile drawer trigger without overflow at `360px`.
- **Page Transition Wrapper:** Subtle Framer Motion page entrance in `app/admin/layout.tsx`.

### Phase 6: Operational Pages Redesign
1. **Operations Hub (`/admin` — `app/admin/page.tsx`)**
   - Bento Grid layout: Command Hero banner, 3 workforce/incident KPI cards, 4 financial cycle KPI cards, a real-data **Recharts Financial Split & Settlement Overview chart** (visualizing Cycle vs All-Time GMV, Commission, Pending, Settled directly from `billingQuery` — zero fake numbers!), Pending Crew KYC queue, and Recent Settlements feed.
2. **Dispatch Operations (`/admin/bookings` — `app/admin/bookings/page.tsx`, `components/booking/*`)**
   - Unified `PageHeader`, 5 responsive status KPI cards, glass filter bar (Search, Status, Service Type, Date Mode + Custom Range, Reset), lighter high-legibility `DataTable` with mobile card layout below `md`, unified `BookingStatusBadge`, redesigned `BookingDetailsModal` (with visual step timeline and fare breakdown bento) and `CancelBookingModal`.
3. **Crew Management (`/admin/crew` & `/admin/crew/[id]`)**
   - Standardized `PageHeader` & `Tabs`, redesigned `PendingKycReviewSection` (glass pipeline cards + document status chips), `ActiveCrewRosterSection` (unified filter bar + light high-contrast roster table + mobile cards), `CrewProfileDrawer`, `CrewStatusActionModal`, and `app/admin/crew/[id]/page.tsx` + `DocumentViewerModal` (dark studio inspection viewport for KYC documents, selfie comparison, zoom controls, keyboard shortcuts, inline rejection presets).
4. **Vendor Management (`/admin/vendors` & `/admin/vendors/[id]`)**
   - Unified `PageHeader`, 3 KPI cards, glass search/status filter bar, refined agency cards with GSTIN/PAN/fleet metrics.
   - `vendors/[id]/page.tsx`: Bento corporate profile, masked settlement bank panel, Adjudication Desk, document cards with modal preview, workforce roster table, `InviteDriverModal`, and **replaced `window.confirm` & `window.prompt` with proper `ConfirmDialog` modals**.
5. **Live Fleet Surveillance (`/admin/live-map` — `app/admin/live-map/page.tsx`, `components/map/*`)**
   - Deep charcoal spatial command frame (`#0D1514`) with telemetry status pill, 3 stat HUD cards, dark glass `MapControls` filter/radius/refresh toolbar, Leaflet map with enhanced driver/mechanic DivIcons (preserving exact coordinates, OSM attribution, 5km circle, pickup-destination polyline), dark-to-light readable `CrewDetailsDrawer`, and legend footer.
6. **Settlements (`/admin/settlements` — `app/admin/settlements/page.tsx`, `components/settlements/*`)**
   - Unified `PageHeader` with month cycle picker, refresh, and CSV export; 3 KPI cards; optional real-data payout breakdown visual bar (from `pendingCrews` / `payoutRecords`); 3 unified tabs (`Pending Crew Payouts`, `Payout Records`, `Booking Split Ledgers`) with tabular-nums financial tables, mobile cards, `PayoutConfirmationModal`, and `CrewPayoutHistoryDrawer`.
7. **Quality & Incidents (`/admin/incidents` — `components/incidents/*`)**
   - Unified `PageHeader`, 4 severity/status KPI cards, glass filter bar + category dropdown, structured incident cards with distinct severity/status pills and clearly separated Resolve vs Dismiss actions, `IncidentDetailModal`, `DisputeResolutionModal`, and **replaced `alert()` with `ToastProvider` notifications**.

### Phase 12: Verification & Live Visual Audit
- Run `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.
- Start `tests/test-backend-server.ts` (or inspect live local app) and `next start -p 3060` / `next dev -p 3060`, open in headless browser/browser subagent across desktop (`1440px`, `1366px`, `1024px`) and mobile (`390px`, `360px`), verify every route visually via screenshots, test interactive flows (login, tabs, modals, drawers, map), and check console errors.
- Document all results honestly in `FINAL_IMPLEMENTATION_REPORT.md`.
