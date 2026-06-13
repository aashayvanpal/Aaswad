# Aaswad — Feature Tracker

Living source of truth for all planned work. Updated as features move through the pipeline.

**Status legend:** ⬜ Not started · 🟡 In progress · ✅ Done · ⏸ Blocked / waiting on decision · ❄ Deferred

---

## Architectural Foundations (Decided)

| Decision | Choice | Notes |
|---|---|---|
| **User hierarchy** | 3-tier: Admin → Caterer → Customer | Multi-tenant SaaS |
| **Tenant scoping** | `catererId` field on every tenant-owned document | Simpler than DB-per-tenant |
| **Legacy data** | All existing orders/items/customers assigned to the single existing caterer (you) | One-time backfill migration |
| **TypeScript** | Gradual — new files `.tsx`, convert existing when touched | No dedicated migration pass |
| **Root-cause fixing** | Always preferred over patching symptoms | |
| **UI framework** | MUI v9 + SCSS only | No Tailwind / styled-components |
| **API caching** | RTK Query (already started with `ordersApi`) | Migrate remaining resources |
| **API loading pattern** | Loader → fade-in success → `<Alert>` error — reusable across every page | Build once, apply everywhere |

## Open Decisions (Deferred — Not Blocking)

| Decision | Resolve when | Options |
|---|---|---|
| Customer-to-caterer linkage | Second caterer onboards | Subdomain · URL path slug · QR code · login-time pick |
| Admin (tier-1) UI structure | After caterer SaaS works | Separate `/platform-admin/*` group · Separate app |
| Caterer signup flow | Before going public | Self-service with payment · Admin-creates manually |
| Customer accounts | Group 5 (Customers) | Required login · Guest checkout · Both |
| WhatsApp bill delivery | Group 3 (Bills) | `wa.me` link · Web Share API · PDF + share |
| Backup storage | Group 9 (Backup) | Local JSON · S3 · Mongo dump · email-to-self |

---

## Group 1 — Foundation ✅ (See `docs/GROUP_1_FOUNDATION.md` for notes)

Everything else depends on this. Auth, scoping, reusable patterns.

| # | Feature | Status | Notes |
|---|---|---|---|
| 1.1 | Add `role` field to User model (`admin` / `caterer` / `customer`) | ✅ | enum + index |
| 1.2 | Add `catererId` field to all tenant-owned models (`Order`, `Item`, `Customer`, `MultiOrder`, `EventOrders`, `Ingredient`, `Query`) | ✅ | indexed |
| 1.3 | Legacy data migration script — backfill `catererId` on existing records | ✅ | `scripts/backfillCatererId.js` |
| 1.4 | JWT payload includes `{ userId, role, catererId }` | ✅ | secret moved to env |
| 1.5 | Backend tenant-scoping middleware — auto-filter every query by `req.user.catererId` | ✅ | ALS + Mongoose plugin |
| 1.6 | Frontend route guards: `<AdminRoute>`, `<CatererRoute>`, `<CustomerRoute>` | ✅ | `client/src/auth/` |
| 1.7 | Redirect to `/signin` when token missing / expired | ✅ | axios 401 interceptor + RequireAuth |
| 1.8 | Axios instance with base URL + auth interceptor + error interceptor | ✅ | `client/src/config/axios.js` |
| 1.9 | `BASE_URL` config constant for deployment flexibility | ✅ | `VITE_API_BASE_URL` |
| 1.10 | `getUserDetails` reusable util (audit if it exists first) | ✅ | cleaned up |
| 1.11 | Reusable mobile number validation util | ✅ | `client/src/utils/validation.js` |
| 1.12 | Reusable API call pattern (loading skeleton → fade-in → `<Alert>` error) | ✅ | `client/src/components/AsyncBoundary.jsx` |
| 1.13 | TypeScript setup (tsconfig, vite.config update, allowJs) | ✅ | already configured; 4 `.tsx` files in repo |

---

## Group 2 — Orders ✅

| # | Feature | Status | Notes |
|---|---|---|---|
| 2.1 | Fix amount calculation — save total in DB, read from DB | ✅ | `order.amount.{subtotal,transport,misc,advance,total,balance}` persisted |
| 2.2 | Strip redundant fields from order payload | ✅ | items→`{itemId,name,price,measured,quantity}`; `customerId`; number coercion |
| 2.3 | Complete CRUD orders audit | ✅ | try/catch + status codes; patchOrder pattern; legacy routes removed |
| 2.4 | Reorder feature | ✅ | `reorder` action in cartSlice; pre-fills items + customer |
| 2.5 | Filter orders by date range | ✅ | Global date pickers in /orders header, all 3 sections |
| 2.6 | Orders scoped to logged-in caterer only | ✅ | tenantScope plugin (Group 1) |

