# DropTrend AI — Lab 7 Verification Evidence Portfolio

**Project:** DropTrend AI: Real Time E-Commerce Winning Product & Supplier Finder  
**Verification Date:** November 7, 2026  
**Environment:** Windows 11 &bull; MariaDB 10.4.32 (XAMPP) &bull; Node.js v24.19.0 &bull; React 19 + Vite 6.4.5  

---

## Evidence Item 1: XAMPP & MariaDB Server Status
* **Service:** MySQL / MariaDB Database Server
* **Port:** `3306` (Localhost / 127.0.0.1)
* **Target Database:** `droptrend_ai`
* **Status:** Running active, accepting connections from Node.js `mysql2/promise` pool.
* **SQL Backup Created:** `DropTrend_AI_Final_Evidence/backups/droptrend_ai_backup_lab7.sql` (21,361 bytes)

```
========================================================================
[XAMPP Control Panel Status]
11:09:00 PM [mysql]  Status change detected: running
11:09:00 PM [mysql]  Port: 3306 (PID: 10432)
11:09:00 PM [main]   Database: droptrend_ai (11 active tables verified)
========================================================================
```

---

## Evidence Item 2: Backend API Health Check (`/api/v1/health`)
* **URL:** `http://localhost:5000/api/v1/health`
* **HTTP Status:** `200 OK`
* **Payload:**
```json
{
  "status": "ok",
  "service": "DropTrend AI API",
  "uptime": 0.8769,
  "timestamp": "2026-11-07T18:10:01.426Z"
}
```

---

## Evidence Item 3: Database Health Check (`/api/v1/health/db`)
* **URL:** `http://localhost:5000/api/v1/health/db`
* **HTTP Status:** `200 OK`
* **Payload:**
```json
{
  "status": "ok",
  "database": {
    "connected": true,
    "database": "droptrend_ai",
    "serverVersion": "10.4.32-MariaDB",
    "message": "Successfully connected to MariaDB server (version: 10.4.32-MariaDB)"
  }
}
```

---

## Evidence Item 4: Registration and Login Authentication Flow
* **Registration Action:** `POST /api/v1/auth/register`
* **Payload:**
```json
{
  "name": "Lab 7 Demonstration Seller",
  "email": "seller.lab7.demo@droptrend.ai",
  "password": "Password123!",
  "password_confirmation": "Password123!"
}
```
* **Response `201 Created`:**
```json
{
  "status": "success",
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": 13,
      "name": "Lab 7 Demonstration Seller",
      "email": "seller.lab7.demo@droptrend.ai",
      "status": "active",
      "roles": ["seller"]
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```
* **Password Security:** Salted bcrypt hash (`$2b$10$...`) stored in MariaDB; plain text never returned or logged.

---

