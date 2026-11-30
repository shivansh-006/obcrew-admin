---
title: "OBPARK Driver Mobile App - Phase 3 Integration Blueprint"
project: "OBPARK Chauffeur & Roadside Mobile Platform"
date: 2026-11-27
status: "Active Specification"
tags:
  - mobile-app
  - phase-3
  - google-maps
  - wallet
  - notifications
  - obsidian
---

# 📱 OBPARK Driver App — Phase 3 Multi-Part Integration Blueprint

> [!IMPORTANT]
> **Phase 3 Overview:**
> Now that the core lifecycle (Accept ➔ Arrive ➔ OTP ➔ Complete) is verified, **Phase 3** integrates Google Maps visual navigation, real-time trip earnings in the driver wallet, post-trip quality feedback, and in-app system notifications.

```mermaid
graph TD
    subgraph Phase 3: Active Operations & Financial Settlement
        P3A["<b>Part 3A: Google Maps SDK</b><br/>Visual Route & Turn-by-Turn Intent"]
        P3B["<b>Part 3B: Wallet & Earnings</b><br/>GET /crew/wallet & history"]
        P3C["<b>Part 3C: Quality & Dispute Loop</b><br/>Cancellation, Rating & Incidents"]
        P3D["<b>Part 3D: In-App Notifications</b><br/>Alert Inbox & Unread Counter"]
    end

    P3A --> P3C
    P3B --> P3D

    classDef maps fill:#e0f2fe,stroke:#0284c7,stroke-width:2px;
    classDef wallet fill:#dcfce7,stroke:#16a34a,stroke-width:2px;
    classDef quality fill:#fef3c7,stroke:#d97706,stroke-width:2px;
    classDef notif fill:#f3e8ff,stroke:#9333ea,stroke-width:2px;

    class P3A maps;
    class P3B wallet;
    class P3C quality;
    class P3D notif;
```

---

## 🗺️ Part 3A: Google Maps SDK & Navigation Engine

> [!NOTE]
> **Client-Side Ownership:** The Google Maps visual view runs entirely within the mobile app. All required coordinates are provided by `GET /bookings/:id`.

### 1. Booking Coordinates Data Contract
When an active booking is retrieved via `GET /bookings/:id`, the backend provides the exact coordinates:
```json
{
  "id": "b7891cf2-e325-4fc1-a987-9876543210ab",
  "bookingCode": "OB-2026-0042",
  "status": "ACCEPTED",
  "pickupAddress": "Gate 2, Connaught Place, New Delhi",
  "pickupLat": 28.6315,
  "pickupLng": 77.2167,
  "dropoffAddress": "Terminal 3, IGI Airport, New Delhi",
  "dropoffLat": 28.5562,
  "dropoffLng": 77.1000,
  "distanceKm": 18.5,
  "durationMinutes": 35,
  "estimatedFare": 450.00
}
```

### 2. Map Screen UI Requirements
* **Map Canvas:** Render Google Maps SDK on the active booking screen.
* **Markers:**
  * 📍 **Pickup Pin (Green):** Coordinates from `pickupLat` & `pickupLng`.
  * 🏁 **Drop-off Pin (Red):** Coordinates from `dropoffLat` & `dropoffLng` (if provided for Chauffeur).
  * 🚗 **Driver Live Pin (Blue):** Device's current native GPS location.
* **Camera Bounds:** Auto-fit the camera viewport to frame the driver’s location and the pickup pin simultaneously.

### 3. Turn-by-Turn Navigation Intent ("Navigate" Button)
Add a prominent **"Navigate"** button on the booking card. When tapped, launch the phone's native Google Maps app:

* **Android (Native Intent):**
  ```java
  Uri gmmIntentUri = Uri.parse("google.navigation:q=" + pickupLat + "," + pickupLng + "&mode=d");
  Intent mapIntent = new Intent(Intent.ACTION_VIEW, gmmIntentUri);
  mapIntent.setPackage("com.google.android.apps.maps");
  context.startActivity(mapIntent);
  ```
* **React Native / Flutter / iOS:**
  ```dart
  // URL Scheme (Cross-Platform)
  final url = 'https://www.google.com/maps/dir/?api=1&destination=$pickupLat,$pickupLng&travelmode=driving';
  launchUrl(Uri.parse(url));
  ```

