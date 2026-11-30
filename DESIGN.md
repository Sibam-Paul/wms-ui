# System Design & Engineering Decisions 

## 1. Interpretation of the Brief

GridFlow WMS models a compact automated shuttle warehouse consisting of a **5×5 coordinate grid (`A1`–`E5`)**:

- **`A1` is a transient transfer point:** Pallets enter the system at `A1` during a **Load** and return to `A1` during an **Unload**, immediately leaving warehouse stock without a separate tray-clear action. `A1` can never hold stored inventory.
- **24 storage locations (`A2`–`E5` excluding `A1`):** Each bay holds at most one active pallet at any time.
- **Immediate atomic operations:** Shuttle transfer execution is immediate and persisted atomically in the relational database.
- **Role-based access control (RBAC):** All authenticated users can inspect the floor map, pallet details, and shuttle status. Stock mutations are restricted to Technicians and Admins; the Auditor Dashboard is restricted to Auditors and Admins; user administration is restricted to Admins. All restrictions are enforced on the Django backend and reflected in the React UI.

## 2. Architecture & Tech Stack

```text
React + TypeScript SPA (Vite, Tailwind CSS, TanStack Query, Recharts)
        │  HTTPS JSON + Authorization: Bearer <JWT>
        │  (3-second active-tab polling on floor map; instant cache invalidation on mutations)
        ▼
Django 5/6 + Django REST Framework + SimpleJWT
        │  accounts app (custom User + role permissions + auth + user admin)
        │  warehouse app (grid locations, pallets, shuttle, movement logs, daily snapshots)
        ▼
Relational Database
   ├── Local evaluation: SQLite via SQLITE_PATH
   └── Hosted demo:      Managed Neon PostgreSQL via DATABASE_URL (SSL)
```

```mermaid
flowchart BT
 subgraph client["React + TypeScript SPA"]
        UI["UI Components<br>Tailwind CSS"]
        Query["TanStack Query<br>Caching &amp; Sync"]
        Charts["Recharts<br>Data Visualization"]
        Vite["Vite<br>Build &amp; Dev"]
  end
 subgraph api["Django 5/6 + DRF"]
        Auth["SimpleJWT<br>Authentication"]
        Accounts["Accounts App<br>User, Roles, Permissions"]
        Warehouse["Warehouse App<br>Locations, Pallets, Shuttle"]
        Logs["Movement Logs<br>Daily Snapshots"]
  end
 subgraph db["Relational Database"]
        SQLite["SQLite<br>Local Evaluation"]
        PostgreSQL["Neon PostgreSQL<br>Hosted Demo"]
  end
    UI -- HTTPS JSON --> Auth
    UI -- Bearer JWT --> Warehouse
    Query -- "3s Active-Tab Polling<br>Floor Map" --> Warehouse
    Query -- Instant Cache Invalidation --> Warehouse
    Charts -- Query Results --> Query
    Vite -- Build --> UI
    Auth -- Validate Token --> Accounts
    Warehouse -- CRUD Locations<br>Pallets, Shuttle --> Logs
    Accounts -- SQLITE_PATH --> SQLite
    Accounts -- DATABASE_URL --> PostgreSQL
    Warehouse -- SQLITE_PATH --> SQLite
    Warehouse -- DATABASE_URL --> PostgreSQL
    Logs -- SQLITE_PATH --> SQLite
    Logs -- DATABASE_URL --> PostgreSQL

    classDef clientStyle stroke:#818cf8,fill:#eef2ff
    classDef apiStyle stroke:#2dd4bf,fill:#f0fdfa
    classDef dbStyle stroke:#fb923c,fill:#fff7ed
    classDef dataFlow stroke:#a78bfa,fill:#f5f3ff
```

### Key Architectural Choices