---

## Group 3 — Bills 🟡 (core done; WhatsApp pending real-device test)

| # | Feature | Status | Notes |
|---|---|---|---|
| 3.1 | Professional bill design (NOT AI-generated look) | ✅ | Framed gold/cream catering design, `buildBill.js`; two kinds (itemized + per-plate) |
| 3.2 | Bill preview before print/send | ✅ | `BillPreviewDialog` — WYSIWYG iframe of the literal PDF |
| 3.3 | WhatsApp bill generation | 🟡 | Web Share API (real PDF) + `wa.me` fallback; `VITE_WHATSAPP_NUMBER` env var added as fallback number; confirm on a real phone |
| 3.4 | Bill correctly shows items, transport, misc, advance, totals | ✅ | Reads persisted `order.amount`; conditional rows |

---

## Group 4 — Items ✅

| # | Feature | Status | Notes |
|---|---|---|---|
| 4.1 | Fix 500 error on `/items/:item_id` | ✅ | Missing route alias added; controller rewritten with try/catch |
| 4.2 | CRUD items complete fix (incl. lunch category bug) | ✅ | `checkforAll` mutation bug fixed; category uses filter+join/split |
| 4.3 | `/items` page complete redesign (card grid, gold/dark brand) | ✅ | Card grid 2→5 cols, search, sort, category tabs, display toggle |
| 4.4 | `/items/:item_id` detail page redesign | ✅ | Image hero, chips, clean layout |
| 4.5 | `/items/add` and `/items/edit/:item_id` redesign | ✅ | MUI form, chip category input, image preview |
| 4.6 | Clear filter button on `/items` | ✅ | Chip appears when filters active |
| 4.7 | Sort items on `/items` | ✅ | A–Z / Z–A / ₹↑ / ₹↓ toggle |

---

## Group 5 — Customers 🟡

| # | Feature | Status | Notes |
|---|---|---|---|
| 5.1 | `customersApi.js` RTK Query service + register in store | ✅ | 5 hooks |
| 5.2 | CRUD customers — complete audit + fix | ✅ | Controller, api layer, MUI redesign |
| 5.3 | Customer detail page shows all orders filtered to that customer | ✅ | ViewCustomer.js filters by `customer.customerId` |
| 5.4 | Clicking an order in customer view → `/orders/:id` | ✅ | Table row click navigates |
| 5.5 | Customer time/history view | ✅ | Order table in ViewCustomer |
| 5.6 | Search customer by address | ✅ | DisplayCustomers.js filter extended to match address values |
| 5.7 | Embedded OpenStreetMap on delivery address | ✅ | Google Maps iframe + Google Maps + OSM buttons in ViewCustomer.js |
| 5.8 | Any order creation auto-creates/links customer record | ✅ | `models/utils/autoLinkCustomer.js` — wired into approveController, multiOrderController, eventOrderController |

---

## Group 6 — Multi & Event Orders 🟡

| # | Feature | Status | Notes |
|---|---|---|---|
| 6.1 | Multi-date order schema redesign + flow | ✅ | slots[] per-slot transport/misc/advance; single-page form at /bulk-orders |
| 6.2 | Event order schema redesign + flow | ✅ | Embedded sub-orders; Redux eventId flow; EventSubOrderShow reuses order/Show.js |
| 6.3 | `multiOrdersApi.js` RTK Query + register | ✅ | |
| 6.4 | `eventOrdersApi.js` RTK Query + register | ✅ | |
| 6.5 | CRUD multi-orders | ✅ | List + Show + Create + Edit + Delete; multi-date bill |
| 6.6 | CRUD event orders | ✅ | List + Event detail (3 status sections) + Sub-order Show/Edit + Add/Delete |
| 6.7 | Multi-date bill formatting polish | ⬜ | Structure correct, visual polish pending (see CLAUDE.md note) |
| 6.8 | Migration scripts | ✅ | scripts/migrateMultiOrders.js + migrateEventOrders.js — applied |

---

## Group 7 — UI/UX & Theme Polish ⬜

Cross-cutting — done alongside other groups + a final sweep.

| # | Feature | Status | Notes |
|---|---|---|---|
| 7.1 | Full dark/light theme audit (every page, no hardcoded hex) | ✅ | CartModel + CustomerModal close buttons fixed (were `#000` invisible in dark mode); all admin pages audited |
| 7.2 | Mobile responsiveness — every page (tables → cards on xs/sm) | ✅ | All admin list pages have xs card / md table pattern; MultiOrderShow slot items table added mobile cards |
| 7.3 | Layout & font family fixes | 🟡 | Cormorant + DM Sans done; px→rem audit still pending |
| 7.4 | RTK Query caching tuned (`keepUnusedDataFor`, invalidation tags) | ✅ | All 5 services: orders 60s, customers 120s, eventOrders 120s, items 300s, multiOrders 60s; setupListeners + refetchOnFocus wired |
| 7.5 | `/signin` full-page background fix | ✅ | Complete SCSS rewrite — dark bg, gold card, proper inputs |