---

## 💰 Part 3B: Driver Wallet & Instant Earnings

> [!TIP]
> Whenever a trip is marked `COMPLETED` in the booking engine, the backend automatically calculates the **85/15 commission split** (85% to crew, 15% platform) and immediately updates the wallet balance.

### 1. `GET /crew/wallet`
* **Purpose:** Displays total wallet balance, lifetime earnings, and pending payouts on the Driver Wallet screen.
* **Response:**
  ```json
  {
    "crewProfileId": "c210de23-457e-4efa-9820-cd37b29648d5",
    "currentBalance": 1250.00,
    "totalEarned": 2500.00,
    "totalPaid": 1250.00,
    "pendingPayout": 1250.00
  }
  ```

### 2. `GET /crew/wallet/history`
* **Purpose:** Displays an itemized ledger history of each trip.
* **Response Array:**
  ```json
  [
    {
      "id": "ledger-uuid",
      "bookingId": "b7891cf2-e325-4fc1-a987-9876543210ab",
      "grossFare": 500.00,
      "platformCommission": 75.00,
      "netCrewEarning": 425.00,
      "settlementStatus": "PENDING",
      "createdAt": "2026-11-27T10:30:00.000Z"
    }
  ]
  ```

---

## 🛡️ Part 3C: Trip Cancellation, Customer Rating & Dispute Quality Loop

### 1. `POST /bookings/:id/cancel`
* **Purpose:** Pre-trip cancellation before OTP is entered. Once a trip is `IN_PROGRESS`, cancellation is blocked.
* **Request Body:**
  ```json
  {
    "reason": "Customer vehicle not at location / customer unreachable"
  }
  ```

### 2. `POST /bookings/:id/crew-rate`
* **Purpose:** Driver submits a private 1–5 star rating for the customer after completion.
* **Request Body:**
  ```json
  {
    "score": 5,
    "comment": "Polite passenger, on time at pickup"
  }
  ```

### 3. `POST /bookings/:id/incident`
* **Purpose:** Formal dispute or safety report sent directly to the Admin Resolution Desk.
* **Request Body:**
  ```json
  {
    "type": "PAYMENT_DISPUTE",
    "description": "Passenger refused to pay cash toll charge of ₹80"
  }
  ```
  *(Supported Types: `PAYMENT_DISPUTE`, `VEHICLE_DAMAGE`, `SAFETY_ISSUE`, `RUDE_BEHAVIOR`, `OTHER`)*

---

## 🔔 Part 3D: In-App Notification Inbox

> [!NOTE]
> Standalone alerts module for dispatch invitations, admin KYC approvals, and settlement updates.

### 1. `GET /notifications`
* **Purpose:** Paginated list of user notifications.
* **Response Array:**
  ```json
  [
    {
      "id": "notif-uuid",
      "title": "KYC Approved",
      "message": "Your chauffeur documents are verified. You can now go online!",
      "isRead": false,
      "createdAt": "2026-11-27T08:00:00.000Z"
    }
  ]
  ```

### 2. `GET /notifications/unread-count`
* **Purpose:** Powers the red badge counter on the top bell icon.
* **Response:**
  ```json
  {
    "unreadCount": 3
  }
  ```

### 3. `PATCH /notifications/:id/read`
* **Purpose:** Marks an alert as read upon clicking.
* **Response:**
  ```json
  {
    "success": true
  }
  ```

---

## ✅ Phase 3 Definition of Done Checklist

- [ ] Google Maps View renders with pickup and drop-off markers using `pickupLat`, `pickupLng`, `dropoffLat`, `dropoffLng`.
- [ ] Tapping "Navigate" opens Google Maps turn-by-turn navigation without crashes.
- [ ] Wallet screen shows live balance and earnings from `GET /crew/wallet`.
- [ ] Earnings transaction history displays trip fare and 85% payout ledger.
- [ ] Post-trip screen offers a 1–5 star rating submitted to `/bookings/:id/crew-rate`.
- [ ] Notification bell reflects unread count badge and lists alerts.