- **JWT Bearer Authentication (`djangorestframework-simplejwt`):** Chosen over session cookies because the hosted UI (Vercel) and API (Render) run on different top-level domains, where third-party cookie restrictions (`SameSite=None`, browser privacy policies) frequently break cross-origin cookie sessions. Bearer tokens also make automated API and Playwright verification straightforward.
- **TanStack Query 3-second Polling:** Satisfies the requirement to show another session's changes within 5 seconds while avoiding the operational complexity of Django Channels, Redis, and WebSocket scaling on free-tier hosting. `refetchIntervalInBackground: false` prevents hidden tabs from generating unnecessary requests.
- **Dedicated Service Layer (`warehouse/services.py`):** Business rules and transactions for `load_pallet` and `unload_pallet` live outside DRF views so validation, locking, and audit logging stay cohesive and easy to test.

## 3. Data Model & Integrity Invariants

| Model | Key Fields & Relationships | Purpose |
| --- | --- | --- |
| `accounts.User` | Extends `AbstractUser`; `role` (`ADMIN`, `AUDITOR`, `TECHNICIAN`), `is_active` | Authentication, RBAC enforcement, soft access revocation |
| `warehouse.StorageLocation` | `code` (PK, `A1`–`E5`), `col`, `row`, `is_transfer_point` | Fixed 25-cell warehouse layout |
| `warehouse.Pallet` | `pallet_number`, `barcode`, `item_name`, `quantity >= 1`, `status` (`IN_STOCK`/`UNLOADED`), `location` (`OneToOneField`, nullable), `loaded_at/by`, `unloaded_at/by` | Active inventory and historical unloaded pallet records |
| `warehouse.Shuttle` | `identifier` (unique), `status`, `battery_percentage` (`0–100`), `updated_at` | DB-backed shuttle telemetry (`SH-01`) |
| `warehouse.MovementLog` | `pallet` (FK), `action` (`LOAD`/`UNLOAD`), `from_location`, `to_location`, `performed_by` (FK), `created_at` | Immutable transfer audit trail (`A1 -> bay` and `bay -> A1`) |
| `warehouse.DailyOccupancySnapshot` | `date` (unique), `occupied_count` (`0–24`), `free_count` (`0–24`), `is_synthetic` | Reproducible historical daily occupancy records |

### Database-Enforced Invariants

1. **Single pallet per bay:** `Pallet.location` is a nullable `OneToOneField(StorageLocation, on_delete=models.PROTECT)`. Both SQLite and PostgreSQL allow multiple `NULL` values (historical `UNLOADED` pallets) while strictly preventing two active pallets from referencing the same storage bay.
2. **No duplicate active pallet numbers:** A conditional `UniqueConstraint(fields=["pallet_number"], condition=Q(status="IN_STOCK"))` prevents loading the same physical pallet number into two bays simultaneously while allowing a pallet identifier to re-enter the warehouse after being unloaded.
3. **Referential preservation on revocation:** Unloading clears `location` (`None`) and marks `status = UNLOADED`; revoking a user sets `is_active = False`. Neither action deletes historical movement logs.

## 4. Workflows & Permission Matrix

| Endpoint / Feature | Admin | Auditor | Technician |
| --- | :---: | :---: | :---: |
| Login / Session (`/api/auth/*`) | Yes | Yes | Yes |
| Warehouse Map & Pallet Inspection (`/api/warehouse/map/`) | Yes | Yes | Yes |
| Load & Unload Pallets (`/api/warehouse/load/`, `/unload/`) | Yes | 403 | Yes |
| Shuttle Status (`/api/shuttle/`) | Yes | Yes | Yes |
| Auditor Dashboard (`/api/dashboard/auditor/`) | Yes | Yes | 403 |
| User Administration (`/api/users/*`) | Yes | 403 | 403 |

## 5. Historical Occupancy Chart Definition

The Auditor Dashboard presents a **7-day stacked bar chart** showing Occupied vs. Free storage capacity (always summing to **24 total storage bays**, excluding transfer point `A1`):

