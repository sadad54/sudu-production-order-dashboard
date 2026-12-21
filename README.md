# SuDu AI · Production Order Dashboard

A full-stack module for SuDu AI's ERP/MES platform. Manufacturing managers can **list, create and update** production orders, see at a glance what is late or urgent, and understand _why_ the system ranks an order as high priority.

|                   |                                                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Live demo**     | **https://sudu-production-orders.vercel.app** · API: https://sudu-api-ob7q.onrender.com (free tier: the first request after an idle spell can take up to a minute; see [Deployment](#deployment)) |
| **Demo accounts** | A **manager** (full access) and a **viewer** (read-only), listed on the sign-in screen with one-click sign-in. Throwaway values; also in [`apps/api/.env.example`](apps/api/.env.example).        |
| **Stack**         | Vue 3 + Pinia + TypeScript · Node 22 + Express 5 + TypeScript · SQLite · Jest + Supertest · Vitest + Vue Test Utils + axe-core                                                                    |
| **Tests**         | **461 automated tests** (shared rules 164 · API 148 · web 149), all passing                                                                                                                       |

---

## Contents

1. [For non-technical stakeholders](#for-non-technical-stakeholders)
2. [Features](#features)
3. [Getting started](#getting-started)
4. [Architecture](#architecture)
5. [API reference](#api-reference)
6. [Data model and seed data](#data-model-and-seed-data)
7. [Technical choices](#technical-choices)
8. [Testing strategy](#testing-strategy)
9. [Scalability and the path to microservices](#scalability-and-the-path-to-microservices)
10. [Assumptions](#assumptions)
11. [Deployment](#deployment)
12. [Known limitations and next steps](#known-limitations-and-next-steps)
13. [AI Usage Log](#ai-usage-log)

---

## For non-technical stakeholders

Today, a production manager typically keeps track of orders in spreadsheets, emails and memory: checking which jobs are late, deciding what the floor should work on next, and chasing status updates. This dashboard turns that routine into something the system does for them. Every order lives in one shared place, its status follows clear rules (an order can't be marked "Completed" by accident, and two people can't overwrite each other's update), and the dashboard **ranks every open order by priority automatically**, combining how close the deadline is with how large the job is. Instead of re-sorting a spreadsheet every morning, the manager opens the page and the most urgent work is already at the top, with overdue orders counted and flagged, and a plain-language "Why this priority?" explanation for each ranking. That is exactly the kind of repetitive judgement SuDu AI aims to automate: the rules run the same way every time, the reasoning is visible so people can trust it, and today's simple rule-based score can later be replaced by a trained model without changing how anyone uses the screen. Read-only access lets supervisors and other teams check progress themselves rather than asking the manager, which removes another routine interruption.

---

## Features

**Required by the brief**

- Order list with **Order ID, Product Name, Quantity, Status and Due Date**
- **Create order** form: product name, quantity (whole number), due date (date picker), validated in the browser _and_ on the server
- **Status update buttons**: Pending ⇄ In Progress → Completed, with the rules enforced by the API
- Responsive from 320 px phones to wide desktops; keyboard and screen-reader accessible
- **Pinia** for state management
- REST API: `GET /api/orders`, `POST /api/orders`, `PATCH /api/orders/:id`, with validation, consistent error responses and correct status codes
- SQLite database with migrations and seed data

**Optional extras (all implemented)**

- **JWT authentication** with two roles: _manager_ (full access) and _viewer_ (read-only; the API returns 403 on changes)
- **Explainable priority score** (0–100, High / Medium / Low) from quantity and due date, computed in SQL so the whole list can be sorted by priority across pages, with a "Why this priority?" breakdown
- **Frontend tests** (149, including automated accessibility checks)
- **Deployment**: web on Vercel, API on Render

**Built for real use**

- Summary cards (total, per status, overdue) that double as filters
- Search by product name or order number (`PO-00042`, `po42` or `42`)
- Sorting by priority, due date, created date, quantity or name; pagination with a rows-per-page choice
- Filters, sort and page are stored in the URL, so refresh, Back and shared links work
- Human-readable due dates ("Due tomorrow", "Overdue by 3 days")
- Loading skeletons, empty states, error states with "Try again", and announced success/error messages
- Confirmation before the one irreversible action (Complete)
- If two managers change the same order at once, the second gets a clear message instead of silently overwriting the first
- Light and dark themes, following SuDu AI's brand palette with WCAG AA contrast

---

## Getting started

### Prerequisites

- **Node.js 22.12 or newer** (`node -v`)
- npm 10+

### Run locally

```bash
git clone https://github.com/sadad54/sudu-production-order-dashboard.git
cd sudu-production-order-dashboard
npm ci

# API configuration (the defaults work for local development)
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env   # optional: shows the demo accounts on the sign-in screen

# Create the SQLite database and load 40 demo orders plus the two demo accounts
npm run db:seed -w @sudu/api

# Terminal 1: API on http://localhost:3000
npm run dev -w @sudu/api

# Terminal 2: web app on http://localhost:5173 (proxies /api to the API)
npm run dev -w @sudu/web
```

Open http://localhost:5173 and sign in with the manager or viewer account from `apps/api/.env`.

> **Windows tip:** keep the quotes around the demo passwords in `.env`. Without them, `#` starts a comment and the password is cut short. The seed script refuses passwords under 8 characters to catch exactly this.

### Useful commands (from the repo root)

| Command                              | What it does                                                                 |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| `npm test`                           | Runs all 461 tests across the three packages                                 |
| `npm run typecheck`                  | Strict TypeScript check of every package                                     |
| `npm run lint`                       | ESLint (flat config, type-aware rules)                                       |
| `npm run format:check`               | Prettier check                                                               |
| `npm run build`                      | Builds shared, API and web for production                                    |
| `npm run db:seed -w @sudu/api`       | Resets the database to the demo data                                         |
| `npm run test:coverage -w @sudu/api` | Coverage report for one package (also works for `@sudu/shared`, `@sudu/web`) |

### Environment variables (API)

| Variable                                                                    | Default                 | Notes                                                                      |
| --------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------- |
| `NODE_ENV`                                                                  | `development`           | `production` makes the API refuse to start without a strong `JWT_SECRET`   |
| `PORT`                                                                      | `3000`                  |                                                                            |
| `DATABASE_PATH`                                                             | `./data/dev.db`         | Created automatically                                                      |
| `JWT_SECRET`                                                                | dev-only fallback       | **Required in production, at least 32 characters**                         |
| `JWT_EXPIRES_IN_SECONDS`                                                    | `28800` (8 h)           | One working shift                                                          |
| `CORS_ORIGINS`                                                              | `http://localhost:5173` | Comma-separated allow-list                                                 |
| `SEED_MANAGER_USERNAME` / `_PASSWORD`, `SEED_VIEWER_USERNAME` / `_PASSWORD` | none                    | Demo accounts created by the seed; no credentials are hard-coded in source |

The web app's variables are all optional: `VITE_API_BASE_URL` stays blank in development and production (both use same-origin `/api`), and `VITE_DEMO_MANAGER_USERNAME` / `_PASSWORD` and `VITE_DEMO_VIEWER_USERNAME` / `_PASSWORD` list the demo accounts on the sign-in screen (they must match the API's `SEED_*` values; leave them blank to hide the panel). Copy `apps/web/.env.example` to `apps/web/.env` to show the panel locally.

---

## Architecture

### Overview

```mermaid
flowchart LR
  subgraph Browser
    UI["Vue 3 SPA<br/>views · components · composables"]
    Store["Pinia stores<br/>auth · orders"]
    Client["API client<br/>(fetch, typed errors)"]
    UI --> Store --> Client
  end

  subgraph API["Express API (Node 22)"]
    MW["helmet · CORS · JSON limit<br/>authenticate · requireRole"]
    Ctrl["Controllers<br/>(HTTP only)"]
    Svc["Services<br/>(business rules)"]
    Repo["Repository interfaces"]
    Impl["SQLite repositories"]
    Err["Central error handler"]
    MW --> Ctrl --> Svc --> Repo --> Impl
    Ctrl -.throws.-> Err
  end

  Shared["@sudu/shared<br/>status rules · Zod schemas · priority · API types"]
  DB[("SQLite<br/>WAL mode")]

  Client -- "HTTPS /api (JWT bearer)" --> MW
  Impl --> DB
  Shared -. used by .-> UI
  Shared -. used by .-> Svc
```

### Repository layout (npm workspaces)

```
packages/shared/   Business rules used by BOTH apps: statuses and allowed transitions, order
                   numbers, date helpers, the priority formula, Zod validation schemas, API types
apps/api/          Express REST API
  src/modules/orders/   routes → controller → service → repository (interface) → SQLite impl
  src/modules/auth/     login, JWT, password hashing, authenticate/requireRole middleware
  src/shared/           config, clock, errors, HTTP helpers, DB connection, migrations, seed
  src/container.ts      the one place where dependencies are wired together
apps/web/          Vue 3 single-page app
  src/api/              typed HTTP client and endpoint modules
  src/stores/           Pinia: auth and orders
  src/composables/      URL ↔ filter sync, order form, theme, toasts
  src/components/       orders/, common/, layout/
  src/views/            LoginView, DashboardView
```

### How the design applies SOLID and DRY

- **Single responsibility.** Each layer has one job. Controllers translate HTTP to and from service calls and nothing else; services own the business rules; repositories own SQL. On the web side, components render, composables hold reusable behaviour, and stores own data loading.
- **Open/closed.** Allowed status transitions and priority bands are **data tables**, not `if` chains. Adding a status or re-tuning the priority means editing a table, and the code that reads it is unchanged. Each error type is its own class carrying its HTTP status, so the central error handler never changes when a new error is added.
- **Liskov substitution.** `OrderRepository` is an interface. The SQLite implementation and the in-memory fake used in service tests are interchangeable; a Postgres implementation would be a third.
- **Interface segregation.** Authentication depends on a small `UserRepository`, not on anything order-related. Role checks are a single reusable `requireRole('manager')` middleware.
- **Dependency inversion.** Services receive their repository and a `Clock` through their constructor; `createApp(deps)` builds an app without opening ports or files. That is why tests can inject an in-memory database and a fixed "today".
- **DRY.** Statuses, transition rules, field limits, validation messages and API types are defined **once** in `@sudu/shared` and imported by both the API and the Vue form, so the browser and server can never disagree about what is valid. There is one error format, one error handler and one HTTP client.

One deliberate exception: the database `CHECK` constraints repeat a few values (the three statuses, quantity limits). They are a second line of defence behind validation, and a migration is a frozen record of the schema that must not change when application code changes.

### Request flow: changing an order's status

1. The manager clicks **Start** on PO-00042. The orders store sends `PATCH /api/orders/42 {"status":"In Progress"}` with the JWT.
2. `authenticate` verifies the token (algorithm pinned to HS256); `requireRole('manager')` rejects viewers with 403.
3. The controller validates the body and id with the shared Zod schemas.
4. `OrderService.updateStatus` loads the order, checks the transition against the rules table, then performs a **conditional update** (`… WHERE id = ? AND status = ?`). If someone else changed the order in between, no row matches and the API answers 409 with "This order was changed by someone else…".
5. The store refreshes the list and counts; focus moves to the order's next action button; a status message is announced to screen readers.

---

## API reference

All order endpoints require `Authorization: Bearer <token>`. Errors always have the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "field": "quantity", "message": "Enter a whole number" }]
  }
}
```

| Method & path           | Who             | Description                                       | Success                        | Errors                  |
| ----------------------- | --------------- | ------------------------------------------------- | ------------------------------ | ----------------------- |
| `GET /api/health`       | anyone          | Liveness check                                    | 200 `{status:"ok"}`            |                         |
| `POST /api/auth/login`  | anyone          | Exchange username/password for a JWT              | 200 `{token, expiresIn, user}` | 400, 401                |
| `GET /api/auth/me`      | signed in       | Current user (keeps the session across refreshes) | 200                            | 401                     |
| `GET /api/orders`       | manager, viewer | One page of orders plus counts                    | 200 `{data, meta}`             | 400, 401                |
| `POST /api/orders`      | manager         | Create an order (always starts as Pending)        | 201 + `Location` header        | 400, 401, 403           |
| `PATCH /api/orders/:id` | manager         | Change status `{status}`                          | 200                            | 400, 401, 403, 404, 409 |

**`GET /api/orders` query parameters** (all optional): `page` (default 1), `pageSize` (default 10, max 100), `status`, `search` (product name or order number), `sortBy` (`priority` · `dueDate` · `createdAt` · `quantity` · `productName`; default `priority`), `sortDir` (`asc` · `desc`; sensible default per field).

**`meta`** returns `page`, `pageSize`, `total`, `totalPages`, `countsByStatus` and `overdueCount`. Counts are computed by the database over all orders, so the summary cards stay correct with paging and filters.

**Validation rules:** product name 1–120 characters (trimmed); quantity a whole number from 1 to 1,000,000; due date a real calendar date (`YYYY-MM-DD`) not before today (UTC). Request bodies are strict, so unknown fields such as `status` on create are rejected.

**Error codes:** `VALIDATION_ERROR` (400) · `UNAUTHENTICATED` (401) · `FORBIDDEN` (403) · `NOT_FOUND` (404) · `INVALID_STATUS_TRANSITION` (409) · `INTERNAL_ERROR` (500, never leaks stack traces or SQL).

---

## Data model and seed data

```sql
CREATE TABLE orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT    NOT NULL CHECK (length(trim(product_name)) BETWEEN 1 AND 120),
  quantity     INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
  status       TEXT    NOT NULL DEFAULT 'Pending'
                       CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date     TEXT    NOT NULL CHECK (date(due_date) IS due_date),
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE INDEX idx_orders_status_due ON orders (status, due_date);  -- status filter, overdue count
CREATE INDEX idx_orders_due        ON orders (due_date);          -- due-date sort
CREATE INDEX idx_orders_created    ON orders (created_at);        -- newest-first sort

CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,                -- bcrypt; plain passwords are never stored
  role          TEXT NOT NULL CHECK (role IN ('manager', 'viewer')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

- Migrations live in [`apps/api/src/shared/db/migrations/`](apps/api/src/shared/db/migrations/), run in order, each inside a transaction, and are recorded so they apply once. The API runs pending migrations on start.
- `date(due_date) IS due_date` uses `IS` rather than `=` on purpose: `date('not-a-date')` is `NULL`, and a `CHECK` treats `NULL = x` as passing. This was caught by a test.
- **Seed data** ([`seed-data.ts`](apps/api/src/shared/db/seed-data.ts)): 40 realistic manufacturing orders with due dates **relative to today**, so the demo always has a mix of overdue, due-soon and later orders (6 overdue), across all three statuses. The seed is all-or-nothing and repeatable. `--if-empty` keeps existing orders, which is what production uses on every start.
- The order ID is an auto-increment integer, shown to people as `PO-00042`.

### The priority score

`score = round((70 × urgency + 30 × size) / 100)`, computed with integer weights so floating-point rounding can never misplace a boundary.

| Days until due | Urgency points |     | Quantity | Size points |
| -------------- | -------------- | --- | -------- | ----------- |
| overdue        | 100            |     | ≥ 1,000  | 100         |
| 0–2            | 90             |     | ≥ 500    | 75          |
| 3–7            | 70             |     | ≥ 100    | 50          |
| 8–14           | 50             |     | ≥ 10     | 25          |
| 15–30          | 30             |     | < 10     | 10          |
| > 30           | 10             |     |          |             |

Level: **High** ≥ 70 · **Medium** ≥ 40 · **Low** otherwise. Completed orders have no score and sort last. Example: due tomorrow with 750 units gives (70×90 + 30×75)/100 = 85.5, rounded to **86, High**.

The score depends on today's date, so it is never stored (it would go stale overnight). It is computed at read time **inside the SQL query**, generated from the same tables as the TypeScript version, and a parity test checks that SQL and TypeScript agree on all 462 combinations of status, days and quantity used in the test.

---

## Technical choices

Every dependency was added for a stated reason; the "not added" list matters as much.

| Choice                                                         | Why                                                                                                                                                                                                 |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **TypeScript (strict, `noUncheckedIndexedAccess`)** everywhere | One language and one type system across browser, server and shared rules; the API contract is checked at compile time on both sides                                                                 |
| **npm workspaces monorepo**                                    | Lets the API and the web app share one package of rules and types without publishing anything; no extra tooling (Nx/Turbo) needed at this size                                                      |
| **Vue 3 + Composition API**                                    | Required by the brief; composables keep reusable behaviour out of components                                                                                                                        |
| **Pinia**                                                      | Vue's official store, simpler and better typed than Vuex                                                                                                                                            |
| **vue-router**                                                 | Sign-in → dashboard, auth guard, safe `?redirect=` handling                                                                                                                                         |
| **Express 5**                                                  | Recommended by the brief; v5 forwards errors from async handlers to the error middleware without wrappers                                                                                           |
| **SQLite via better-sqlite3**                                  | Recommended by the brief, zero setup for reviewers, fast and transactional. Accessed only through repository interfaces, so moving to Postgres is a new repository class, not a rewrite             |
| **Plain parameterised SQL, no ORM or query builder**           | The schema is two tables; hand-written SQL behind an interface is clearer and has no abstraction to learn. Every value is a bound parameter; sort columns come from a whitelist                     |
| **Zod 4**                                                      | One schema gives both runtime validation and the TypeScript type, and the same schema runs in the API and in the Vue form                                                                           |
| **jsonwebtoken + bcryptjs**                                    | The standard, well-audited options; bcryptjs is pure JS, so no native build step on Windows or in Docker                                                                                            |
| **helmet, cors**                                               | Security headers and an explicit origin allow-list with one line each                                                                                                                               |
| **Jest + ts-jest + Supertest** (backend)                       | The brief names Jest; Supertest exercises the real Express app in-process without opening a port                                                                                                    |
| **Vitest + Vue Test Utils + jsdom** (frontend)                 | Vue's official test setup. It compiles `.vue` files with the same Vite config as the app; the Jest equivalent for Vue 3 (`vue3-jest`) is poorly maintained. Same `describe/it/expect` style as Jest |
| **axe-core** (dev only)                                        | Automated WCAG checks inside the component tests                                                                                                                                                    |
| **lucide-vue-next**                                            | Tree-shaken SVG icons; only the icons used are bundled                                                                                                                                              |
| **Figtree + Instrument Sans (self-hosted, OFL)**               | SuDu AI's brand fonts, served from the app itself (no third-party font requests)                                                                                                                    |
| **ESLint (flat, type-aware) + Prettier**                       | Consistent, enforced style; rules include `consistent-type-imports` and `eqeqeq`                                                                                                                    |

**Deliberately not added:** Axios (native `fetch` is enough), an ORM, a UI component kit (the design system is ~3 small CSS files of tokens), dotenv (Node 22's `--env-file`), a date library (UTC calendar maths is ~40 tested lines), Lodash.

---

## Testing strategy

### Principles

1. **Test behaviour, not implementation.** Tests describe rules in business language ("rejects a due date before today", "a viewer cannot create orders") and assert on outputs and HTTP responses, not on which internal functions were called.
2. **Tests first.** Each feature started with failing tests that encoded the agreed rules, and the code was written to make them pass. Several tests were also checked by deliberately breaking the code to confirm they fail for the right reason (see the AI Usage Log for examples where this exposed a test that was passing vacuously).
3. **Put each test at the cheapest level that can catch the bug.** Pure rules are unit-tested exhaustively; SQL is tested against a real (in-memory) SQLite; HTTP is tested through the real Express app; the UI is tested as a user would use it.
4. **Deterministic.** Time is injected through a `Clock`, so date and priority tests never depend on when they run. Every API test gets a fresh in-memory database.

### The test pyramid

| Layer                              | Tool                               | Count       | What it covers                                                                                                                                                                                                                            |
| ---------------------------------- | ---------------------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Shared rules** (unit)            | Jest                               | 164         | Status transitions (every allowed and forbidden pair), order-number parsing, UTC date maths incl. leap years and DST, every validation rule and message, every priority band edge (2 days → 90, 3 days → 70, 999 units → 75, 1,000 → 100) |
| **API services** (unit)            | Jest + in-memory fake repository   | part of 148 | Order creation rules, status rules, past-date rejection, concurrent-change handling (a competing change is simulated between read and write)                                                                                              |
| **API repositories** (integration) | Jest + in-memory SQLite            | part of 148 | Paging, filtering, search with `%`, `_` and quotes, all 10 sort orders, counts, conditional status update, schema constraints, **SQL/TypeScript priority parity**                                                                         |
| **API endpoints** (integration)    | Jest + Supertest                   | part of 148 | Every endpoint and status code: validation 400s, 401 without/with a bad token, viewer 403, 404, 409 transitions, error-body shape, no stack traces leaked                                                                                 |
| **Frontend** (component)           | Vitest + Vue Test Utils + axe-core | 149         | Order list rendering, create form validation and server-error mapping, status actions and confirmation, viewer mode, URL sync, pagination, priority popover, session expiry handling, **automated accessibility checks**                  |

The brief asked for at least two backend unit tests for order creation and validation. Those are covered directly in `apps/api/tests/modules/orders/order.service.test.ts` and `orders.api.test.ts`, and the frontend "renders the order list" test is in `apps/web/tests/components/OrderTable.test.ts`.

Coverage: about 97% of statements in the shared package and 99% in the API; the uncovered lines are mostly defensive fallbacks that normal input cannot reach. Coverage was used to find untested branches, not as a target in itself.

### Edge cases tested on purpose

These are the failure modes most likely to hurt a real user, each with a dedicated test:

- **Browser and server disagree about "today"** (late evening west of UTC): the server is the authority and the form shows its error on the due-date field.
- **Session expires mid-use:** any 401 signs the user out and returns them to sign-in with a message, then back to where they were.
- **Search text with SQL wildcards or quotes** (`50%`, `a_b`, `O'Brien`): escaped, so `50%` does not match "5000 Alloy".
- **Page number past the end** (e.g. after filtering): the store clamps to the last page.
- **Two managers change the same order:** the second gets a 409 with a clear message and the list refreshes.

### Beyond automated tests

- **End-to-end walkthrough in a real browser:** sign in as manager and viewer, filter, search, sort, paginate, create with invalid then valid input, start and complete an order, refresh to confirm persistence, stop the API to check the error and retry states.
- **Accessibility:** axe-core in real Chrome on every dashboard state in both themes (0 violations); a keyboard-only pass (skip link, `/` to search, focus trapped in dialogs and returned on close); Lighthouse accessibility 100 on the sign-in page.
- **Responsive:** no horizontal scrolling from 320 px to 1,440 px, including 200% zoom; a 120-character unbroken product name still wraps correctly.

---

## Scalability and the path to microservices

### Already in place for thousands of orders

- **Server-side pagination, filtering, sorting and counting.** The browser only ever receives one page. Counts come from the database, so they stay correct at any size.
- **Indexes** on `(status, due_date)`, `due_date` and `created_at` match the filters and sorts the UI uses.
- **Priority sorting in SQL**, so "most urgent first" works across all pages without loading every order into memory.
- **Stateless API.** Authentication is a signed JWT, so any number of API instances can run behind a load balancer with no shared session store.
- **Bounded inputs:** page size capped at 100, 10 kB JSON body limit, search length capped.
- **WAL mode** lets reads continue during writes.
- **Configuration only through environment variables**, and the API is packaged as a Docker image, so the same build runs anywhere.

### Next steps as load grows

1. **Postgres instead of SQLite.** SQLite allows one writer at a time and lives on one machine. Postgres removes both limits. Because services only depend on the `OrderRepository` interface, this is a new `PostgresOrderRepository` plus a migration, with no change to services, controllers or the UI. The priority expression is plain SQL that ports directly.
2. **Keyset (cursor) pagination** instead of `OFFSET` once tables reach hundreds of thousands of rows, since deep offsets get slower.
3. **Caching:** short-lived caching of the summary counts (or a counts table updated on write), and HTTP caching with ETags for list responses.
4. **Load balancing and horizontal scaling** of the stateless API; read replicas for list traffic, which dominates writes in a dashboard.
5. **Rate limiting** on login and write endpoints, and refresh-token rotation for longer sessions.
6. **Observability:** structured logs with request IDs, metrics (latency, error rate per endpoint) and tracing.

### Splitting into services

The code is already organised as a **modular monolith**: `modules/orders` and `modules/auth` share nothing but small interfaces and the `@sudu/shared` contract. That makes the split incremental rather than a rewrite:

```mermaid
flowchart LR
  Web["Web app"] --> GW["API gateway<br/>(auth, routing, rate limits)"]
  GW --> Identity["Identity service<br/>users, roles, tokens"]
  GW --> Orders["Order service<br/>orders, status rules"]
  Orders --> ODB[("Orders DB")]
  Identity --> IDB[("Users DB")]
  Orders -- "OrderCreated / OrderStatusChanged" --> Bus{{"Event bus<br/>(Kafka / NATS)"}}
  Bus --> Priority["Priority service<br/>(rules today, ML model later)"]
  Bus --> Other["Inventory · Scheduling · Notifications"]
```

1. **Order management becomes its own service** with its own database, exposing the same REST contract defined in `@sudu/shared` (published as a versioned package or an OpenAPI spec).
2. **Identity moves out** behind an API gateway; services verify tokens with a public key (switching from HS256 to RS256/JWKS) so no service needs the signing secret.
3. **Events instead of direct calls.** The order service publishes `OrderCreated` and `OrderStatusChanged` (via a transactional outbox, so an event is never lost or sent for a change that rolled back). Inventory, scheduling and notifications react to them without the order service knowing they exist.
4. **The priority score becomes a service.** Today it is a pure function with a stable input/output shape. That boundary is exactly where a trained model can be dropped in later, scoring orders from history, machine capacity and material availability, without changing the API or the UI.
5. **IDs:** move the public identifier to a time-sortable UUID (UUIDv7) so separate services can create IDs without coordinating.

---

## Assumptions

| Area                    | Assumption                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Statuses**            | Exactly three: Pending, In Progress, Completed. They are defined in one place, so adding e.g. "On Hold" is a small change.                                                                                                                                                                                                         |
| **Status rules**        | Pending ⇄ In Progress, In Progress → Completed; **Completed is final** (one-way, confirmed in the UI). Pending → Completed directly is not allowed. The brief's example ("toggle between Pending and In Progress") is supported as the Start / Move back to Pending pair. Enforced on the server (409), not just hidden in the UI. |
| **What PATCH updates**  | Only the status, as the brief states. Editing other fields and deleting orders are out of scope.                                                                                                                                                                                                                                   |
| **New orders**          | Always start as Pending; the client cannot choose the initial status.                                                                                                                                                                                                                                                              |
| **Quantity**            | A whole number of units from 1 to 1,000,000 (the upper bound catches typos).                                                                                                                                                                                                                                                       |
| **Due date**            | A calendar date without time. On creation it must be a real date and **not before today**, where "today" is the server's date in **UTC**. Seed data may include overdue orders, because it represents history.                                                                                                                     |
| **Order ID**            | Auto-increment integer, displayed as `PO-00042`.                                                                                                                                                                                                                                                                                   |
| **Users and roles**     | Two roles: **manager** (full access) and **viewer** (read-only). Accounts are created by the seed script from environment variables; there is no sign-up or password reset.                                                                                                                                                        |
| **Sessions**            | JWT valid for 8 hours (one shift), stored in `sessionStorage` so it ends when the tab closes.                                                                                                                                                                                                                                      |
| **Priority score**      | A transparent, rule-based heuristic presented honestly as such in the UI ("Rule-based estimate: 70% due-date urgency, 30% order size"). Not a trained model.                                                                                                                                                                       |
| **Single-page app**     | A sign-in view plus one dashboard view; all order features live on the dashboard.                                                                                                                                                                                                                                                  |
| **Language and locale** | English UI; dates shown in the browser's locale, calculated in UTC.                                                                                                                                                                                                                                                                |

---

## Deployment

| Part        | Platform                   | How                                                                                                                                                                                                                                                                                                                                     |
| ----------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Web app** | Vercel                     | [`vercel.json`](vercel.json) builds only the web workspace and serves the static files. Requests to `/api/*` are **rewritten to the API**, so the browser talks to one origin (no CORS preflights, no API URL baked into the build). It also sets security headers and long-term caching for hashed assets.                             |
| **API**     | Render (free tier, Docker) | [`render.yaml`](render.yaml) Blueprint builds the [`Dockerfile`](Dockerfile): a two-stage build whose runtime image holds only production dependencies and compiled JavaScript. On start it applies migrations, seeds **only if the database is empty**, then serves. `JWT_SECRET` is generated by Render and never stored in the repo. |

**Free-tier trade-off, accepted for a demo:** the Render instance sleeps after about 15 minutes without traffic and has no persistent disk. The first request after a sleep takes 30–60 seconds, and each wake-up recreates the database from the 40 demo orders, so orders created on the live demo do not survive a long idle period. If the first request times out while the server wakes, the app shows "Can't reach the server" with a **Try again** button. On a paid plan, attaching a disk and pointing `DATABASE_PATH` at it keeps data across restarts with the same image; the seed's `--if-empty` mode already protects existing data.

---

## Known limitations and next steps

- **Free-tier hosting** resets demo data after idle periods (see above).
- **No edit or delete** of orders, by design (the brief asks for status updates only). Next would be soft-delete and an **audit trail** of who changed what and when, which matters in manufacturing.
- **No password reset or user management**; accounts come from configuration.
- **"Today" is UTC.** A multi-site deployment should use each plant's time zone for "overdue".
- **Screen reader testing** was automated (axe-core) plus keyboard testing; a full manual pass with NVDA/VoiceOver is still to do.
- **Real-time updates** (WebSocket or server-sent events) so several managers see changes without refreshing.
- **Rate limiting** on login, and refresh tokens.

---

## AI Usage Log

### How I worked with AI

I used AI as a fast implementer and a sparring partner, not as the decision-maker. I set it up deliberately as a **step-by-step, review-gated process**. My very first instruction was to work "in a thorough step by step process which is a back and forth in prompting, generating and manual review by me instead of just fully going autopilot".

**Tools:** ChatGPT (`_[fill in model]_`) for a first rough build plan; **Claude Code** (Claude Opus 5.5, in VS Code) for requirements analysis, design and plan drafting, and code generation.

**The workflow**

1. **Understand before building.** I had the AI analyse the brief and list gaps and ambiguities, then made it re-check that each one was real against the brief's wording. One "gap" was rejected because the brief already answered it.
2. **Decide.** For each real gap the AI laid out options with trade-offs. I made the calls (table below), and they were recorded as decision records before any code existed.
3. **Design, then plan.** The AI drafted a design document and an 18-task implementation plan; I reviewed and approved both, and added requirements to them (the UI/UX and accessibility standard, SuDu's brand theme).
4. **Build in small, test-first steps.** For each task the AI wrote the failing tests first, then the code, then ran the full check suite (tests, type check, lint, build, format). It **stopped after every task** for my review. I made **every commit myself**; the AI was not allowed to commit.
5. **Verify independently of the AI's own claims.** Tests were checked by deliberately breaking the code; the UI was checked in a real browser, with axe-core and Lighthouse; bugs found this way were fixed with a test first.
6. **Final pass.** _[fill in: the edits you made yourself before pushing, e.g. renamed X, simplified Y, adjusted copy Z]_

### Decisions I made

| Area                  | What I decided                                                                                                                                                                                      | Where the idea came from                                                             |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Process               | Step-by-step, review-gated build; I make all commits; docs and AI files kept out of commits until the final push                                                                                    | Me                                                                                   |
| Language              | TypeScript across the whole stack                                                                                                                                                                   | Me (AI listed it as an option)                                                       |
| Scope                 | Implement **all** optional extras (auth, priority score, frontend tests, deployment) while keeping deployment until the end                                                                         | Me                                                                                   |
| Roles                 | Added a read-only **viewer** role to demonstrate role-based access                                                                                                                                  | Me (AI listed it as an alternative to a single role)                                 |
| **Testing framework** | **Rejected the AI's initial choice of Vitest for the backend** and required **Jest**, because the brief names Jest/Mocha. Accepted Vitest for the frontend only after comparing it with `vue3-jest` | Me (challenged the AI's proposal)                                                    |
| Dependencies          | **Cut the AI's proposed query builder (Kysely)** in favour of plain parameterised SQL, and asked for every library to be justified                                                                  | Me (challenged the AI's proposal)                                                    |
| Code quality bar      | Made modular, readable, DRY/SOLID code an explicit review criterion for every task                                                                                                                  | Me                                                                                   |
| Status workflow       | Pending ⇄ In Progress → Completed (final), enforced server-side with 409                                                                                                                            | AI proposed three options; I chose this one                                          |
| Due dates             | Reject past dates on creation (UTC "today")                                                                                                                                                         | AI proposed; I approved                                                              |
| Database              | SQLite behind a repository interface with a Postgres path                                                                                                                                           | AI recommended; I approved                                                           |
| Priority score        | 70/30 urgency/size bands, computed in SQL for cross-page sorting, presented as a rule-based heuristic                                                                                               | AI proposed the formula; I approved it and the "honest AI" framing                   |
| Architecture          | Modular monolith (routes → controller → service → repository), shared rules package, dependency injection                                                                                           | AI drafted in the design doc under my DRY/SOLID requirement; I reviewed and approved |
| UI/UX                 | Raised the bar to a production-grade, accessible dashboard; **brought in SuDu AI's own brand theme** and approved the font change                                                                   | Me                                                                                   |
| Hosting               | Web on Vercel; when Railway's trial had expired, chose Render's free tier over a paid plan or extra rework, accepting the documented trade-off                                                      | Me (AI laid out three options)                                                       |

### Where review changed the outcome

Some examples where checking the AI's work, rather than accepting it, made a real difference:

- **Vitest → Jest** for the backend, after I pointed out the brief names Jest (entry #3).
- **A misleading test caught.** The AI's first priority test claimed float weights would round 85.5 down; checking showed that was false for that case. It was replaced with a test proven to fail against a naive implementation (entry #10).
- **A schema bug in the approved design:** `CHECK (date(x) = x)` lets invalid dates through in SQLite; fixed to `IS` and proven with a direct check (entry #12).
- **A password bug found by a manual check:** an unquoted `#` in `.env` silently truncated the demo password; fixed and guarded by a test (entry #14).
- **A test that passed for the wrong reason** was found by deliberately breaking the logout code, then fixed (entry #16).
- **Real-browser checks found UI bugs** that unit tests could not: dialog text overflowing, an invisible dark-mode button, the table overflowing at 1,024–1,180 px, focus being lost after a status change (entries #17, #18).
- **Brand vs accessibility:** SuDu's own white-on-emerald button fails WCAG AA (2.5:1). The colours were kept and only the text colour pairing changed (entry #15).

### Every AI interaction

Each row summarises my request in technical terms, what the AI produced (files created or changed) and what I did with it. **The exact, unedited wording of every prompt** is in [`AI_USAGE_LOG.md`](AI_USAGE_LOG.md) under the same number, together with a fuller record of each response; the complete session transcripts are kept as the source of truth. Full responses are not reproduced here to keep the README readable.

| #   | Stage                  | My request (summarised)                                                                                                                                                                                                                                | Relevant output (files, briefly)                                                                                                                                                                            | How I used or changed it                                                                                                                                                                                                                                                                                                         |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0   | Pre-planning (ChatGPT) | Turn the brief into a staged, review-gated implementation plan with global instructions and copy-paste Claude Code prompts, within my chosen stack and architecture (exact prompt below this table)                                                    | A nine-stage build plan (`chatgpt_plan.md`)                                                                                                                                                                 | Used as a second opinion and compared against Claude's plan in #2. Kept the staged approach; dropped its client-side summary counts, which become wrong once the list is paginated. I later revised two of its starting choices myself: JavaScript to TypeScript, and Vitest to Jest on the backend because the brief names Jest |
| 1   | Requirements           | Analyse the brief in depth before any design; work in a review-gated, step-by-step loop rather than autonomously                                                                                                                                       | Requirements matrix, 7 candidate gaps, open questions                                                                                                                                                       | Answered the questions myself (#2); rejected one gap as already answered by the brief                                                                                                                                                                                                                                            |
| 2   | Planning               | Fix the deadline, TypeScript across the stack, all optional extras with deployment last; SQLite behind a repository; critique the ChatGPT plan; verify every gap against the brief's wording and log it                                                | Verified gap register (`DECISIONS.md`), critique of the ChatGPT plan, draft build plan                                                                                                                      | Set scope and constraints; required evidence for each gap                                                                                                                                                                                                                                                                        |
| 3   | Decisions              | Accept the proposed rules for status, due dates and priority; add a read-only viewer role; **replace Vitest with Jest on the backend** to match the brief; keep docs and AI files out of commits until the final push; enforce modular, DRY/SOLID code | Backend test stack moved to Jest + Supertest; Kysely and jose dropped; architecture mapped to SOLID/DRY                                                                                                     | My pushback changed the test stack and the dependency list and set the quality bar                                                                                                                                                                                                                                               |
| 4   | Design                 | Choose Vitest + Vue Test Utils for the frontend                                                                                                                                                                                                        | Full design document                                                                                                                                                                                        | Reviewed and approved                                                                                                                                                                                                                                                                                                            |
| 5   | Design                 | Add a production-grade UI/UX and accessibility standard (WCAG, ARIA, keyboard, HCI practice) to the design                                                                                                                                             | UI/UX standard section in the design doc                                                                                                                                                                    | Added this requirement; approved the design                                                                                                                                                                                                                                                                                      |
| 6   | Planning               | Produce the stage-by-stage implementation plan; the AI must not commit                                                                                                                                                                                 | 18-task, test-first plan with review stops and 5 named edge cases                                                                                                                                           | Approved; kept every commit to myself                                                                                                                                                                                                                                                                                            |
| 7   | Task 1                 | Implement the workspace scaffold                                                                                                                                                                                                                       | Root `package.json`, `tsconfig.base.json`, ESLint/Prettier, one package per workspace, smoke tests                                                                                                          | Reviewed, re-ran the checks, committed                                                                                                                                                                                                                                                                                           |
| 8   | Task 2                 | Implement the shared domain rules                                                                                                                                                                                                                      | `packages/shared/src/orders/{order-status,order-number,limits}.ts`, `dates/iso-date.ts` (57 tests)                                                                                                          | Reviewed; approved `po42` as a valid order-number search                                                                                                                                                                                                                                                                         |
| 9   | Task 3                 | Implement validation schemas and the API contract                                                                                                                                                                                                      | `order.schemas.ts`, `sorting.ts`, `auth/`, `validation/messages.ts`, `api/api-types.ts` (64 tests)                                                                                                          | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 10  | Task 4                 | Implement the priority score                                                                                                                                                                                                                           | `packages/shared/src/priority/priority.ts` (41 tests); a misleading test caught and replaced                                                                                                                | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 11  | Task 5                 | Implement the API foundation                                                                                                                                                                                                                           | `app.ts`, `shared/{config,clock}.ts`, `shared/errors/`, `shared/http/`                                                                                                                                      | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 12  | Task 6                 | Implement persistence                                                                                                                                                                                                                                  | `shared/db/` (connection, migrator, migration 001), `modules/orders/{order.repository,sqlite-order.repository,priority-sql,order.mapper}.ts`; `IS` schema fix                                               | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 13  | Task 7                 | Implement the order service                                                                                                                                                                                                                            | `modules/orders/order.service.ts` and an in-memory fake repository for tests                                                                                                                                | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 14  | Tasks 8–10             | Implement auth, the order endpoints and the seed/server as one reviewable batch                                                                                                                                                                        | `modules/auth/**`, `order.{controller,routes}.ts`, `container.ts`, `server.ts`, `shared/db/{seed,seed-data}.ts`, migration 002; `.env` `#` bug fixed                                                        | Batched for one review; committed                                                                                                                                                                                                                                                                                                |
| 15  | Theme                  | Apply SuDu AI's brand theme (palette, typography, hover states) from the live site                                                                                                                                                                     | Design-doc section with the extracted tokens and the brand pairings that fail contrast                                                                                                                      | Set the brand direction; approved the accessible pairings                                                                                                                                                                                                                                                                        |
| 16  | Task 11                | Swap to SuDu's fonts and implement the web foundation                                                                                                                                                                                                  | `apps/web/src/styles/`, `api/`, `stores/auth.store.ts`, `router/`, `views/LoginView.vue`, layout and common components                                                                                      | Approved the font change; reviewed, committed                                                                                                                                                                                                                                                                                    |
| 17  | Tasks 12–15            | Implement the dashboard as one reviewable batch                                                                                                                                                                                                        | `stores/orders.store.ts`, `composables/`, `components/orders/**`, `components/common/**`, `views/DashboardView.vue`                                                                                         | Reviewed, committed                                                                                                                                                                                                                                                                                                              |
| 18  | Tasks 16–18            | Run end-to-end verification and the final audit; deploy (web on Vercel, API on a separate host)                                                                                                                                                        | Fixes in `http.ts`, `PriorityBadge.vue`, `OrderStatusActions.vue`, `DashboardView.vue`, a favicon; `Dockerfile`, `.dockerignore`, `vercel.json`, seed `--if-empty` mode                                     | Chose the hosting split                                                                                                                                                                                                                                                                                                          |
| 19  | Deployment             | Deploy the API; polish the UI further                                                                                                                                                                                                                  | Railway refused (trial expired); `render.yaml` Blueprint for Render                                                                                                                                         | Chose Render's free tier over a paid plan or extra rework                                                                                                                                                                                                                                                                        |
| 20  | Documentation          | Draft the README from the project's records                                                                                                                                                                                                            | `README.md` first draft from `DECISIONS.md`, the design doc and the AI log, then shortened to file-level summaries                                                                                          | Checked everything finally so that it meets Sudu AI's requirements and committed.                                                                                                                                                                                                                                                |
| 21  | UI polish              | Install the open-source UI/UX Pro Max skill, polish the UI against it, and list the demo logins on the sign-in screen for evaluators                                                                                                                   | Skill reviewed before install; UI audited against its checklist; `config/demo-accounts.ts`, `components/auth/DemoAccounts.vue`, `LoginView.vue` (10 new tests); Vercel variables set and live site verified | Kept the SuDu brand over the skill's generic palette; fixed the Render passwords myself                                                                                                                                                                                                                                          |

<details>
<summary><b>Prompt #0 (ChatGPT), exact wording</b></summary>

```text
I have received a full-stack engineering pre-task as part of a job application process for a company called SuDu AI. I want you to help me translate the assessment into a comprehensive, structured implementation plan that I can execute using Claude Code.

I have an understanding of full-stack development, the relevant technology stack, software architecture, and prompt engineering. I already have a clear direction for how I want to approach this project, and I want to establish a disciplined implementation workflow that prioritises clean architecture, maintainability, correctness, and engineering best practices.

My objective is to deliver a professional, production-minded assessment that demonstrates strong full-stack engineering capabilities, sound technical judgment, and an understanding of the business problem. I also want to maintain control over the implementation process, reviewing and understanding the decisions made at every stage rather than accepting large amounts of generated code without verification.

**Your role**

Act as a senior full-stack engineer, software architect, and technical reviewer working alongside me.

I will establish the overall technical direction and implementation requirements. Your responsibility is to translate those requirements into a detailed engineering roadmap and actionable Claude Code prompts, identify potential technical issues, and help ensure that the implementation follows the intended architecture.

Do not unnecessarily change established technical decisions or introduce alternative technologies simply for the sake of sophistication. Where you believe an alternative would provide a meaningful advantage, explain the trade-offs and let me make the decision.

**Project context**

The assessment requires me to build a Production Order Dashboard for SuDu AI's AI-driven ERP and MES platform.

The application must allow manufacturing managers to:
- View production orders.
- Create new production orders.
- Update the status of existing production orders.

The intended technology stack and architectural direction are:

- Frontend: Vue 3 with Vite.
- Language: JavaScript.
- State management: Pinia.
- Backend: Node.js with Express.
- Database: SQLite.
- API architecture: RESTful endpoints.
- Validation: A suitable lightweight validation library.
- Testing: Vitest and Supertest where appropriate.
- Styling: Custom CSS with a consistent, professional design system.

I want to use a modular-monolith architecture with clear separation between frontend and backend responsibilities. Within the backend, keep routing, controllers, business logic, validation, and database access appropriately separated.

The frontend should use reusable Vue components, centralised state management, and a dedicated API service layer.

The implementation should remain straightforward and appropriately scoped for the assessment. Avoid unnecessary abstractions, dependencies, and premature distributed-system architecture.

I will provide the complete original assessment below. Treat it as the primary source of truth. Do not overlook mandatory requirements or mistakenly turn optional requirements into mandatory ones.

[PASTE THE COMPLETE SUDU AI ASSESSMENT HERE]

**What I want you to produce**

I want a complete, staged implementation plan consisting of detailed prompts that I can give to Claude Code sequentially.

### 1. Requirements analysis

Thoroughly analyse the assessment and translate it into an actionable engineering checklist.

Separate:
- Mandatory functional requirements.
- Frontend requirements.
- Backend requirements.
- Database requirements.
- Testing requirements.
- Architecture and scalability expectations.
- Documentation requirements.
- AI usage documentation requirements.
- Optional bonus features.
- Final submission requirements.

Identify ambiguities, potential edge cases, and implementation considerations.

Preserve the original assessment's scope and distinguish between what is explicitly required and what is an engineering improvement worth incorporating.

### 2. Architecture and technology decisions

Use the technology stack and architectural direction I have established above.

Define how the different parts of the application should interact, including:

- Vue 3 application structure.
- Pinia store responsibilities.
- Frontend API service layer.
- Express application structure.
- REST API design.
- Backend validation.
- Business logic separation.
- SQLite database integration.
- Error-handling strategy.
- Testing architecture.

Explain important architectural decisions and trade-offs, but do not turn the project into an unnecessarily complex enterprise system.

The architecture should be maintainable, extensible, and appropriate for an ERP feature that could eventually become part of a larger platform.

### 3. Project structure

Define a professional directory structure for the complete project.

Ensure appropriate separation of responsibilities across:
- Frontend components.
- State management.
- API services.
- Styling and assets.
- Backend routes.
- Controllers.
- Services.
- Repositories.
- Validation.
- Database configuration.
- Middleware.
- Tests.
- Documentation.

Keep the structure consistent with the selected stack and avoid unnecessary layers.

### 4. Sequential Claude Code implementation prompts

This is the most important part of the deliverable.

Create a series of detailed, self-contained prompts that I can copy and paste into Claude Code one at a time.

The implementation should follow a logical engineering sequence, with each stage building on the previous stage.

Each prompt must include:

1. **Context:** What has already been established and what the current stage is responsible for.
2. **Objectives:** The specific outcome expected from the stage.
3. **Implementation tasks:** Detailed instructions covering what needs to be developed.
4. **Architecture constraints:** How the implementation should fit into the established project structure.
5. **Engineering standards:** Coding conventions, validation, error handling, and maintainability expectations.
6. **Edge cases:** Important scenarios that should be considered.
7. **Scope restrictions:** What must not be implemented during the current stage.
8. **Verification:** How Claude Code should test and validate its implementation.
9. **Reporting:** What files were created or modified, what commands were executed, and the actual results.
10. **Review checkpoint:** A requirement to stop and wait for my approval before proceeding.

Structure the stages in a logical dependency order. My proposed sequence is:

1. Requirements analysis, project initialization, and architecture.
2. Backend foundation and database design.
3. REST API implementation.
4. Backend unit and integration testing.
5. Vue 3 frontend and dashboard implementation.
6. Frontend/backend integration and end-to-end verification.
7. Accessibility, responsive design, and production-quality review.
8. README, architecture documentation, scalability discussion, and AI Usage Log.
9. Final assessment audit and submission readiness.

You can adjust the sequence if there is a concrete engineering reason to do so, but explain any changes.

Optional features should be evaluated separately and should not interfere with completing the mandatory requirements.

### 5. Global Claude Code project instructions

Before generating the individual implementation prompts, create a comprehensive set of global project instructions that I can provide to Claude Code at the beginning of the project.

These instructions should establish:

- The original assessment as the source of truth.
- The selected technology stack.
- The agreed architecture.
- Project-wide engineering standards.
- Coding conventions.
- Separation of concerns.
- Input validation requirements.
- Error-handling expectations.
- Testing requirements.
- Database practices.
- Documentation standards.
- AI usage transparency.
- The staged, approval-based implementation workflow.

These global instructions should also establish Claude Code's responsibility to inspect existing files before making changes, preserve working implementations, and avoid unnecessary rewrites.

The individual stage prompts should build upon these instructions rather than repeatedly redefining the entire project.

### 6. Engineering quality expectations

The implementation plan must enforce the following standards throughout the project:

- Clean, modular, maintainable code.
- Appropriate application of DRY and SOLID principles.
- Clear separation of concerns.
- Consistent naming conventions.
- Backend-side validation.
- Parameterized database queries.
- Consistent API response structures.
- Appropriate HTTP status codes.
- Centralised error handling.
- Meaningful automated tests.
- Isolated test databases.
- Responsive and accessible UI.
- Proper loading, empty, success, and error states.
- Environment-based configuration.
- Security-conscious development.
- Practical scalability considerations.

Avoid:
- Premature optimization.
- Unnecessary dependencies.
- Overengineering.
- Excessive abstractions.
- Unnecessary microservices.
- Superficial tests.
- Hardcoded data presented as real API integration.
- Placeholder implementations.
- Unverified claims about functionality.
- Rewriting working code without a clear reason.

### 7. Documentation and AI usage

The final repository must contain a professional README covering:

- Project overview.
- Technology stack.
- Setup and installation.
- Environment configuration.
- Database initialization.
- Running the frontend and backend.
- Testing instructions.
- Architecture overview.
- Technical decisions.
- Scalability considerations.
- Assumptions and limitations.
- Future improvements.
- Business alignment with SuDu AI's automation objectives.

The AI Usage Log is particularly important because the assessment explicitly requires actual AI prompts, relevant outputs, and explanations of how generated material was incorporated or modified.

Establish an AI documentation workflow from the beginning.

Maintain an `AI_USAGE_LOG.md` file and ensure that actual prompts and outputs are recorded accurately. Do not fabricate interactions, outputs, or personal contributions.

Let me know when I should capture a prompt and its corresponding output for the final documentation.

### 8. Final assessment readiness

The final implementation stage should perform a rigorous review against every original assessment requirement.

The audit should cover:

- Functional completeness.
- API behaviour.
- Database persistence.
- Input validation.
- Frontend/backend integration.
- Automated testing.
- Production builds.
- Error handling.
- Basic security practices.
- Accessibility.
- Responsive behaviour.
- Documentation.
- Repository cleanliness.
- Submission readiness.

Use evidence-based completion statuses rather than assuming something works because the corresponding code exists.

Identify missing requirements, partially implemented functionality, unverified behaviour, and remaining risks.

Do not introduce optional features until the mandatory requirements have been implemented and verified.

**How I want the final response structured**

Produce the deliverable in the following order:

1. Recommended implementation approach.
2. Comprehensive requirements analysis.
3. Technology stack and architectural decisions.
4. Proposed project directory structure.
5. Global Claude Code project instructions.
6. Sequentially numbered Claude Code implementation prompts.
7. Optional bonus-feature evaluation strategy.
8. Execution notes and manual review checkpoints.

Make every implementation prompt sufficiently detailed to be copied directly into Claude Code.

Maintain consistency across all prompts, particularly regarding the architecture, naming conventions, technology choices, and implementation boundaries.

The final plan should reflect a deliberate engineering approach, with clear technical direction and controlled execution.

I want to build a robust, well-structured application that satisfies the assessment, demonstrates strong engineering judgment, and gives me the ability to confidently explain the implementation and its architectural decisions during a technical interview.

Do not implement the application yourself. Your deliverable is the complete engineering plan, global project instructions, and sequential Claude Code prompts.
```

</details>
