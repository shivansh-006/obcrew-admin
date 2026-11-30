---
title: "OBCREW Admin - 4-Developer Execution Roadmap"
project: "OBCREW Admin Dashboard"
date: 2026-11-26
status: "Ready for Development"
tags:
  - obcrew
  - architecture
  - nextjs
  - roadmap
  - obsidian
---

# 🚀 OBCREW Admin — 4-Developer Parallel Execution Roadmap

> [!IMPORTANT]
> **Architectural Guarantees:**
> 1. **Zero Merge Conflicts:** Every developer owns a completely separate folder/page route.
> 2. **Dependency Hierarchy:** Ordered from **Lowest Complexity / Zero Risk (Dev 1)** to **High Complexity / Visual Telemetry (Dev 4)**.
> 3. **Backend Parity:** All target endpoints are live and verified on the Render backend (`https://ob-park-backend.onrender.com`).

---

## 🗺️ Architectural Workflow Diagram

```mermaid
graph TD
    subgraph Phase 1: Foundation
        D1["Developer 1 (Easy)<br/><b>Operations Overview Desk</b><br/>app/admin/page.tsx"]
        D2["Developer 2 (Medium-Low)<br/><b>Active Crew Roster</b><br/>app/admin/crew/*"]
    end

    subgraph Phase 2: Operations
        D3["Developer 3 (Medium-High)<br/><b>Dispatch & Bookings Desk</b><br/>app/admin/bookings/*"]
    end

    subgraph Phase 3: Spatial Engine
        D4["Developer 4 (Advanced)<br/><b>Spatial Telemetry Radar</b><br/>app/admin/live-map/*"]
    end

    D1 -.-> D3
    D2 --> D3
    D3 --> D4

    classDef easy fill:#dcfce7,stroke:#16a34a,stroke-width:2px;
    classDef med fill:#e0f2fe,stroke:#0284c7,stroke-width:2px;
    classDef high fill:#fef3c7,stroke:#d97706,stroke-width:2px;
    classDef adv fill:#fee2e2,stroke:#dc2626,stroke-width:2px;

    class D1 easy;
    class D2 med;
    class D3 high;
    class D4 adv;
```

---

## 📌 Module Breakdown & Developer Assignments

---

### 👨‍💻 Developer 1: Operations Overview & Metrics Dashboard (Easy)

> [!NOTE]
> **Ownership:** `app/admin/page.tsx`  
> **Complexity:** 🟢 **Low**  
> **Goal:** Transform the static placeholder `/admin` home screen into a live operational command dashboard with real-time aggregated metrics.

#### 1. Scope & Deliverables
* Replace all hardcoded dummy statistics (`value: '42'`, `value: '18'`, etc.) with dynamic React Query hooks.
* Add auto-refresh polling (every 30 seconds) + a manual "Refresh Metrics" action with animated feedback.
* Connect the two quick-feed widgets to display live pending reviews and recent financial settlements.

#### 2. Backend API Integration
* **`GET /admin/billing/summary`**  
  * *Data:* Total GMV, platform commission, unpaid crew earnings, and settled payouts.
* **`GET /admin/crew/pending`**  
  * *Data:* Count and top 3 newest crew profiles waiting for KYC verification.
* **`GET /admin/incidents?status=OPEN`**  
  * *Data:* Count of unresolved safety/payment disputes.
* **`GET /admin/vendors?status=PENDING_VERIFICATION`**  
  * *Data:* Count of pending fleet agencies.
* **`GET /crew/wallet/ledger/all?limit=3`**  
  * *Data:* Latest 3 tri-party settlement splits for the quick-feed table.

#### 3. Acceptance Criteria
- [ ] No hardcoded numbers or strings in `app/admin/page.tsx`.
- [ ] Loading skeleton cards display while queries are fetching.
- [ ] Clicking any quick-action card navigates cleanly to `/admin/crew`, `/admin/settlements`, or `/admin/incidents`.
- [ ] Error boundary prevents dashboard crash if one sub-service is down.

