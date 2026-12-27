# DropTrend AI
## Week 6 Lab Report: Core Business Logic & Vertical Slice

### 1. Lab Objective
Design the first complete business feature of DropTrend AI, connecting frontend UI, backend API, business rules, validation, error handling, and database storage.

**Status:** This is an implementation plan and lab report. It does not claim that code has already been implemented or tested.

### 2. Selected Feature
The selected vertical slice is the Product Profitability Calculator, already included in the MVP scope. The user enters selling price, product cost, shipping, platform fees, advertising cost, and other costs. The backend calculates total cost, estimated profit, and profit margin.

### 3. Business Logic
**Total Cost** = Product Cost + Shipping Cost + Platform Fees + Advertising Cost + Other Costs

**Estimated Profit** = Selling Price minus Total Cost

**Profit Margin** = (Estimated Profit / Selling Price) multiplied by 100

Selling price must be greater than zero to avoid division by zero.

| Input | Amount |
|---|---:|
| Selling price | Rs. 3,000 |
| Product cost | Rs. 1,500 |
| Shipping cost | Rs. 200 |
| Platform fees | Rs. 150 |
| Advertising cost | Rs. 100 |
| Other costs | Rs. 50 |
| Total cost | Rs. 2,000 |
| Estimated profit | Rs. 1,000 |
| Profit margin | 33.33% |

These are illustrative values, not live market data.

### 4. Core Domain Logic
Create a dedicated backend service or domain function such as `calculateProfitability(input)`. It should receive validated inputs, calculate total cost, profit, and margin, then return a structured result. Keep business rules out of the frontend. Keep database storage in a separate application or repository layer. Use decimal monetary values and store the currency code.

### 5. Server Side Validation
| Field | Rule |
|---|---|
| Selling price | Required, numeric, greater than zero |
| Product cost | Required, numeric, zero or greater |
| Shipping cost | Required, numeric, zero or greater |
| Platform fees | Required, numeric, zero or greater |
| Advertising cost | Required, numeric, zero or greater |
| Other costs | Required, numeric, zero or greater |
| Currency | Required, supported currency code |

Reject missing fields, invalid text, negative costs, excessively large values, and unsupported currencies. Frontend validation does not replace server validation.

### 6. Error Handling
| Situation | Expected response |
|---|---|
| Invalid input | HTTP 422 with field level errors |
| Unauthenticated user | HTTP 401 |
| Unauthorized record access | HTTP 403, or HTTP 404 where appropriate |
| Record not found | HTTP 404 |
| Unexpected server failure | HTTP 500 with a safe message and logged error reference |

Never expose passwords, stack traces, internal paths, or sensitive server details.

### 7. End to End Vertical Slice
1. User opens the Profit Calculator screen.
2. Frontend collects the input values.
3. Frontend sends a request to the backend API.
4. Backend authenticates the user and validates the request.
5. Business logic calculates total cost, profit, and margin.
6. Backend saves the estimate in the database.
7. API returns the saved result.
8. Frontend displays the result.

### 8. Suggested API Contract
**Endpoint:** `POST /api/v1/profit-estimates`

Request:
```json
{
  "selling_price": "3000.00",
  "product_cost": "1500.00",
  "shipping_cost": "200.00",
  "platform_fees": "150.00",
  "advertising_cost": "100.00",
  "other_costs": "50.00",
  "currency": "PKR"
}
```

Example response:
```json
{
  "data": {
    "id": 101,
    "currency": "PKR",
    "total_cost": "2000.00",
    "estimated_profit": "1000.00",
    "profit_margin": "33.33"
  }
}
```
This is a proposed contract. Adjust it to the final framework and API conventions.

### 9. Proposed Database Design
| Column | Purpose |
|---|---|
| id | Unique estimate identifier |
| user_id | Owner of estimate |
| tenant_id | Tenant or workspace owner, if multi tenancy is enabled |
| selling_price | Selling price |
| product_cost | Product purchase cost |
| shipping_cost | Shipping cost |
| platform_fees | Platform or payment fees |
| advertising_cost | Advertising cost |
| other_costs | Other costs |
| total_cost | Calculated total cost |
| estimated_profit | Calculated profit |
| profit_margin | Calculated margin |
| currency | Currency code |
| created_at, updated_at | Record timestamps |

Use decimal columns with agreed precision and scale. Calculate derived values on the server. Verify ownership and tenant membership on every read, update, or delete operation.

### 10. Testing Plan
| Test | Expected result |
|---|---|
| Valid example inputs | Profit Rs. 1,000 and margin 33.33% |
| Selling price is zero | Validation error |
| Negative product cost | Validation error |
| Missing shipping cost | Validation error |
| Product cost contains `abc` | Validation error |
| No valid login | HTTP 401 |
| Valid authenticated request | Estimate saved and returned |
| User A requests User B's estimate | Access denied or record hidden |
| Submit from frontend | Result appears from API response |

Test the calculation function separately, then test API validation, persistence, and the complete frontend to database flow.

### 11. Acceptance Criteria
1. User can submit valid inputs from the frontend.
2. Backend validates every required field.
3. Backend calculates results using the agreed formula.
4. Result is saved in the database.
5. Frontend displays the result returned by the API.
6. Invalid input produces understandable errors.
7. Unauthenticated users cannot create estimates.
8. Users cannot access another user's private estimates.
9. Automated tests cover calculation, validation, API behavior, persistence, and access control.

### 12. Technology and Implementation Assumptions
The final DropTrend AI stack has not yet been confirmed. Confirm backend framework, frontend framework, database engine, Docker or XAMPP setup, authentication method, and tenant workspace rules before implementation.

Do not change database drivers, install services, or run destructive migrations until the actual project configuration has been inspected and a safe development or test database has been confirmed.

### 13. Conclusion
This lab defines a complete first business feature for DropTrend AI. The Product Profitability Calculator demonstrates how frontend input, backend validation, business rules, API communication, database persistence, and access control work together in one vertical slice. Inspect the actual project and confirm its stack before writing implementation code.
