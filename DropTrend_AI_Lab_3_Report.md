# DropTrend AI — Lab 3 Report: Core Business Logic & Profitability Calculator API

**Project:** DropTrend AI — Real Time E-Commerce Winning Product and Supplier Finder  
**Phase:** Lab 3 (Vertical Slice: Core Business Logic & Profitability Calculator API)  
**Role:** Senior Backend Developer  
**Status:** **PASS** (100% Implemented, Automated & Verified)  
**Date:** November 7, 2026  

---

## 1. Implementation Summary

Lab 3 successfully delivers the first complete business logic vertical slice of DropTrend AI, implementing the **Product Profitability Calculator API** on top of the established Express backend and XAMPP MariaDB `droptrend_ai` relational database.

### Key Milestones Achieved:
1. **Decimal-Safe Business Logic:** Created a dedicated domain service (`profitCalculator.service.js`) implementing IEEE 754 floating-point safe arithmetic (integer cents conversion and 2-decimal scale rounding).
2. **RESTful API Endpoints:** Developed and mounted full CRUD operations under `/api/v1/profit-estimates` (`POST`, `GET`, `GET /:id`, `DELETE /:id`).
3. **Database Integration:** Integrated directly with the verified `droptrend_ai.profit_estimates` table using `mysql2/promise` with ACID database transactions, relational integrity joins, and foreign key safety.
4. **Comprehensive Validation & Error Handling:** Implemented strict input validation rejecting zero/negative selling prices, negative costs, invalid currencies, and malformed inputs with descriptive HTTP 422/400 responses.
5. **Automated Testing Suite:** Implemented and executed an automated 10-point test suite covering domain logic, persistence, edge-case rejection, and error responses with 100% pass rate.

---

## 2. Files Created and Modified

```
Open Trend Ai product finder/
├── DropTrend_AI_Lab_3_Report.md                      # [Created] Official Lab 3 Report
└── server/
    ├── package.json                                  # [Modified] Added "test" script
    ├── src/
    │   ├── services/
    │   │   └── profitCalculator.service.js           # [Created] Core domain math engine (decimal-safe)
    │   ├── validators/
    │   │   └── profitEstimate.validator.js           # [Created] Input validator & business rule enforcer
    │   ├── controllers/
    │   │   └── profitEstimate.controller.js          # [Created] REST controller with DB transactions
    │   ├── routes/
    │   │   ├── profitEstimate.routes.js              # [Created] Profit estimates router definitions
    │   │   └── index.js                              # [Modified] Mounted /profit-estimates on /api/v1
    │   └── index.js                                  # [Maintained] Express app & server instance export
    └── tests/
        └── profitCalculator.test.js                  # [Created] 10-point automated test suite
```

---

## 3. Profit Calculation Formulas & Decimal Safety

### Mathematical Formulas:
* $$\text{Total Cost} = \text{Product Cost} + \text{Shipping Cost} + \text{Platform Fees} + \text{Advertising Cost} + \text{Other Expenses}$$
* $$\text{Estimated Profit} = \text{Selling Price} - \text{Total Cost}$$
* $$\text{Profit Margin (\%)} = \left(\frac{\text{Estimated Profit}}{\text{Selling Price}}\right) \times 100$$

### Business Rules & Constraints:
1. **Selling Price ($SP$):** Must be strictly greater than zero ($SP > 0$). Zero or negative values are rejected with HTTP 422 to prevent division by zero in the margin formula.
2. **Cost Parameters:** `product_cost`, `shipping_cost`, `platform_fees`, `advertising_cost`, and `other_costs` (or `other_expenses`) must be non-negative ($\ge 0$).
3. **Loss Scenario Handling:** If $\text{Total Cost} > \text{Selling Price}$, the system accurately calculates and returns negative profit and negative margin percentage (e.g., selling \$50, costs \$65 yields Profit -\$15.00, Margin -30.00%).
4. **Decimal Arithmetic Protection:** JavaScript's native binary floating-point representation (`0.1 + 0.2 = 0.30000000000000004`) is bypassed by converting all monetary inputs to integer cents (`Math.round(val * 100)`), conducting exact integer arithmetic, and converting back via fixed 2-decimal scaling.

---

## 4. API Endpoint Documentation

Base URL: `http://localhost:5000/api/v1`

### 1. `POST /api/v1/profit-estimates`
Creates, computes, and persists a new profitability calculation.

* **Request Headers:** `Content-Type: application/json`
* **Request Body:**
  ```json
  {
    "selling_price": 49.99,
    "product_cost": 9.20,
    "shipping_cost": 2.80,
    "platform_fees": 3.50,
    "advertising_cost": 7.00,
    "other_costs": 1.00,
    "currency": "USD",
    "product_id": 1,
    "user_id": 2
  }
  ```
