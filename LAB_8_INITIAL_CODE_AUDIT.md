# DropTrend AI — Lab 8 Initial Code Audit & Architectural Plan

**Project:** DropTrend AI: Real Time E-Commerce Winning Product and Supplier Finder  
**Phase:** Lab 8 — Secondary Modules & Third-Party API Integrations  
**Date:** November 7, 2026  
**Auditor:** Senior Full Stack Architect & Integration Engineer  
**Audit Status:** **COMPLETED** (Baseline Verified: 52/52 Tests Passing, Database Connected, Production Build Stable)

---

## 1. Executive Context & Baseline Inspection

DropTrend AI is an e-commerce intelligence vertical slice designed to discover trending e-commerce products, evaluate opportunity viability using a 4-factor scoring engine, compare wholesale suppliers, simulate unit economics in a decimal-safe profit calculator, and provide sellers with an isolated research command center.

Prior to modifying any files for Lab 8, a complete read-only audit of the existing codebase, packages, schema, routes, controllers, middleware, and tests was conducted.

### Current Health Baseline:
- **Backend Service:** Express running on port 5000 (`/api/v1/health` $\to$ HTTP 200).
- **Database Service:** MariaDB 10.4.32 on port 3306 (`droptrend_ai` $\to$ HTTP 200).
- **Frontend Application:** React 19 + Vite 6.4.5 + Tailwind CSS v4 (`npm run build` compiles in 1.60s without errors).
- **Automated Test Harness:** 52 out of 52 tests passing across Lab 3, Lab 4, Lab 5, and Lab 6.

---

## 2. Granular Codebase Audit

### 2.1 Already Implemented Features
1. **User Authentication & Authorization:**
   - Registration with password confirmation, email uniqueness check, and bcrypt (10 rounds).
   - Login issuing signed JWT access tokens (`HS256`, 24h expiration), supporting both HttpOnly cookies and `Authorization: Bearer <token>` headers.
   - Logout with persistent token signature invalidation via MariaDB table `revoked_tokens`.
   - Default `seller` role assigned; `admin` role protection enforced via `requireRole('admin')`.
2. **Multi-Tenant Seller Data Isolation:**
   - Saved bookmarks (`saved_products`) and profit estimates (`profit_estimates`) enforce strict scoping to `req.user.id`.
   - Verified that Seller B (`demo.merchant@droptrend.ai`) is rejected with HTTP `403 Forbidden` if attempting to view or delete Seller A's (`seller@droptrend.ai`) records.
3. **Product Discovery & Sourcing:**
   - `GET /api/v1/products`: Text search against `title` and `description`, category filtering, price range bounds (`min_price`, `max_price`), sorting (`price_asc`, `price_desc`, `score_desc`, `title_asc`, `newest`), and SQL pagination.
   - `GET /api/v1/products/:id`: Deep-dive telemetry with opportunity score, external sourcing channels (TikTok Shop, AliExpress, Amazon), and supplier economics summary.
   - `GET /api/v1/products/:id/trends`: Historical metric snapshots (search volume, growth rate, customer sentiment).
4. **Opportunity Scoring Engine:**
   - Algorithmic evaluation normalizing cross-market metrics to a $0 - 100$ scale with letter grades ($A+, A, B, C, D$).
   - Weighted composition: Search Demand ($30\%$), Trend Growth ($30\%$), Customer Sentiment ($20\%$), and Fulfillment Speed ($20\%$).
   - Includes mandatory disclaimer clarifying synthetic/historical baseline telemetry vs. live market guarantees.
5. **Supplier Comparison Matrix:**
   - `GET /api/v1/products/:id/supplier-comparison`: Computes $\text{Total Acquisition Cost} = \text{Unit Price} + \text{Shipping Cost}$.
   - Telemetry highlights for Best Price Offer, Fastest Shipping Offer, and Highest Rated Supplier.
   - Sorting by total acquisition cost, shipping duration, rating, and MOQ.
6. **Profitability Calculator:**
   - Decimal-safe arithmetic: $\text{Total Cost} = \text{Product} + \text{Shipping} + \text{Platform} + \text{Ad} + \text{Other Expenses}$.
   - Displays estimated profit, loss, and profit margin.
   - Multi-currency support (`USD`, `EUR`, `GBP`, `PKR`) with proper database persistence.
   - "Load into Editor" feature allowing sellers to reload historical estimates into the calculator for instant sensitivity testing.
7. **Seller Command Center (Dashboard):**
   - `GET /api/v1/dashboard/stats`: Aggregates real MariaDB records for catalog items, bookmarks, simulations, profitable/loss ratio, and chronological recent activity feed.

---

### 2.2 Partially Implemented Features
1. **Product Search & Filtering:**
   - Current implementation supports keyword, category, and price range filters.
   - *Missing:* Filtering by minimum opportunity score (e.g. `min_score >= 80` to show only Grade A+/A winning candidates) and sorting by trend growth rate (`growth_desc`).