---

### 👨‍💻 Developer 2: Active Crew Directory & Roster Management (Medium-Low)

> [!NOTE]
> **Ownership:** `app/admin/crew/` (Roster Tab, Search & Profile Actions)  
> **Complexity:** 🔵 **Medium-Low**  
> **Goal:** Expand `/admin/crew` beyond just pending reviews to provide a complete searchable directory of approved drivers and mechanics with suspension controls.

#### 1. Scope & Deliverables
* Implement a top tab bar on `/admin/crew`:
  * **Tab 1: `Pending KYC Review`** (Preserve existing verified workflow).
  * **Tab 2: `Active Crew Roster`** (New Directory table).
* Search & Multi-Filter Toolbar:
  * Filter by `ServiceType` (`ALL`, `DRIVER`, `MECHANIC`).
  * Filter by `DutyStatus` (`ALL`, `ONLINE`, `OFFLINE`).
  * Filter by `OnboardingType` (`FREELANCE`, `AGENCY_AFFILIATED`).
  * Debounced search bar for Name, Phone Number, or Crew ID.
* Profile Action Drawer:
  * View crew member's lifetime metrics: Total trips completed, average customer star rating (`avgRating`), and linked agency name.
  * Account Status Toggle: Suspend / Deactivate crew member account (`PATCH /admin/crew/:id/status`).

#### 2. Backend API Integration
* **`GET /admin/crew`** (Query params: `page`, `limit`, `serviceType`, `isOnline`, `search`, `kycStatus=APPROVED`)
* **`GET /admin/crew/:id`** (Fetch complete crew detail, documents, ratings, and vehicle info)
* **`PATCH /admin/crew/:id/status`** (Body: `{"isActive": boolean, "suspensionReason"?: string}`)

#### 3. Acceptance Criteria
- [ ] Switching between *Pending* and *Active Roster* tabs preserves search and pagination states.
- [ ] Searching by phone or name responds cleanly with a 300ms debounce.
- [ ] Account suspension requires a confirmation modal with mandatory reason input.
- [ ] Driver and Mechanic badges use distinct color schemes (Cyan for Driver, Amber for Mechanic).

---

### 👨‍💻 Developer 3: Live Dispatch & Booking Operations Desk (Medium-High)

> [!NOTE]
> **Ownership:** `app/admin/bookings/` (New Route & Desk)  
> **Complexity:** 🟡 **Medium-High**  
> **Goal:** Create a real-time booking control desk to monitor customer rides and RSA mechanic breakdown jobs from dispatch through completion.

#### 1. Scope & Deliverables
* Register `"Dispatch Operations"` in `components/layout/Sidebar.tsx` under *Command Central*.
* Create `app/admin/bookings/page.tsx` containing an enterprise table with live status badges:
  * `PENDING` (Searching for crew)
  * `ACCEPTED` (Crew assigned, en route)
  * `ARRIVED` (Crew reached customer pickup/breakdown location)
  * `IN_PROGRESS` (Customer OTP verified, meter active)
  * `COMPLETED` (Job finished, fare calculated)
  * `CANCELLED` (Aborted by customer, crew, or admin)
* Detailed Trip Inspection Modal:
  * Pickup and destination locations with coordinates.
  * Customer details, assigned driver/mechanic profile, and vehicle class.
  * Fare breakdown: Base fare, surge multiplier, discount, and 85/15 commission split.
  * 4-Digit start OTP status badge.
* Emergency Admin Override:
  * Button to cancel stalled or disputed bookings (`POST /bookings/:id/cancel` with admin reason).

#### 2. Backend API Integration
* **`GET /bookings/admin/all`** or **`GET /bookings/my`** (Filters: `status`, `serviceType`, `dateRange`, `page`, `limit`)
* **`GET /bookings/:id`** (Full trip detail, timestamps, and earning ledger)
* **`POST /bookings/:id/cancel`** (Body: `{"reason": string}`)