* **Success Response (`HTTP 201 Created`):**
  ```json
  {
    "status": "success",
    "message": "Profit estimate calculated and persisted successfully",
    "data": {
      "id": 6,
      "user_id": 2,
      "product_id": 1,
      "selling_price": "49.99",
      "product_cost": "9.20",
      "shipping_cost": "2.80",
      "platform_fees": "3.50",
      "advertising_cost": "7.00",
      "other_costs": "1.00",
      "total_cost": "23.50",
      "estimated_profit": "26.49",
      "profit_margin": "52.99",
      "currency": "USD",
      "created_at": "2026-11-07T10:18:46.000Z",
      "updated_at": "2026-11-07T10:18:46.000Z",
      "product_title": "Ultra-Slim Magnetic Wireless Power Bank 10000mAh",
      "user_name": "Ahmad Seller"
    }
  }
  ```
* **Validation Error Response (`HTTP 422 Unprocessable Entity`):**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Input validation failed. Please check the supplied fields.",
      "details": {
        "selling_price": "Selling price must be greater than zero.",
        "product_cost": "Product cost cannot be negative."
      }
    }
  }
  ```

---

### 2. `GET /api/v1/profit-estimates`
Retrieves a paginated list of saved profit estimates with product and user titles.

* **Query Parameters:**
  * `page` (integer, default: 1)
  * `limit` (integer, default: 20, max: 100)
  * `product_id` (optional filter)
  * `user_id` (optional filter)
* **Success Response (`HTTP 200 OK`):**
  ```json
  {
    "status": "success",
    "data": [
      {
        "id": 6,
        "user_id": 2,
        "user_name": "Ahmad Seller",
        "product_id": 1,
        "product_title": "Ultra-Slim Magnetic Wireless Power Bank 10000mAh",
        "selling_price": "49.99",
        "product_cost": "9.20",
        "shipping_cost": "2.80",
        "platform_fees": "3.50",
        "advertising_cost": "7.00",
        "other_costs": "1.00",
        "total_cost": "23.50",
        "estimated_profit": "26.49",
        "profit_margin": "52.99",
        "currency": "USD",
        "created_at": "2026-11-07T10:18:46.000Z",
        "updated_at": "2026-11-07T10:18:46.000Z"
      }
    ],
    "pagination": {
      "total": 4,
      "page": 1,
      "limit": 20,
      "totalPages": 1
    }
  }
  ```

---

### 3. `GET /api/v1/profit-estimates/:id`
Retrieves a single profit estimate by ID.

* **Success Response (`HTTP 200 OK`):** Returns the estimate object with joined details.
* **Not Found Response (`HTTP 404 Not Found`):**
  ```json
  {
    "error": {
      "code": "NOT_FOUND",
      "message": "Profit estimate with ID 999999 was not found."
    }
  }
  ```

---

### 4. `DELETE /api/v1/profit-estimates/:id`
Deletes a profit estimate by ID.

* **Success Response (`HTTP 200 OK`):**
  ```json
  {
    "status": "success",
    "message": "Profit estimate with ID 6 deleted successfully.",
    "data": {
      "id": 6
    }
  }
  ```
* **Not Found Response (`HTTP 404 Not Found`):** Returned if the record does not exist.

---

## 5. Database Integration Details

* **Database Engine:** XAMPP MariaDB `10.4.32` (`InnoDB`, `utf8mb4_unicode_ci`)
* **Target Table:** `profit_estimates`
* **Column Mapping:**
  * `id`: `INT UNSIGNED AUTO_INCREMENT PRIMARY KEY`
  * `user_id`: `INT UNSIGNED NOT NULL` (Foreign Key to `users.id`, `ON DELETE CASCADE`)
  * `product_id`: `INT UNSIGNED NULL` (Foreign Key to `products.id`, `ON DELETE SET NULL`)
  * `selling_price`, `product_cost`, `shipping_cost`, `platform_fees`, `advertising_cost`, `other_costs`, `total_cost`, `estimated_profit`: `DECIMAL(10,2)`
  * `profit_margin`: `DECIMAL(5,2)`
  * `currency`: `VARCHAR(3)` (ISO 4217, e.g. `'USD'`)
  * `created_at`, `updated_at`: `DATETIME`
* **Transaction Safety:** Writes use explicit `connection.beginTransaction()`, `connection.commit()`, and `connection.rollback()` blocks to ensure ACID guarantees.

---

## 6. Automated Testing Results

The automated test runner (`server/tests/profitCalculator.test.js`) executed all 10 required test cases:

| # | Test Scenario | Expected Outcome | Actual Result | Status |
|---|---|---|---|:---:|
| 1 | Successful profit calculation | Total Cost \$75.00, Profit \$25.00, Margin 25.00% | Total Cost \$75.00, Profit \$25.00, Margin 25.00% | **PASS** |
| 2 | Successful loss calculation | Selling \$50, Cost \$65 $\rightarrow$ Loss -\$15.00, Margin -30.00% | Loss -\$15.00, Margin -30.00% | **PASS** |
| 3 | Zero selling price rejection | HTTP 422 with validation error | HTTP 422 returned with `"Selling price must be greater than zero."` | **PASS** |
| 4 | Negative cost rejection | HTTP 422 with field-level rejection | HTTP 422 returned with negative cost error | **PASS** |
| 5 | Missing required fields | HTTP 422 identifying missing price & cost | HTTP 422 returned with required field errors | **PASS** |
| 6 | Saving estimate to MariaDB | HTTP 201 Created, insertId generated, record persisted | HTTP 201 Created, persisted with ID #5 | **PASS** |
| 7 | Retrieving saved estimates | HTTP 200 OK with array and pagination metadata | HTTP 200 OK, retrieved records with pagination | **PASS** |
| 8 | Retrieving nonexistent estimate | HTTP 404 with error code `'NOT_FOUND'` | HTTP 404 returned for ID #999999 | **PASS** |
| 9 | Deleting an estimate | HTTP 200 OK followed by 404 on re-fetch | HTTP 200 OK on deletion; re-fetch confirmed 404 | **PASS** |
| 10 | Invalid request handling | HTTP 400 for bad ID, 422 for invalid currency & strings | HTTP 400 for non-numeric ID; 422 for bad currency & strings | **PASS** |

---

## 7. Actual Test Output (Verbatim)

```
====================================================
DropTrend AI — Lab 3 Automated Test Suite
====================================================