---

## Group 8 — Dashboard & Analytics ⬜

| # | Feature | Status | Notes |
|---|---|---|---|
| 8.1 | Dashboard — revenue graphs, order counts, profit/loss | ⏸ | Discuss data model |
| 8.2 | Report generation (date range, export) | ⬜ | |

---

## Group 9 — Backup, Queries, Email, Misc ⬜

| # | Feature | Status | Notes |
|---|---|---|---|
| 9.1 | Backup/restore — full DB export (orders, items, customers, queries) | ⏸ | Format TBD |
| 9.2 | Monthly backup reminder | ⬜ | After 9.1 |
| 9.3 | `/queries` section — review + fix complete feature | ⬜ | Discuss state first |
| 9.4 | Contact-us form → query submission → visible in `/queries` (CRUD + validation) | ⬜ | |
| 9.5 | Email — Welcome (new account) | ⬜ | |
| 9.6 | Email — Order placed (to customer) | ⬜ | |
| 9.7 | Email — Admin notification: new order received | ⬜ | |
| 9.8 | Email — Order approved + billing estimation | ⬜ | |
| 9.9 | Email — Order rejected | ⬜ | |
| 9.10 | Email — Order completed | ⬜ | |
| 9.11 | Email — Bill | ⬜ | |
| 9.12 | Email — Account deletion | ⬜ | |
| 9.13 | Email — Forgot password + edit | ⬜ | |
| 9.14 | `/signin` — 3 options to buy a caterer account | ⏸ | Pricing TBD |
| 9.15 | `/signup` page | ⬜ | |
| 9.16 | User profile image at top right | ⬜ | |
| 9.17 | About us page (read-only) | ⬜ | |
| 9.18 | Dockerize application | ⬜ | After app stable |
| 9.19 | `<a href="tel:...">` and `<a href="mailto:...">` on `/contact` | ✅ | Already present in Contact.tsx INFO_CARDS |

---

## Group 10 — Maps & Location 🔄

| # | Feature | Status | Notes |
|---|---|---|---|
| 10.1 | Add `VITE_GOOGLE_MAPS_API_KEY` to env + `.env.example` | ✅ | Key wired via `VITE_GOOGLE_MAPS_API_KEY`; fallback to keyless embed if missing |
| 10.2 | Create reusable `DeliveryMap.jsx` component | ✅ | `client/src/components/common/DeliveryMap.jsx`; props: address, height, label, showOsm |
| 10.3 | Upgrade `ViewCustomer.js` map embed to Embed API | ✅ | Uses `DeliveryMap`; shows first address |
| 10.4 | Upgrade `Contact.tsx` map embed to Embed API | ✅ | Uses place ID fallback to original embed URL |
| 10.5 | `order/Show.js` — embedded map for delivery address | ✅ | Uses `DeliveryMap`; only when `homeDelivery: true && address` |
| 10.6 | `MultiOrderShow.js` — embedded map for delivery address | ✅ | Uses `DeliveryMap`; only when `homeDelivery: true && address` |
| 10.7 | `EventSubOrderShow` — delivery map | ✅ | Covered automatically — it renders `order/Show.js` as its UI |
| 10.8 | Dashboard — "Delivery Zones" analytics placeholder tile | ✅ | Dashed-border placeholder card; backlog for full heat-map implementation |
| 10.9 | Maps visual refinement — styling, sizing, border-radius, theme polish across all 5 usages | ⬜ | **BACKLOG** — tweak `DeliveryMap.jsx` props (height, label, OSM toggle) per page; Contact page height/layout |
| 10.10 | Dashboard — full delivery zone heat-map (customer pins + clustering) | ⬜ | **BACKLOG** — needs Maps JavaScript API or Leaflet; requires customer address geocoding |
| 10.11 | `/customers` list — "Map View" toggle (all customers pinned) | ⬜ | **BACKLOG** — needs Maps JS API; higher effort |
| 10.12 | `/request` — live geocode preview as address is typed | ⬜ | **BACKLOG** — needs Geocoding API (separate billing) |

---

## Group 11 — Performance ✅

