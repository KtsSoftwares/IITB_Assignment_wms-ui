# AI Workflow & Verification Log (`AI_USAGE.md`)

## 1. AI Tools Used

* **Google Gemini (Web / Coding Assistant):** Used for architectural planning, Django REST Framework and React/TypeScript scaffolding, responsive CSS layout refinement, Playwright E2E test design, and documentation drafting.

## 2. Tasks Supported by AI

* **Architecture & Requirements Mapping:** Analyzed the assignment specification to align Django's database configuration (`SQLITE_PATH` for local evaluation vs. `DATABASE_URL` for hosted PostgreSQL) and `evaluation.json` setup conventions.

* **Backend Implementation (`wms-api`):** Generated initial boilerplate for custom `User` roles, `StorageLocation` / `Pallet` / `Shuttle` / `DailyOccupancySnapshot` models, JWT login response customization, atomic Load/Unload endpoints, and the idempotent `seed_demo` management command.

* **Frontend Implementation (`wms-ui`):** Scaffolded React + TypeScript components (`WarehouseMap`, `LoadPalletModal`, `AuditorDashboard`, `ShuttleStatus`, `UserAdminPanel`), responsive CSS grid and stacked mobile table rules, and `vite.config.ts` environment variable mapping.

* **Testing & Documentation:** Drafted Playwright E2E test cases and structured `README.md`, `DESIGN.md`, and `AI_USAGE.md`.

## 3. Verification & Concrete Corrections Made

Every AI-generated file was reviewed, executed locally, and corrected when static analysis, visual mobile inspection, or runtime testing uncovered issues:

1. **Pylance Static Type Errors (`warehouse/views.py` & `warehouse/permissions.py`):**
   * Initial DRF serializer `validated_data` indexing and `TokenObtainPairSerializer.validate()` dictionary assignment triggered Pylance `reportArgumentType` warnings. Resolved by importing `Any` and `cast` from `typing` and explicitly typing `data: dict[str, Any]`.
   * Custom permission checks (`request.user.role`) triggered Pylance `reportAttributeAccessIssue` warnings against Django's `_User | AnonymousUser` union type. Updated permission classes to use `getattr(request.user, "role", None)`.

2. **TypeScript `verbatimModuleSyntax` Errors (`wms-ui`):** Vite's strict TypeScript configuration flagged type imports from `src/types.ts` (`ts(1484)`). Updated all interface and type-alias imports across components to use `import type`.

3. **React Rules of Hooks Violation (`src/App.tsx`):** Placing a `useEffect` hook (used to reset the active tab to the Warehouse Map upon login/logout) after early conditional returns (`if (loading)` / `if (!user)`) caused a runtime hook-order crash when switching accounts. Moved `useEffect` unconditionally to the top of `MainShell` and verified clean logout/re-login transitions across all three roles.

4. **Duplicate CSS Selector Conflict (`index.css` vs. `App.css`):** Discovered that leftover `.alert` rules from the Vite starter template in `App.css` conflicted with `index.css`, misaligning the dismiss button (`CircleX`) on feedback banners. Consolidated `.alert`, `.alert-text`, and `.alert-close-btn` cleanly into `index.css`.

5. **Mobile Responsiveness Refinements (`src/index.css`, `AuditorDashboard.tsx`, `UserAdminPanel.tsx`):**
   * Converted the mobile header into a 2-row layout with a horizontally scrollable pill-tab bar so tabs stay compact and accessible on narrow screens.
   * Replaced horizontal table scrolling on mobile (`<= 768px`) with stacked key-value cards (`data-label`), added `overflow-wrap: anywhere` to prevent long usernames (`demo_technician`) from clipping, scaled down mobile dropdown font sizes, and made action buttons full-width.

6. **End-to-End & Evaluation Smoke Testing:** Verified fresh database setup using `python manage.py makemigrations`, `python manage.py migrate --noinput`, `python manage.py seed_demo`, and `npm test` (Playwright Chromium suite) to confirm Load, Inspect, Unload, and Auditor read-only workflows pass without manual intervention.

## 4. Remaining Uncertainty & Known Limitations

* **Free-Tier Hosting Cold Starts:** While local SQLite and hosted PostgreSQL behavior were verified, free-tier hosted API instances sleep after inactivity, which can delay the initial login request until the container wakes up.

* **Concurrent Multi-User Load Testing:** Row-level locking (`select_for_update`) is implemented in Django's `load_pallet_view`, though SQLite locks at the database file level locally compared to row-level locking on hosted PostgreSQL.