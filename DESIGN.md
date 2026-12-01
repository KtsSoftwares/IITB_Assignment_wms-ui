# System Design & Engineering Decisions (`DESIGN.md`)

## 1. Brief Interpretation & Scope
The goal of this exercise is to deliver a persistent, role-controlled warehouse management application for an automated 5×5 grid served by a single shuttle via transfer point `A1`. Because physical hardware integration and multi-step shuttle movement animations are explicitly out of scope, the system models pallet transfers as atomic state transitions:
- **Load:** Validates pallet metadata and destination availability, creates a persistent pallet record, and assigns it to the target storage cell (`A2`–`E5`), representing entry and shuttle transport via `A1`.
- **Unload:** Validates that a storage cell is occupied, unlinks and removes the pallet record from active warehouse stock, and frees the storage cell, representing shuttle return to `A1` and exit from the warehouse.
- **Transient `A1`:** `A1` never holds persistent inventory. Backend validation rejects direct Load or Unload requests targeting `A1`, and the UI visually distinguishes `A1` from the 24 storage slots.

---

## 2. System Architecture & Data Relationships

### High-Level Architecture
- **Frontend (`wms-ui`):** React 18 + TypeScript single-page application built with Vite. Communicates with the REST API over HTTPS using JWT bearer tokens stored in `localStorage`.
- **Backend (`wms-api`):** Django 5 + Django REST Framework + SimpleJWT. Enforces role-based permissions on every endpoint and executes stock mutations inside database transactions.
- **Database Strategy:**
  - **Local & Evaluation:** SQLite (`SQLITE_PATH` or `db.sqlite3`), guaranteeing zero-configuration reproducibility during automated evaluation (`migrate --noinput` + `seed_demo`).
  - **Hosted Production:** Managed PostgreSQL (`DATABASE_URL`), ensuring durable persistence across container restarts and free-tier sleep cycles.

### Core Data Models
1. **`User` (extends `AbstractUser`):** Stores credentials, active status, and a `role` enum (`ADMIN`, `AUDITOR`, `TECHNICIAN`).
2. **`StorageLocation`:** Represents the 25 floor coordinates (`code` primary key `A1`–`E5`, `col` `A`–`E`, `row` `1`–`5`, `is_transfer_point` boolean `True` only for `A1`). Has a nullable `OneToOneField` (`pallet`) pointing to `Pallet`, structurally preventing a single slot from holding more than one pallet.
3. **`Pallet`:** Stores `pallet_number` (unique), `barcode`, `item_name`, `quantity` (positive integer), `loaded_at` timestamp, and `loaded_by` (`ForeignKey` to `User`).
4. **`Shuttle`:** Stores telemetry for the warehouse shuttle (`identifier`, `status`, `battery_percentage`, `updated_at`).
5. **`DailyOccupancySnapshot`:** Stores daily historical metrics (`date` unique, `occupied_count`, `free_count`).

---

## 3. Key Workflows, Permissions & Synchronization

### Role-Based Access Control (RBAC)
Permissions are enforced both in the React navigation/UI and via custom DRF permission classes (`IsAdmin`, `IsTechnicianOrAdmin`, `IsAuditorOrAdmin`) on the backend:
- **Admin:** Full access to Floor Map, Load/Unload, Shuttle Status, Auditor Dashboard, and User Administration (create users, assign roles, reset passwords, remove users—with a safeguard blocking self-deletion).
- **Technician:** Floor Map, Load/Unload operations, and Shuttle Status. Backend returns `403 Forbidden` on `/api/auditor/dashboard/` and `/api/users/`.
- **Auditor:** Read-only Floor Map, Shuttle Status, and Auditor Dashboard. Load/Unload actions are hidden in the UI and rejected with `403 Forbidden` on `/api/warehouse/load/` and `/api/warehouse/unload/`.