2. **Supplier Profiles:**
   - Table `suppliers` currently stores `name`, `country`, `rating`, `contact_url`.
   - *Missing:* Geographic coordinates (`latitude`, `longitude`, `address`, `city`) required to render interactive supplier maps on OpenStreetMap/Leaflet.
3. **Saved Products Portfolio:**
   - Single-product bookmark and delete operations are fully implemented.
   - *Missing:* Batch save and batch delete operations for multi-product workflows.

---

### 2.3 Missing Features (Lab 8 Requirements)
1. **Google Gemini AI Integration (Task 3):**
   - No AI services, controllers, or routes currently exist.
   - Missing: Description generator, product research summarizer, pros & cons analyzer, product recommender, and natural language opportunity score explainer.
   - Missing: Fallback mechanisms, rate limiting, request timeout handling, and environment configuration for `GEMINI_API_KEY` and `GEMINI_MODEL`.
2. **Messaging & Notification Architecture (Task 4):**
   - No messaging adapter or user notification subsystem exists.
   - Missing: Extensible provider interface (`MessagingAdapter`), development fallback adapter, and notification storage.
3. **Maps Integration (Task 5):**
   - No mapping components, coordinate resolution, or OpenStreetMap integration exist.
   - Missing: Coordinate schema fields on suppliers and graceful UI fallback when coordinates are missing.
4. **Payment Architecture & Subscription Tiers (Task 6):**
   - No payment tables, checkout adapters, or webhook signature verification exist.
   - Missing: Subscription plan definitions, mock/sandbox payment transaction recorder, and webhook listeners.
5. **Database-Backed Background Task Processing (Task 7):**
   - No background job queue, task runners, or asynchronous job status endpoints exist.
   - Missing: `background_jobs` table, retry handling with exponential backoff, failure logging, and idempotency key duplicate prevention.
6. **Batch Product Operations (Task 8):**
   - Missing: Endpoints for batch saving (`POST /saved-products/batch`) and batch removal (`POST /saved-products/batch-delete`).
   - Missing: UI multi-select checkboxes and batch action bar.

---

### 2.4 Potential Security Issues & Architectural Safeguards
1. **Gemini API Key Protection:**
   - *Issue:* Leaking the Google Gemini API key to client bundles or exposing it in client-side requests.
   - *Safeguard:* The key must be kept exclusively in server-side `.env`, loaded via `process.env.GEMINI_API_KEY`, and accessed only through protected backend endpoints.
2. **Denial of Service on AI Endpoints:**
   - *Issue:* Expensive LLM calls can be spammed by automated scripts, exhausting API quotas.
   - *Safeguard:* Protect `/api/v1/ai/*` routes with `authenticateToken` and apply dedicated `express-rate-limit` rate limiters (e.g. 15 requests per minute per IP/user).
3. **Multi-Tenant Leakage in Batch Operations:**
   - *Issue:* In a batch delete request (`IDs: [1, 2, 5]`), if ID 5 belongs to another seller, an un-scoped query could delete another seller's bookmark.
   - *Safeguard:* Enforce `WHERE user_id = ? AND id IN (?)` on all batch deletions, ensuring sellers can only modify their own bookmarks.
4. **Payment Security & Webhook Tampering:**
   - *Issue:* Forging payment webhook calls to grant unauthorized premium subscriptions.
   - *Safeguard:* Verify webhook signatures using HMAC SHA-256 with a dedicated webhook signing secret (`PAYMENT_WEBHOOK_SECRET`). Never store raw credit card numbers or CVVs.
5. **Background Task Tenant Boundary:**
   - *Issue:* A background job processing asynchronous research on behalf of Seller A could inadvertently read or write to Seller B's records.
   - *Safeguard:* Every queued job in `background_jobs` will record `user_id`. When executing, the worker will scope database queries to that specific user ID.

---

### 2.5 Files That Need Modification

| File Path | Component | Planned Modification |
| :--- | :--- | :--- |
| `server/.env.example` | Backend Config | Add placeholder variables for `GEMINI_API_KEY`, `GEMINI_MODEL`, `MESSAGING_PROVIDER`, `PAYMENT_PROVIDER`, `MAP_PROVIDER`. |
| `server/src/database/schema.sql` | Database Schema | Add tables `background_jobs`, `subscription_plans`, `subscriptions`, `payment_transactions`, `notifications`. Add `latitude`, `longitude`, `address`, `city` to `suppliers`. |
| `server/src/database/seeds.sql` | Database Seeds | Add sample coordinates for existing suppliers, subscription plan tiers, and sample notifications. |
| `server/src/routes/index.js` | API Router | Mount new routers: `/ai`, `/jobs`, `/payments`, `/notifications`. |
| `server/src/controllers/product.controller.js` | Product Discovery | Add `min_score` filtering and `growth_desc` sorting. |
| `server/src/controllers/savedProduct.controller.js` | Bookmarks | Add `batchSave` and `batchDelete` methods. |
| `server/src/routes/savedProduct.routes.js` | Bookmark Routes | Register `POST /batch` and `POST /batch-delete`. |
| `server/package.json` | Server Scripts | Add Lab 8 test suite to `npm test` script. |
| `client/src/services/api.js` | Frontend API Client | Add functions for AI generation, job status polling, batch saving, payments, and notifications. |
| `client/src/App.jsx` | App Container | Integrate AI insights modal, batch toolbar, supplier map, and notifications drawer. |
| `client/src/components/discovery/ProductDiscoveryView.jsx` | Discovery UI | Add multi-select checkboxes, "Select All", and batch save action bar. |
| `client/src/components/discovery/ProductDetailsModal.jsx` | Details UI | Add AI Analysis tab with prompt buttons (Explain Score, Pros/Cons, Research Summary). |
| `client/src/components/discovery/SupplierComparisonModal.jsx` | Supplier UI | Add "View Supplier Map" action for suppliers with geographic data. |
| `client/src/components/discovery/SavedProductsView.jsx` | Portfolio UI | Add multi-select checkboxes and batch remove action bar. |

