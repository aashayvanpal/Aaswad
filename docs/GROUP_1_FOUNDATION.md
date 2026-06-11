# Group 1 — Foundation: notes

Plain-English explanation of everything we built so future-you (or anyone else) can understand what's going on without reading every file. Refer back here when something auth- or tenant-scoping-related breaks.

---

## The big idea

The app is now a **multi-tenant SaaS**. There can be many caterers, each one only sees their own orders / items / customers / etc. A future "admin" tier (you, the platform owner) can see across all caterers. Customers belong to a specific caterer.

Three roles:

- **admin** — platform owner. Cross-tenant visibility (bypasses tenant scoping). No UI yet.
- **caterer** — a catering business. Sees only their own data.
- **customer** — a customer of one specific caterer.

---

## What got built (and where)

### 1. User has a `role` and a `catererId`

`models/User.js`

- `role`: `'admin' | 'caterer' | 'customer'`, default `'caterer'`, indexed.
- `catererId`: the caterer this user belongs to. Caterers point to themselves (auto-set by a pre-save hook). Customers point to their caterer. Admin can be unset.

### 2. Every tenant-owned record has a `catererId`

Files: `models/order.js`, `models/item.js`, `models/customer.js`, `models/multiOrder.js`, `models/eventOrders.js`, `models/ingredient.js`, `models/query.js`.

This is the "which caterer owns this record" stamp.

### 3. JWT payload was upgraded

`models/User.js` → `generateToken()`

Old: `{ _id, username, createdAt }`, signed with hardcoded string `'jwt@123'`.
New: `{ userId, role, catererId, createdAt }`, signed with `process.env.JWT_SECRET`.

Two consequences:

- All previously-issued tokens are invalid (different secret). Everyone has to sign in again.
- The token now carries enough info to identify the tenant, which is what enables tenant scoping below.

### 4. Hardcoded secret → `.env`

`models/User.js`, `.env`, `.env.example`, `server.js`.

`JWT_SECRET` is now in `.env`. `server.js` fails fast at startup if `JWT_SECRET` or `MONGODB_URL` is missing. CLAUDE.md now documents: any future hardcoded secret must be flagged immediately.

### 5. Backfill migration

`scripts/backfillCatererId.js`

One-shot script that:

- Marked Aashay Vanpal (`5f5dec1c…`) and `caterer1` as `role=caterer`, `catererId=self`.
- Marked all 13 other users as `role=customer`, `catererId=Aashay`.
- Stamped `catererId=Aashay` on all 459 orders / 247 items / 338 customers / 11 multi-orders / 8 event orders / 33 ingredients / 4 queries.

Idempotent (safe to re-run). Will refuse to run if it sees an unfamiliar state.

### 6. Tenant-scoping middleware

This is the safety net that prevents one caterer from seeing another caterer's data, **automatically**, without controllers having to remember.

#### How it works (the chain)

```
1. Request comes in with x-auth header
       │
       ▼
2. authenticateUser middleware verifies JWT → sets req.user
       │
       ▼
3. tenantContext middleware reads req.user → stores
   { userId, role, catererId } in AsyncLocalStorage (ALS) for THIS request
       │
       ▼
4. Controller does Order.find({ status: 'pending' })
       │
       ▼
5. Mongoose pre('find') hook (from tenantScope plugin) fires:
       reads catererId from ALS → rewrites query to
       { status: 'pending', catererId: '5f5dec1c…' }
       │
       ▼
6. MongoDB returns only this caterer's matching orders.
```

If you log in as Caterer A and ask for orders, you only see Caterer A's orders. If Caterer B logs in, they only see B's. Neither controller had to add a filter — the plugin did it.

#### Files

| File | What it does |
|---|---|
| `client/src/middlewares/tenantContext.js` | Sets up the ALS store; provides Express middleware `tenantContext` |
| `models/plugins/tenantScope.js` | The Mongoose plugin that hooks into queries and saves |
| `models/<each tenant model>.js` | Calls `schema.plugin(tenantScopePlugin)` to opt in |
| `client/src/config/routes.js` | Restructured: PUBLIC routes / GATE / PROTECTED routes |

#### Caveats

- **Aggregation pipelines bypass the plugin.** `Model.aggregate([...])` doesn't fire `pre('find')`. If you ever use aggregations, add a `$match: { catererId }` stage explicitly. (Zero aggregations in the codebase today.)
- **Public routes (no auth)** have empty ALS, so the plugin does nothing. Public routes must not query tenant data.
- **Admins bypass scoping** (the plugin checks `role === 'admin'`).
- **New schemas** must opt in by calling `schema.plugin(require('./plugins/tenantScope.js'))`. Forgetting to do this on a new tenant model = leak waiting to happen.
- **Mongoose 9 quirk:** all middleware must be `async function () { ... }`, NOT `function (next) { ... next() }`. The old callback style silently breaks (hanging requests). We hit this and fixed it.

### 7. Auth wiring on routes

Until now, almost **none of the routes were authenticated** — anyone with a URL could GET/POST/PUT/DELETE without a token. Fixed in `client/src/config/routes.js`:

```
PUBLIC (no auth):
  /register, /login                     ← can't auth before logging in
  /account, /logout                     ← auth themselves inside UsersController
  /contactus                            ← public contact form
  /sendEmail/forgotPassword             ← can't auth, that's the whole point

GATE:  router.use(authenticateUser, tenantContext)

PROTECTED (auth + tenant context):
  /customers/*, /items/*, /api/items, /api/menu,
  /api/orders, /orders/*, /myOrders/*,
  /multiOrders/*, /eventOrders/*, /ingredients/*,
  /sendEmail/* (except forgotPassword)
```

### 8. `BASE_URL` + axios instance

| File | Change |
|---|---|
| `client/src/config/main.client.js` | exports `BASE_URL` (reads `VITE_API_BASE_URL` env, empty in dev) |
| `client/src/config/axios.js` | uses BASE_URL, **auto-attaches `x-auth` from localStorage** on every request, **redirects to /Signin on 401** |
| `client/src/store/services/ordersApi.js` | uses BASE_URL for RTK Query |

So now any component can do `axios.get('/api/orders')` — the interceptor attaches the token, the redirect handles expiry. Old code that passes `x-auth` manually still works.

### 9. `getUserDetails` util

`client/src/assets/user-functions.js` — cleaned up (no more `new Promise` wrapper, no manual header).

`/account` endpoint now returns `role` and `catererId` along with the rest, so frontend can drive route guards.

### 10. Route guards

`client/src/auth/`

| File | Purpose |
|---|---|
| `useAuth.js` | Hook that decodes the JWT from localStorage and returns `{ token, userId, role, catererId, isAuthenticated, isExpired }` |
| `RequireAuth.jsx` | Route guard component. Wrap a route element to gate access. |

Usage:

```jsx
import { CatererRoute, AdminRoute, CustomerRoute } from './auth/RequireAuth.jsx'

<Route element={<CatererRoute><MainLayout /></CatererRoute>}>
   ...all admin pages...
</Route>
```

Currently the `MainLayout` group (all `/dashboard`, `/orders`, `/items`, `/customers`, etc.) is wrapped in `CatererRoute`. Not logged in → bounce to `/Signin`. Wrong role → bounce to `/dashboard` (will need a better landing when admin/customer pages exist).

Two layers of protection:

1. **Client-side guard** (this) — UX: don't render the admin sidebar if you're not a caterer.
2. **Backend auth** (already in place) — security: server rejects the request anyway. Client guard is not what keeps data safe.

---

## Quick reference: how to tell what's protecting what

| Question | Answer |
|---|---|
| "Why isn't my order showing up after I switch caterers?" | tenantScope plugin filtering by catererId — working as intended. |
| "Why am I getting bounced to /Signin?" | Token missing, expired, or signature invalid. Sign in again. |
| "Why am I getting 401 on every request?" | `x-auth` not being sent. Check `localStorage.getItem('token')`. Interceptor handles it if you use the shared `axios` instance. |
| "How do I let public visitors hit a new endpoint?" | Add the route ABOVE the `router.use(authenticateUser, tenantContext)` line in `routes.js`. |
| "I added a new tenant-owned schema. What do I do?" | Add `catererId` field, then `schema.plugin(require('./plugins/tenantScope.js'))` before `mongoose.model(...)`. |
| "I want admin to see across all caterers." | Just set `role='admin'` on their User doc. The plugin will skip scoping. |

---

### 11. Mobile number validation util

`client/src/utils/validation.js` exports `validateMobile(raw)` returning `{ ok, value, error }`. Accepts 10-digit Indian numbers with or without `+91`, spaces, dashes. Use anywhere you take a phone number.

### 12. AsyncBoundary

`client/src/components/AsyncBoundary.jsx` — wrap any API-driven view to get a centered spinner while loading, an MUI `<Alert>` on error (with optional Retry button), and a fade-in on success. Pass RTK Query's `isLoading`/`isError`/`error` straight in, or use the same flags for axios calls.

### 13. TypeScript setup

Already configured: `client/tsconfig.json` has `allowJs: true` and `jsx: react-jsx`; Vite handles `.ts`/`.tsx` natively. Existing `.tsx` files: `HomePage.tsx`, `Footer.tsx`, `contact/Contact.tsx`, `contacts/index.tsx`. Convention: new files in `.tsx`, convert existing JS files opportunistically as they're touched.

### 14. Sign-in snackbar

When `RequireAuth` bounces a user, it passes a reason in route state (`'auth'` or `'role'`). `SignInForm` reads it and shows an MUI Snackbar at the top so users know *why* they landed on the sign-in page.

---

## Glossary

- **ALS (AsyncLocalStorage)** — Node.js feature for per-request storage. Acts like a global variable but each request sees its own value, even when many requests run concurrently.
- **JWT (JSON Web Token)** — signed token the server gives the client on login. Client sends it back on every request. Server verifies the signature to prove the token wasn't tampered with.
- **Mongoose middleware / plugin** — code that runs around database operations. We use it to inject `catererId` automatically.
- **Tenant scoping** — multi-tenant SaaS pattern: every database query is automatically filtered to "your" data only, so users in different tenants never see each other.