### Multi-Session Synchronization (< 5 Seconds)
The `WarehouseMap` component polls `GET /api/warehouse/map/` every **3,000 ms (3 seconds)** whenever `document.visibilityState === 'visible'`, as well as immediately after any local Load or Unload mutation. This guarantees updates made in another browser session appear within the required 5-second window without WebSocket infrastructure overhead.

### Historical Occupancy Chart Definition
The Auditor Dashboard displays a 7-day stacked bar chart backed by `DailyOccupancySnapshot`:
- **Daily Definition:** Each bar represents a calendar day (`date`) showing `occupied_count` (out of 24 storage slots) and `free_count` (`24 - occupied_count`).
- **Relationship to Current State:** Days `-6` through `-1` are seeded with reproducible sample occupancy counts during `seed_demo`. Today's snapshot (`date.today()`) is dynamically synchronized via `sync_today_snapshot()` on every Load and Unload transaction, ensuring the rightmost bar always matches the live floor map state.

### Responsive & Mobile-First UI Design
- **Navigation Header:** Uses a 2-row responsive flex layout under `768px` with a horizontally scrollable pill-tab bar so all navigation targets remain visible in the DOM (for both mobile touch users and automated Playwright locators) without vertical stacking clutter.
- **5×5 Floor Map:** Wrapped in a touch-scrollable container with `minmax(84px, 1fr)` grid cells and color + text badges (`FREE`, `OCCUPIED`, `TRANSFER A1`), stacking the location inspector card underneath on viewports below `860px`.
- **Stacked Mobile Data Cards:** Both the Auditor Inventory table and User Administration table transform into stacked key-value cards via `data-label` attributes below `768px`, eliminating horizontal table swiping while preserving semantic `<table>` markup for desktop and E2E testing.
- **Typography & Input Ergonomics:** Scales headings, KPI values, and dropdowns proportionally on small viewports while maintaining `16px` font sizing on text inputs to prevent iOS Safari auto-zoom on focus.

---

## 4. Validation, Failure Handling & Safeguards

| Scenario | Backend Safeguard | Frontend Handling |
| --- | --- | --- |
| **Concurrent Load to Same Slot** | `transaction.atomic()` with `select_for_update()` on `StorageLocation`; returns `409 Conflict` if already occupied. | Displays descriptive error alert inside the Load modal and refreshes map state. |
| **Target `A1` for Load/Unload** | Explicitly rejected with `400 Bad Request` (`is_transfer_point=True`). | `A1` is excluded from the Load destination dropdown and shows no Unload button in the inspector. |
| **Duplicate Pallet Number** | Enforced via DB unique constraint and pre-insert check (`400 Bad Request`). | Surfaces validation error message to the technician. |
| **Invalid Quantity (`<= 0`)** | Validated by DRF `IntegerField(min_value=1)`. | HTML5 `min={1}` constraint + API error banner. |
| **Admin Self-Deletion** | `UserAdminViewSet.destroy` blocks deleting the requesting user (`400 Bad Request`). | Hides the `Remove` button on the currently logged-in admin's row. |
| **Unauthorized Role Navigation** | DRF returns `403 Forbidden`; JWT expiry returns `401 Unauthorized`. | `App.tsx` resets `activeTab` to `'map'` on account switch and falls back if a tab is unauthorized. |

---

## 5. Trade-Offs & Deferred Work
- **Polling vs. Server-Sent Events / WebSockets:** 3-second polling was chosen over Django Channels/Redis to keep deployment free-tier compatible and avoid ASGI worker complexity while easily meeting the 5-second freshness requirement.
- **Hard Deletion on Unload vs. Movement Ledger:** Unloading deletes the active `Pallet` row to keep active stock queries simple and prevent pallet-number lockouts if a pallet re-enters later. Adding a separate `PalletAuditLog` table for historical movement traceability is deferred work.
- **Single-Page Tab State vs. URL Routing:** View switching uses React state (`map`, `shuttle`, `auditor`, `admin`) rather than `react-router-dom` to keep bundle size small and prevent deep-link 404 configuration issues on static hosts.