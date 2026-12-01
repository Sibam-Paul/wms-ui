# GridFlow WMS — Warehouse Management System

Full-stack 5×5 Warehouse Management System built with **React + TypeScript (Vite)** and **Django REST Framework**.

## Repositories & Documentation

- **UI Repository (this repo):** https://github.com/Sibam-Paul/wms-ui
- **API Repository & Backend Setup:** https://github.com/Sibam-Paul/wms-api ([Backend README](https://github.com/Sibam-Paul/wms-api/blob/main/README.md))
- **System Design & Engineering Decisions:** [DESIGN.md](./DESIGN.md)
- **AI Workflow & Verification Summary:** [AI_USAGE.md](./AI_USAGE.md)

## Hosted Demonstration

- **Hosted UI URL:** `https://wms-ui-roan.vercel.app`
- **Browser Login URL:** `https://wms-ui-roan.vercel.app/login`
- **Hosted API URL:** `https://wms-api-md1m.onrender.com/`
- **API Health Check:** `https://wms-api-md1m.onrender.com/health/`

### Hosted Demo Accounts

| Role | Username | Capabilities |
| --- | --- | --- |
| **Admin** | `demo_admin` | Full access: floor map, load/unload, shuttle status, auditor dashboard, user management |
| **Auditor** | `demo_auditor` | Read-only floor map, shuttle status, auditor dashboard (7-day chart + inventory + movement logs) |
| **Technician** | `demo_technician` | Floor map, load/unload pallet operations, shuttle status |

*Hosted account passwords are submitted separately via the assessment submission form and are intentionally excluded from all public repositories and logs.*

## Supported Runtimes

- **Node.js:** `20+` (developed and verified on **Node.js v26.13.1**)
- **Python (API):** `3.12 – 3.14` (developed and verified on **Python 3.14.8**; hosted on **Python 3.13.3**)

## Local Setup & Running Both Services

### 1. Start the Django API (`wms-api`)

```bash
git clone [https://github.com/Sibam-Paul/wms-api.git](https://github.com/Sibam-Paul/wms-api.git)
cd wms-api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

export SQLITE_PATH=/tmp/wms_local.sqlite3
export EVAL_ADMIN_USERNAME=eval_admin
export EVAL_ADMIN_PASSWORD="<disposable-admin-password>"
export EVAL_AUDITOR_USERNAME=eval_auditor
export EVAL_AUDITOR_PASSWORD="<disposable-auditor-password>"
export EVAL_TECHNICIAN_USERNAME=eval_tech
export EVAL_TECHNICIAN_PASSWORD="<disposable-technician-password>"
export CORS_ALLOWED_ORIGINS=[http://127.0.0.1:3000](http://127.0.0.1:3000)

python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. Start the React UI (`wms-ui`)

```bash
git clone [https://github.com/Sibam-Paul/wms-ui.git](https://github.com/Sibam-Paul/wms-ui.git)
cd wms-ui
npm install
npx playwright install chromium

HOST=127.0.0.1 PORT=3000 VITE_API_BASE_URL=[http://127.0.0.1:8000](http://127.0.0.1:8000) npm start
```

Open `http://127.0.0.1:3000/login` in your browser.

## Environment Variables (`wms-ui`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Host interface bound by `npm start` (`scripts/start-dev.mjs`). |
| `PORT` | `3000` | Port bound by `npm start`. |
| `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL` / `API_BASE_URL` | `http://127.0.0.1:8000` | API origin injected into the frontend bundle at startup/build. |
| `UI_BASE_URL` / `BASE_URL` | `http://127.0.0.1:3000` | Target UI base URL for Playwright tests. |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | `playwright-report/results.json` | Output path for the full Playwright JSON report. |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | Required for tests | Admin credentials read by Playwright tests. |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | Required for tests | Auditor credentials read by Playwright tests. |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | Required for tests | Technician credentials read by Playwright tests. |

## Project Structure

```text
wms-ui/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── scripts/
│   └── start-dev.mjs
├── src/
│   ├── assets/
│   │   ├── hero.png
│   │   ├── react.svg
│   │   └── vite.svg
│   ├── components/
│   │   ├── FeedbackBanner.tsx
│   │   ├── Layout.tsx
│   │   ├── Modal.tsx
│   │   └── ThemeToggle.tsx
│   ├── context/
│   │   ├── auth-context.ts
│   │   ├── AuthContext.tsx
│   │   ├── theme.ts
│   │   └── ThemeContext.tsx
│   ├── lib/
│   │   └── api.ts
│   ├── pages/
│   │   ├── AuditorDashboardPage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── ShuttlePage.tsx
│   │   ├── UsersPage.tsx
│   │   └── WarehousePage.tsx
│   ├── types/
│   │   └── api.ts
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── tests/
│   ├── helpers.ts
│   └── wms.spec.ts
├── .env.example
├── .gitignore
├── AI_USAGE.md
├── DESIGN.md
├── eslint.config.js
├── index.html
├── package-lock.json
├── package.json
├── playwright.config.ts
├── README.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vercel.json
└── vite.config.ts
```

## Playwright End-to-End Tests

With both the local API and UI running, execute the non-interactive Chromium Playwright suite:

```bash
export UI_BASE_URL=http://127.0.0.1:3000
export API_BASE_URL=http://127.0.0.1:8000
export EVAL_ADMIN_USERNAME=eval_admin
export EVAL_ADMIN_PASSWORD="<disposable-admin-password>"
export EVAL_AUDITOR_USERNAME=eval_auditor
export EVAL_AUDITOR_PASSWORD="<disposable-auditor-password>"
export EVAL_TECHNICIAN_USERNAME=eval_tech
export EVAL_TECHNICIAN_PASSWORD="<disposable-technician-password>"
export PLAYWRIGHT_JSON_OUTPUT_FILE=playwright-report/results.json

npm test
```

### Recorded Test Results

- **Command:** `npm test` (`playwright test`, Chromium, `workers: 1`, `list` + `json` reporters)
- **Outcome:** **6 passed, 0 failed, 0 skipped** (runtime: **~22.2s**; verified repeatable across consecutive runs)
- **Coverage:**
  1. Role-based UI gating and backend `403` enforcement across Auditor, Technician, and Admin.
  2. Technician end-to-end Load → Inspect pallet details → Unload workflow (self-cleaning).
  3. Warehouse safeguards: rejecting storage at transfer point `A1` (`400`), unloading empty bays (`409`), and duplicate active pallet numbers (`409`).
  4. Cross-session live floor synchronization between independent Technician and Auditor browser contexts within 5 seconds without manual page reload.
  5. Shuttle status telemetry (`SH-01`) and Auditor dashboard live KPI/chart/table alignment.
  6. Admin user creation, login verification, password reset, access revocation, and blocked re-login.

## Known Limitations

- **Free-tier API cold start:** The hosted Django API runs on Render's free web service tier and spins down after inactivity. The first request after idle periods may take 30–60 seconds to wake before responding normally.
- **Polling sync cadence:** Cross-session warehouse map updates use TanStack Query polling every 3 seconds (paused in background tabs), meeting the 5-second active-session requirement without WebSocket infrastructure overhead.
- **Revoked user history:** Revoking a user sets `is_active = False` rather than deleting the row so movement audit logs retain operator attribution; created test users remain visible as `Revoked` in the Admin table.