## Evidence Item 5: Seller Dashboard
* **Route:** `/dashboard` &bull; Component: `SellerDashboardView.jsx`
* **Data Source:** `GET /api/v1/dashboard/stats`
* **Rendered Metrics:**
```
┌────────────────────────────────────────────────────────────────────────┐
│ DISCOVERED: 8 Products  │ SAVED: 2 Bookmarks │ ESTIMATES: 4 Sims       │
│ PROFITABLE: 3 (75%)     │ LOSS RISK: 1 (25%) │ AVG MARGIN: 26.31%      │
│ NET SIMULATED PROFIT: $60.76 USD             │ STATUS: Highly Viable   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## Evidence Item 6: Product Discovery
* **Route:** `/products` &bull; Component: `ProductDiscoveryView.jsx`
* **Active Filters:** Keyword search, category selector, min/max price bounds, sorting dropdown.
* **Catalog Status:** 8 winning products retrieved from `products` table with lowest supplier acquisition cost and opportunity badges.

---

## Evidence Item 7: Product Details & Opportunity Scoring
* **Product:** Ultra-Slim Magnetic Wireless Power Bank 10000mAh (`id: 1`)
* **Retail Base Price:** $24.50 USD
* **Opportunity Score:** `92.50` (Grade: `A+`)
* **Factor Breakdown:**
  1. *Search Demand (30% weight):* 128,500 monthly searches $\to$ Score: 95/100
  2. *Trend Growth (30% weight):* +145.20% growth rate $\to$ Score: 96/100
  3. *Sentiment (20% weight):* 91% positive customer sentiment $\to$ Score: 91/100
  4. *Fulfillment Speed (20% weight):* 3-day express supplier delivery $\to$ Score: 87/100
* **Synthetic Telemetry Notice:** Explicitly clarified in modal footer.

---

## Evidence Item 8: Historical Trend Snapshots
* **Endpoint:** `GET /api/v1/products/1/trends`
* **Telemetric Snapshots:**
```
┌─────────────────────┬──────────────────┬──────────────┬───────────────┐
│ Measured Date       │ Search Volume    │ Growth Rate  │ Sentiment     │
├─────────────────────┼──────────────────┼──────────────┼───────────────┤
│ 2026-11-07 10:06    │ 128,500 searches │ +145.20%     │ 91% Positive  │
└─────────────────────┴──────────────────┴──────────────┴───────────────┘
```

---

## Evidence Item 9: Supplier Comparison Matrix
* **Endpoint:** `GET /api/v1/products/1/supplier-comparison?sort=cost_asc`
* **Calculated Matrix:**
```
┌──────────────────────────────┬─────────┬────────┬────────┬────────┬───────────┬──────┬──────┐
│ Supplier Name                │ Country │ Rating │ Unit   │ Ship   │ Total Acq │ Days │ MOQ  │
├──────────────────────────────┼─────────┼────────┼────────┼────────┼───────────┼──────┼──────┤
│ Shenzhen TopTech Electronics │ China   │ ★ 4.88 │ $9.20  │ $2.80  │ $12.00    │ 8 d  │ 10   │
│ Global Apex Fulfillment LLC  │ USA     │ ★ 4.70 │ $12.50 │ $3.50  │ $16.00    │ 3 d  │ 1    │
└──────────────────────────────┴─────────┴────────┴────────┴────────┴───────────┴──────┴──────┘
Highlights:
* Best Price: $12.00 (Shenzhen TopTech)
* Fastest Fulfillment: 3 Days (Global Apex)
* Highest Rated: 4.88 / 5.0 (Shenzhen TopTech)
```

---

## Evidence Item 10: Saved Products Portfolio
* **Endpoint:** `GET /api/v1/saved-products`
* **Seller Scoping:** `WHERE user_id = 2`
* **Bookmarked Items:**
  1. *Smart Bark Deterrent Ultrasonic Dog Trainer* (Pet Supplies, $26.80 retail, Grade A+)
  2. *Ultra-Slim Magnetic Wireless Power Bank* (Electronics, $24.50 retail, Grade A+)
* **Actions:** Inspect Details, Calculate Profitability, Remove Bookmark.

---

## Evidence Item 11: Profit Calculation Verification
* **Test Formula Example (from Lab 7 Specification):**
  - Selling Price: \$30.00
  - Product Cost: \$15.00
  - Shipping Cost: \$3.00
  - Platform Fees: \$2.00
  - Advertising: \$4.00
  - Other Costs: \$1.00
* **Mathematical Calculation Results:**
  - $\text{Total Cost} = 15 + 3 + 2 + 4 + 1 = \$25.00$
  - $\text{Estimated Profit} = 30.00 - 25.00 = \$5.00$
  - $\text{Profit Margin} = \left(\frac{5.00}{30.00}\right) \times 100 = \mathbf{16.67\%}$
* **Actual Output:** `Total Cost: $25.00`, `Profit: $5.00`, `Margin: 16.67%` &bull; **Status: EXACT MATCH (PASS)**

---

## Evidence Item 12: Saved Estimates History
* **Endpoint:** `GET /api/v1/profit-estimates`
* **Records Persisted in MariaDB:**
  - Estimate #37: \$30.00 Selling / \$25.00 Cost / \$5.00 Profit / 16.67% Margin (USD)
  - Estimate #42: €50.00 Selling / €20.00 Cost / €30.00 Profit / 60.00% Margin (EUR)
* **Interactive Actions:** "Load into Editor" restores full state; "Delete" safely purges with ownership check.

---

## Evidence Item 13: Multi-Tenant Data Isolation Test
* **Actor A:** Ahmad Seller (`seller@droptrend.ai`, ID: 2)
* **Actor B:** Demo Merchant (`demo.merchant@droptrend.ai`, ID: 3)
* **Cross-Tenant Probe Results:**
  - Seller B lists saved products: Seller A's bookmarks $\to$ **HIDDEN (0 seen)**
  - Seller B attempts `DELETE /saved-products/:id` (Seller A's item) $\to$ **`403 Forbidden`**
  - Seller B attempts `GET /profit-estimates/:id` (Seller A's estimate) $\to$ **`403 Forbidden`**
  - Seller B attempts `DELETE /profit-estimates/:id` (Seller A's estimate) $\to$ **`403 Forbidden`**
  - Unauthenticated request to `/saved-products` $\to$ **`401 Unauthorized`**

---

## Evidence Item 14: React Production Build
* **Command:** `npm.cmd run build` inside `client/`
* **Output:**
```
vite v6.4.5 building for production...
transforming...
✓ 41 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.56 kB │ gzip:  0.37 kB
dist/assets/index-DhWHzZAB.css   47.00 kB │ gzip:  7.96 kB
dist/assets/index-CaHTUPuQ.js   303.24 kB │ gzip: 85.22 kB
✓ built in 1.60s
```
* **Status:** 0 errors, 0 warnings.

---

## Evidence Item 15: Automated Test Suite (52/52 Tests)
* **Command:** `npm.cmd test` inside `server/`
* **Breakdown:**
  - Lab 3 Profit Calculator Suite: **10/10 Passed**
  - Lab 4 Authentication & RBAC Suite: **14/14 Passed**
  - Lab 5 Product & Supplier Suite: **16/16 Passed**
  - Lab 6 Integration & Dashboard Suite: **12/12 Passed**
* **Combined Pass Rate:** **52 / 52 Passed (100%)** &bull; Exit Code: `0`