[DropTrend AI] Server listening on port 5000
[DropTrend AI] Health check available at http://localhost:5000/api/v1/health
[Test Suite] Ephemeral test server active on http://127.0.0.1:63467/api/v1
✓ Test 1: Successful profit calculation (Profit: $25.00, Margin: 25.00%)
✓ Test 2: Successful loss calculation (Loss: -$15.00, Margin: -30.00%)
✓ Test 3: Zero selling price rejection (HTTP 422 returned correctly)
✓ Test 4: Negative cost rejection (HTTP 422 with field-level rejection)
✓ Test 5: Missing required fields (Rejected missing price & cost)
✓ Test 6: Saving an estimate to MariaDB (Persisted with ID #5)
✓ Test 7: Retrieving saved estimates (Retrieved 4 records, total: 4)
✓ Test 8: Retrieving a nonexistent estimate (HTTP 404 returned correctly)
✓ Test 9: Deleting an estimate (Deleted ID #5 and confirmed 404)
✓ Test 10: Invalid request handling (Handled non-numeric IDs, invalid currency, and non-numeric inputs)

====================================================
Total Tests: 10 | Passed: 10 | Failed: 0
Suite Status: ALL TESTS PASSED (PASS)
====================================================
```

---

## 8. Known Limitations and Remaining Work

1. **Authentication Token Integration (Phase 4):** Currently, `user_id` defaults to active seller `2` if omitted in the payload. In Phase 4, the endpoint will extract authenticated `user_id` directly from verified JWT bearer tokens.
2. **Frontend UI Wiring (Phase 5):** The React frontend currently displays system health checks. In Phase 5, the Profit Calculator UI wireframe will be connected directly to these endpoints with live interactive sliders.
3. **Multi-Currency Conversion:** Multi-currency calculations currently store the target ISO code. Exchange rate conversion between supplier currencies will be integrated when external data providers are connected.

---

## 9. Instructions to Run and Test the API

### 1. Prerequisites:
* Ensure XAMPP MariaDB is running on `127.0.0.1:3306`.
* Run the database schema/seed scripts if not already initialized:
  ```bash
  cd server
  node src/database/setup.js
  ```

### 2. Run the Automated Test Suite:
```bash
cd server
npm test
# Or: node tests/profitCalculator.test.js
```

### 3. Start the Backend Development Server:
```bash
cd server
npm run dev
# Server running at http://localhost:5000
```

### 4. Test via cURL or Postman:
```bash
# Calculate and save estimate:
curl -X POST http://localhost:5000/api/v1/profit-estimates \
  -H "Content-Type: application/json" \
  -d '{
    "selling_price": 49.99,
    "product_cost": 12.00,
    "shipping_cost": 3.00,
    "platform_fees": 3.50,
    "advertising_cost": 8.00,
    "other_costs": 1.00,
    "currency": "USD"
  }'

# List saved estimates:
curl -X GET http://localhost:5000/api/v1/profit-estimates
```

---

## Final Status

**STATUS: PASS**  
*All 10 required test criteria and 4 REST endpoints have been successfully implemented, integrated with MariaDB `droptrend_ai`, and verified with zero errors.*

