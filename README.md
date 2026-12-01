# Warehouse Management System — Frontend UI (`wms-ui`)

React + TypeScript frontend and Playwright end-to-end test suite for the 5×5 automated shuttle warehouse management system. Provides real-time floor map visualization (syncing every 3 seconds), role-based access control (`ADMIN`, `AUDITOR`, `TECHNICIAN`), pallet Load/Unload workflows, shuttle telemetry, and a 7-day occupancy analytics dashboard.

## Project Links & Documentation

- **Frontend Repository (`wms-ui`):** `https://github.com/KtsSoftwares/IITB_Assignment_wms-ui`
- **Backend Repository (`wms-api`):** `https://github.com/KtsSoftwares/IITB_Assignment_wms-api` (see the backend [API README](https://github.com/KtsSoftwares/IITB_Assignment_wms-api#readme) for Django setup details)
- **Hosted UI URL:** `https://iitb-assignment-wms-ui.vercel.app`
- **Hosted API URL:** `https://iitb-assignment-wms-api.onrender.com/`
- **Architecture & Engineering Decisions:** [DESIGN.md](./DESIGN.md)
- **AI Workflow & Verification Log:** [AI_USAGE.md](./AI_USAGE.md)

## Supported Runtimes & Stack

- **Node.js:** v20.x LTS or newer (tested on Node.js 20 / 22)
- **Frontend:** React 18, TypeScript, Vite, Lucide Icons
- **Testing:** Playwright (Chromium)

## Local Setup & Execution

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Install Playwright Chromium browser (if not already installed):**
   ```bash
   npx playwright install chromium
   ```

3. **Configure environment variables:**
   Copy `.env.example` to `.env` (or export variables directly in your shell):
   ```bash
   cp .env.example .env
   ```

4. **Start the development server:**
   Make sure the Django backend (`wms-api`) is running on `http://127.0.0.1:8000`, then run:
   ```bash
   npm start
   ```
   The server honors `HOST` (default `127.0.0.1`) and `PORT` (default `5173`).

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Primary backend API base URL | `http://127.0.0.1:8000` |
| `REACT_APP_API_BASE_URL` | Fallback backend API base URL | Unset |
| `API_BASE_URL` | Fallback backend API base URL | Unset |
| `HOST` | Development server bind address | `127.0.0.1` |
| `PORT` | Development server port | `5173` |
| `UI_BASE_URL` | Target frontend URL for Playwright tests | `http://127.0.0.1:5173` |
| `BASE_URL` | Fallback target URL for Playwright tests | Unset |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Output file path for Playwright JSON test report | `playwright-report/results.json` |
| `EVAL_ADMIN_USERNAME` | Demo Admin username for E2E tests | `demo_admin` |
| `EVAL_ADMIN_PASSWORD` | Demo Admin password | Required for Admin E2E tests |
| `EVAL_AUDITOR_USERNAME` | Demo Auditor username for E2E tests | `demo_auditor` |
| `EVAL_AUDITOR_PASSWORD` | Demo Auditor password | Required for Auditor E2E tests |
| `EVAL_TECHNICIAN_USERNAME` | Demo Technician username for E2E tests | `demo_technician` |
| `EVAL_TECHNICIAN_PASSWORD` | Demo Technician password | Required for Technician E2E tests |

## Running End-to-End Playwright Tests

Ensure both the API (`127.0.0.1:8000`) and UI (`127.0.0.1:5173`) servers are running, then execute:

```bash
npm test
```

### Recorded Local Test Results

- **Command:** `npm test` (`playwright test --project=chromium`)
- **Result:** `2 passed` (Chromium)
  1. `Technician can load a pallet into a free slot and unload it back to A1` — Verified login, free slot detection (`A2`), pallet creation via `A1`, map state update to `OCCUPIED`, inspector details, and unload reset back to `FREE`.
  2. `Auditor has read-only access and can view 7-day occupancy dashboard` — Verified absence of Load/Admin controls and rendering of KPI summary cards and the 7-day occupancy chart.

## Demo Usernames

- **Admin:** `demo_admin`
- **Auditor:** `demo_auditor`
- **Technician:** `demo_technician`

*(Hosted passwords are omitted from the repository and submitted separately via the assessment form.)*

## Known Limitations & Trade-Offs

- **Polling Synchronization:** Cross-session warehouse map updates use 3-second active-tab polling rather than WebSockets, meeting the 5-second sync requirement with minimal infrastructure complexity.
- **Free-Tier Cold Starts:** Hosted deployment on free infrastructure may experience a 30–60 second cold-start delay on the first API request after periods of inactivity.
- **Single Shuttle Model:** Telemetry reflects a single shuttle (`SH-01`) backed by database state without physical hardware simulation or movement animations, per the specification.