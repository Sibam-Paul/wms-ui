# AI Usage & Verification Summary (`AI_USAGE.md`)

## Tools Used

- **Gemini,Claude,Mistral AI:** Used as an implementation assistant throughout planning, scaffolding, coding, testing, deployment configuration, and documentation drafting.

- Used [https://github.com/miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop) rulebook to refine UI hierarchy, contrast, copy, and mobile responsiveness, then re-verified with ESLint, npm run build, and Playwright.

## Tasks Supported

- **Requirements analysis & system design:** Breaking down `Design_Round.md` into database invariants, API contracts, RBAC rules, and evaluation harness requirements (`SQLITE_PATH`, `evaluation.json`, `HOST`/`PORT`, `PLAYWRIGHT_JSON_OUTPUT_FILE`).
- **Backend implementation (`wms-api`):** Drafting Django settings (DB resolution order + CORS + SimpleJWT), `accounts` and `warehouse` models, atomic `load_pallet`/`unload_pallet` service logic, DRF serializers/views, `seed_demo` management command, and Django `APITestCase` integration tests.
- **Frontend implementation (`wms-ui`):** Drafting the Vite env injection config, cross-platform `scripts/start-dev.mjs`, typed API client with JWT refresh, `AuthContext`, responsive Tailwind layouts, 5×5 floor map with 3-second TanStack Query polling, Shuttle Status page, Recharts Auditor Dashboard, and Admin User Management page.
- **Testing & deployment:** Drafting the Playwright Chromium E2E test suite (`playwright.config.ts` and `tests/wms.spec.ts`), `vercel.json` SPA rewrites, and documentation templates.

## Verification & Concrete Checks Performed

Every generated file was reviewed, executed locally, and verified before committing:

1. **Database & idempotent seeding verification:** Ran `python manage.py makemigrations`, executed `python manage.py migrate --noinput` against a fresh `SQLITE_PATH`, ran `python manage.py seed_demo` twice consecutively, and inspected ORM row counts via `manage.py shell` to confirm exact counts (`25` locations, `1` shuttle, `8` starter pallets, `6` history snapshots, `3` demo users) with zero duplication.
2. **Backend automated test suite:** Ran `python manage.py test` and verified all 6 DRF tests passed (health probe, RBAC `403` checks, load/inspect/unload, `A1`/conflict safeguards, Auditor dashboard live-today math, and immediate revocation of active JWTs).
3. **Production TypeScript & bundle checks:** Ran `npm run build` (`tsc -b && vite build`) to ensure strict TypeScript compilation and Tailwind v4 bundling succeeded with zero errors.
4. **Interactive browser & cross-session verification:** Manually tested all three roles (`Technician`, `Auditor`, `Admin`) in separate regular and Incognito browser sessions, confirming live `< 5s` floor map synchronization, read-only restrictions for Auditors, and mobile viewport responsiveness.
5. **Evaluator-style Playwright dry run:** Booted the API (`runserver --noreload` on custom port `8010` with fresh `SQLITE_PATH`) and UI (`HOST`/`PORT=4173`) externally, exported `EVAL_*` and `PLAYWRIGHT_JSON_OUTPUT_FILE`, and ran `npm test` consecutively; verified **6/6 tests passed** (`~22.2s`) and checked the generated JSON report.
6. **Hosted deployment & adjustments:** Added `vercel.json` SPA rewrites so direct navigation to `/login` works on Vercel, provisioned durable Neon PostgreSQL (avoiding ephemeral Render disk storage), pinned Render to Python `3.13.3` for smooth dependency installation, updated Render CORS/CSRF origins to the live Vercel origin, and smoke-tested live HTTPS login and stock persistence across page reloads.

## Remaining Uncertainty / Notes

- Local development and testing were executed on **Python 3.14.8** and **Node.js v26.13.1**, while hosted deployment runs on **Python 3.13.3**; syntax was intentionally restricted to standard Python 3.12+ and Node 20+ features, though the evaluation environment's exact minor versions are external to this test setup.
- Hosted API responsiveness depends on Render's free-tier cold-start behavior after inactivity.