---

### 2.6 New Files That Need Creation

#### Backend (`server/`)
1. `server/src/services/gemini.service.js` — Google Gemini API client with graceful fallback, timeout abort controllers, and schema validation.
2. `server/src/controllers/ai.controller.js` — Controller for `/api/v1/ai` endpoints.
3. `server/src/routes/ai.routes.js` — Router mounting protected AI operations.
4. `server/src/services/messaging.service.js` — Extensible provider adapter for notifications (console/email/WhatsApp).
5. `server/src/controllers/messaging.controller.js` — Controller for user notifications.
6. `server/src/routes/messaging.routes.js` — Router for notifications.
7. `server/src/services/payment.service.js` — Subscription plan catalog, simulated checkout sessions, and webhook signature verifier.
8. `server/src/controllers/payment.controller.js` — Controller for subscriptions and payments.
9. `server/src/routes/payment.routes.js` — Router for payment plans and webhooks.
10. `server/src/services/jobQueue.service.js` — Database-backed asynchronous job runner with retry logic and idempotency protection.
11. `server/src/controllers/job.controller.js` — Controller for queuing and inspecting background tasks.
12. `server/src/routes/job.routes.js` — Router for job management.
13. `server/tests/lab8_secondary_modules.test.js` — 16-point automated integration test suite for Lab 8.

#### Frontend (`client/`)
1. `client/src/components/ai/ProductAiAnalysisModal.jsx` — Interactive AI intelligence modal.
2. `client/src/components/maps/SupplierMapModal.jsx` — Supplier geographic location viewer using OpenStreetMap/Leaflet with fallback for missing data.
3. `client/src/components/payments/PricingPlansModal.jsx` — Subscription plans comparison and test checkout modal.
4. `client/src/components/jobs/JobStatusIndicator.jsx` — Asynchronous task status tracker with progress feedback.
5. `client/src/components/notifications/NotificationDrawer.jsx` — In-app notification bell and activity drawer.

---

## 3. Phased Implementation Roadmap

```mermaid
flowchart TD
    P1["Phase 1: Project Inspection & Audit (Done)"] --> P2["Phase 2: Database Schema & Seeds Migration"]
    P2 --> P3["Phase 3: Gemini AI Integration Service & Endpoints"]
    P3 --> P4["Phase 4: Messaging & Map Services"]
    P4 --> P5["Phase 5: Payment Architecture & Mock Adapter"]
    P5 --> P6["Phase 6: Database Job Queue & Asynchronous Worker"]
    P6 --> P7["Phase 7: Advanced Filtering & Batch Operations"]
    P7 --> P8["Phase 8: Frontend UI Components & State Integration"]
    P8 --> P9["Phase 9: Security & 16-Point Automated Testing"]
    P9 --> P10["Phase 10: Build Verification & Final Deliverables"]
```

---

## 4. Verification Checkpoints for Each Phase

1. **Phase 2:** Run `npm run db:verify` to confirm schema integrity before and after adding new tables.
2. **Phase 3:** Verify that AI endpoints work with both live credentials (if configured) and graceful fallback responses (if key is empty/invalid).
3. **Phase 4:** Verify that messaging logs to safe adapter and supplier map displays locations without errors for missing coordinates.
4. **Phase 5:** Verify that mock payment checkout records transactions in MariaDB and webhook verifies signatures.
5. **Phase 6:** Verify that background jobs transition `pending` $\to$ `processing` $\to$ `completed` and retry on simulated errors.
6. **Phase 7:** Verify that batch saving and batch deletion enforce `user_id` ownership across all items.
7. **Phase 8:** Verify that Vite production build (`npm run build`) compiles with 0 errors.
8. **Phase 9:** Run `npm test` to ensure all 16 new Lab 8 tests pass alongside all 52 existing regression tests (68 total tests).
9. **Phase 10:** Generate all 6 required documentation reports with evidence.