#### 3. Acceptance Criteria
- [ ] Navigating to `/admin/bookings` from the sidebar loads within the persistent admin layout.
- [ ] Live status badges render distinct contextual colors with pulsing animation for `IN_PROGRESS` trips.
- [ ] Admin cancellation triggers an invalidation of the table and displays a toast notification.
- [ ] Supports filtering by today's date and service type (`CHAUFFEUR` vs `RSA_MECHANIC`).

---

### 👨‍💻 Developer 4: Spatial Telemetry & Interactive Live Radar (Advanced)

> [!NOTE]
> **Ownership:** `app/admin/live-map/page.tsx`  
> **Complexity:** 🔴 **Advanced**  
> **Goal:** Replace the current static placeholder with an interactive Map canvas rendering real-time vehicle telemetry across city zones.

#### 1. Scope & Deliverables
* Install and configure a production-ready mapping SDK (`leaflet` + `react-leaflet` or Mapbox GL).
* Implement dynamic GPS marker layers:
  * 🟢 **Cyan Marker:** Chauffeur Driver (Online / Available).
  * 🟠 **Amber Marker:** RSA Roadside Mechanic (Online / Available).
  * 🔵 **Pulsing Blue Marker:** Crew actively on trip (`IN_PROGRESS`).
  * ⚪ **Gray Marker:** Offline / Last known location.
* Interactive Marker Click Card:
  * Shows Driver/Mechanic Name, Phone, Service Type, Current Speed/Heading.
  * Direct action button: *"View Active Booking"* or *"Inspect Profile"*.
* Real-Time Stream / Fallback Polling:
  * Subscribe to WebSocket updates or 10-second polling against Redis GEO spatial clusters.
  * Smooth marker translation (bearing & interpolation) without page re-renders.

#### 2. Backend API & Stream Integration
* **`GET /mechanic/dispatch/candidates`** or **`GET /admin/crew/locations`**  
  * Returns active GPS points: `[{ crewId, latitude, longitude, serviceType, isOnline, activeBookingId }]`
* **WebSocket Stream:** `ws://localhost:3002` (or environment URL)  
  * Event: `socket.on('crew:location:update', (data) => updateMarker(data))`

#### 3. Acceptance Criteria
- [ ] No client-side SSR hydration errors (`use client` + dynamic import with `ssr: false`).
- [ ] Map renders centered on active operations zone (e.g. Delhi NCR / City center) with smooth zoom and pan controls.
- [ ] Clicking a marker displays vehicle telemetry popup without visual lag.
- [ ] Gracefully falls back to polling if the WebSocket server is unreachable.

---

## 📋 Summary Hand-off Matrix

| Developer | Assigned Module | Key Target Files | Complexity | Core Dependency |
| :--- | :--- | :--- | :---: | :--- |
| **Dev 1** | **Operations Overview** | `app/admin/page.tsx` | Easy | Pure Aggregation APIs |
| **Dev 2** | **Active Crew Directory** | `app/admin/crew/*` | Medium-Low | Extends `lib/crew-api.ts` |
| **Dev 3** | **Dispatch & Bookings Desk** | `app/admin/bookings/*` | Medium-High | Needs Crew & Booking Models |
| **Dev 4** | **Spatial Telemetry Radar** | `app/admin/live-map/*` | Advanced | Mapbox / Leaflet & WebSocket |

---

> [!TIP]
> **Recommended Git Branching Convention for the 4 Developers:**
> * Developer 1: `feat/dev1-admin-overview-metrics`
> * Developer 2: `feat/dev2-active-crew-directory`
> * Developer 3: `feat/dev3-dispatch-bookings-desk`
> * Developer 4: `feat/dev4-spatial-telemetry-radar`