- **Recorded past days (`T-6` through `T-1`):** Read directly from `DailyOccupancySnapshot`. On a fresh database, `seed_demo` idempotently seeds 6 synthetic end-of-day snapshots (`[11, 13, 14, 12, 16, 15]` occupied bays, marked `is_synthetic=True`). Whenever technicians perform Load or Unload operations, `_sync_today_snapshot()` atomically updates that date's snapshot row (`is_synthetic=False`) in the database, so real operational days roll naturally into the 7-day chart on subsequent days.
- **Unrecorded idle past days:** If a past day in the 6-day window has no stored snapshot row (for instance, during extended idle stretches on the long-running hosted demo), the API falls back deterministically by calendar date (`FALLBACK_HISTORY_OCCUPIED[day.toordinal() % 6]`, marked `is_synthetic=True`). Keying by ordinal date keeps each calendar day's bar height consistent across repeat visits rather than dropping to zero or shifting at midnight.
- **Today (`T`, labelled `Live`):** Always computed dynamically at request time from `Pallet.objects.filter(status="IN_STOCK").count()` and `24 - occupied_count`.

This guarantees that real warehouse activity persists into historical reporting, the hosted demo stays visually populated over multi-month stretches, and today's bar never drifts out of sync with the live KPI cards or the 5×5 floor map.

## 6. Assumptions, Validation & Failure Handling

- **Concurrency & race conditions:** Both `load_pallet` and `unload_pallet` execute inside `@transaction.atomic` with `select_for_update()` on the target `StorageLocation` (and active `Pallet` on unload). Database `IntegrityError` exceptions are caught and translated into `409 Conflict` responses so concurrent technicians racing for the same bay receive a clear retryable message instead of a `500` error.
- **Transfer point guardrails:** Any load or unload targeting `A1` is explicitly rejected with `400 Bad Request`.
- **Invalid state transitions:** Loading into an occupied bay, loading a duplicate active `pallet_number`, or unloading an already-empty bay returns `409 Conflict`.
- **Input validation:** Whitespace is stripped from pallet numbers, barcodes, and item names; empty strings and quantities `< 1` are rejected with `400 Bad Request` both client-side and server-side.
- **Admin lockout protection:** Admins cannot revoke their own account, demote themselves from `ADMIN`, or deactivate/demote the last remaining active Admin (`400 Bad Request`).
- **Immediate access revocation:** `JWTAuthentication` resolves the user record from the database on each request and verifies `user.is_active`, so revoking a user immediately blocks further API calls even if their access token has not expired.
- **Accessible UI state indicators:** Every grid cell pairs color (green/red/sky) with explicit text badges (`FREE`, `OCCUPIED`, `TRANSFER`) and distinct icons so state never depends on color alone.

## 7. Local vs. Hosted Material Differences

- **Database engine:** Local evaluation uses SQLite via `SQLITE_PATH` for zero-dependency execution; hosted deployment uses Neon PostgreSQL via `DATABASE_URL` with TLS enabled so data persists durably across container restarts.
- **Row locking:** PostgreSQL enforces true row-level locking on `select_for_update()`; SQLite serializes writes at the database file level. Both enforce the same uniqueness constraints and transaction atomicity.
- **SPA routing:** Vite's dev server handles client-side routes automatically during local evaluation; Vercel uses `vercel.json` rewrites (`/(.*) -> /index.html`) so direct navigation to `/login` or `/warehouse` succeeds without `404` responses.

## 8. Trade-offs & Deferred Work

- **JWT in `localStorage` vs. `HttpOnly` cookies:** Storing JWTs in `localStorage` avoids cross-domain cookie issues between Vercel and Render free tiers, at the trade-off of greater XSS sensitivity compared to `HttpOnly` cookies on a shared apex domain.
- **Soft user revocation vs. hard delete:** Keeping revoked accounts with `is_active = False` preserves audit logs and allows Admins to restore accidental revocations, though revoked test accounts remain listed in the user table.
- **Deferred enhancements (out of scope for this brief):** Automated nightly snapshot cron jobs for multi-week production history, server-pushed WebSockets for sub-second updates, paginated movement logs for high-volume warehouses, and CSV audit exports.