| # | Feature | Status | Notes |
|---|---|---|---|
| 11.1 | Backend: add `.lean()` to all read-only list queries | ✅ | All controllers done; approveController was the only one missing it |
| 11.2 | Backend: compound indexes `{ catererId, status }` on Order, MultiOrder, EventOrder | ✅ | Added to all 3 models |
| 11.3 | Backend: pagination | ❄ | Decided against — field projection chosen instead (see 11.3a) |
| 11.3a | Backend: field projection on all list endpoints (send only what the UI renders) | ✅ | Orders, Customers, MultiOrders, EventOrders list controllers all project slim payloads |
| 11.4 | Frontend: `keepUnusedDataFor` per RTK service | ✅ | See 7.4 |
| 11.5 | Frontend: component render standard — AsyncBoundary across all admin pages | ✅ | OrderList, MultiOrder, MultiOrderShow, DisplayCustomers, ViewCustomer, eventOrders/index, eventOrders/list, order/Show, item/List, item/Show, item/Edit, Dashboard |
| 11.6 | Frontend: audit `useSelector` for inline `.map()` / derived arrays | ✅ | Audited — no violations found |

---

## Group 12 — Email Microservice ⬜

| # | Feature | Status | Notes |
|---|---|---|---|
| 12.1 | Architecture session — confirm queue strategy (Redis Bull vs in-memory), worker structure, retry policy | ⏸ | **Opus session required before any code** |
| 12.2 | Bootstrap `services/email-worker/` — queue setup, job types, Nodemailer wiring | ⬜ | After 12.1 |
| 12.3 | Refactor `POST /sendEmail/:type` routes → thin queue-push handlers | ⬜ | After 12.2 |
| 12.4 | Migrate all email types: orderPlaced, orderApproved, orderCompleted, orderRejected, bill | ⬜ | After 12.3 |
| 12.5 | Migrate: forgotPassword, welcome, accountDeletion | ⬜ | After 12.4 |
| 12.6 | Add retry logic (3 attempts, exponential backoff) + dead-letter logging | ⬜ | After 12.5 |
| 12.7 | Docker-compose wires main app + email worker + (optional) Redis | ⬜ | Ties into 9.18 Dockerize |

---

## Ideas — Not Prioritised ❄

Good ideas, not on the roadmap yet. Revisit when MVP is stable.

### Daily Workflow
- **Item availability toggle** — mark items "out of stock today" without deleting them
- **Pending payments view** — filter all orders where `amount.balance > 0` at a glance
- **Internal order notes** — private caterer-only notes on an order (not on the bill)
- **Duplicate order** — copy existing order as draft (`setEditingOrder` pattern already 80% there)
- **Sequential invoice numbers** — `AAW-2026-001` format generated on order creation

### Customer Relationship
- **Lifetime value on customer page** — total spent, order count, last order date (data already exists)
- **Customer tags/labels** — "VIP", "Corporate", "Regular" for filtering
- **Birthday reminders** — `birthday` field exists; surface upcoming birthdays (7-day window) on dashboard
- **Lapsed customer alert** — "hasn't ordered in X days" retention nudge

### Operations
- **Calendar view for orders** — visual overview of which days have events/deliveries
- **Delivery challan print** — printable driver sheet: name, address, items, qty (separate from bill)
- **Order templates** — save common order configs for repeat corporate clients
- **Global search** — one bar searching orders + customers + items simultaneously

### Analytics
- **Item popularity** — which dishes are ordered most; informs menu decisions
- **Peak days/seasons heatmap** — busiest months/days for staffing and prep
- **Real expense tracking** — ingredient costs vs order revenue for actual P&L

---

## Advanced / Future ❄

Not now. Listed so they're tracked.

- WhatsApp integration (updates microservice + AI bot)
- SMS integration (updates microservice)
- Payment gateway — request money via WhatsApp with bill integration
- AI recommendation system
- AI RAG for order search
- Voice agent (Marathi + English)
- Live map tracking for delivery
- Offline data sync (keep data, sync when internet back)
- Ingredients calculator (number of people → ingredient quantities)
- Seasonal deals (modak etc.) with status like WhatsApp
- Order cancellation flow (with admin notification + time-window restriction)
- Customer feedback shown on `/orders/:id`
- Menu card PDF generator (download + DB store)
- Menu card "awesome catering" animations
- Tooltips — "How it works" (final polish step)
- Image migration — move `/src/images` → `/public/images` (reminder only)
- AI customer targeting by sales
- Raw material usage metrics

---

## Working Notes

- Sessions should be scoped to one group at a time (or a coherent slice) to keep PRs reviewable.
- Every feature touch should leave the file in better shape — convert `.js` → `.tsx` opportunistically.
- Never let a bug fix become a refactor unless explicitly scoped.
- Update this file when starting a feature (⬜ → 🟡) and when shipping (🟡 → ✅).
