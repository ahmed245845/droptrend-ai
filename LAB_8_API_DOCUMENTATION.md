# DropTrend AI: Lab 8 API Documentation
## Secondary Modules & Third-Party API Integrations

**Base URL:** `http://localhost:5000/api/v1`  
**Authentication:** Bearer JWT in `Authorization` header (`Authorization: Bearer <token>`) or HttpOnly cookie `access_token`.  
**Content-Type:** `application/json`

---

## 1. Google Gemini AI Endpoints (`/api/v1/ai`)
*All AI endpoints require authentication and are limited to 30 requests per minute per IP.*

### 1.1 Generate Product Description
* **Method & Path:** `POST /api/v1/ai/description`
* **Authentication:** Required (Seller or Admin)
* **Request Body:**
```json
{
  "product_id": 1
}
```
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "gemini_api_live",
    "model": "gemini-1.5-flash",
    "description": "Never Run Out of Power: The Ultra-Slim Magnetic Power Bank\n\nDesigned for the modern on-the-go lifestyle..."
  }
}
```
* **Fallback Response (`200 OK` when Gemini API Key is unconfigured):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "domain_fallback",
    "fallback_reason": "GEMINI_API_KEY_NOT_CONFIGURED",
    "description": "Experience the future of convenience with the Ultra-Slim Magnetic Wireless Power Bank..."
  }
}
```

---

### 1.2 Generate Market Research Summary
* **Method & Path:** `POST /api/v1/ai/summary`
* **Authentication:** Required
* **Request Body:** `{ "product_id": 1 }`
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "domain_fallback",
    "summary": "Market Viability Analysis for Ultra-Slim Magnetic Wireless Power Bank:\n\n• Market Demand & Velocity: High consumer search interest...\n• Supply Chain & Margin: Sourcing availability starts at $12.00...\n• Channels: Recommended for video-first paid advertising..."
  }
}
```

---

### 1.3 Generate Pros and Cons Risk Matrix
* **Method & Path:** `POST /api/v1/ai/pros-cons`
* **Authentication:** Required
* **Request Body:** `{ "product_id": 1 }`
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "domain_fallback",
    "analysis": {
      "pros": [
        "Strong margin potential with retail price set at $49.99",
        "Verified supplier fulfillment channels available in Consumer Electronics",
        "Opportunity score of 92.5/100 indicates above-average viral velocity"
      ],
      "cons": [
        "Competitive saturation requires unique creative angles and UGC video ads",
        "Quality control must be audited across competing suppliers to avoid return friction"
      ]
    }
  }
}
```

---

### 1.4 Generate E-Commerce Strategy & Recommendations
* **Method & Path:** `POST /api/v1/ai/recommendations`
* **Authentication:** Required
* **Request Body:** `{ "product_id": 1 }`
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "domain_fallback",
    "recommendations": "1. Positioning: Market as an essential daily commute upgrade...\n2. Upselling: Create a Buy 2 Save 15% bundle...\n3. Hook: Use Problem vs Solution 3-second comparison..."
  }
}
```

---

### 1.5 Explain Opportunity Score
* **Method & Path:** `POST /api/v1/ai/explain-score`
* **Authentication:** Required
* **Request Body:** `{ "product_id": 1 }`
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "success": true,
    "source": "domain_fallback",
    "explanation": "This product scored 92.5/100 (Grade A+) because it hits strong marks across all four pillars...",
    "score_analysis": {
      "score": 92.5,
      "grade": "A+",
      "breakdown": {
        "search_volume": { "score": 30.0, "max": 30 },
        "growth_rate": { "score": 30.0, "max": 30 },
        "sentiment_score": { "score": 17.5, "max": 20 },
        "fulfillment": { "score": 15.0, "max": 20 }
      }
    }
  }
}
```

---

## 2. Supplier Geolocation Endpoints (`/api/v1/suppliers`)

### 2.1 Get Supplier Location Coordinates
* **Method & Path:** `GET /api/v1/suppliers/:id/location`
* **Authentication:** Public / Optional
* **Success Response (`200 OK`):**
```json
{
  "status": "success",
  "data": {
    "supplier_id": 1,
    "name": "Shenzhen TopTech Electronics Co., Ltd.",
    "country": "China",
    "city": "Shenzhen",
    "address": "Baoan High-Tech Industrial Park, District 3",
    "latitude": 22.543096,
    "longitude": 114.057865,
    "has_coordinates": true,
    "map_provider": "openstreetmap",
    "open_street_map_url": "https://www.openstreetmap.org/?mlat=22.543096&mlon=114.057865#map=14/22.543096/114.057865"
  }
}
```
* **Graceful Missing Coordinates Response (`200 OK`):**
```json
{
  "status": "success",
  "data": {
    "supplier_id": 99,
    "name": "Unregistered Supplier",
    "country": "Unknown",
    "city": null,
    "address": null,
    "latitude": null,
    "longitude": null,
    "has_coordinates": false,
    "map_provider": "openstreetmap",
    "open_street_map_url": null
  }
}
```

---

## 3. Multi-Channel Messaging Endpoints (`/api/v1/notifications`)

### 3.1 Fetch User Notifications
* **Method & Path:** `GET /api/v1/notifications`
* **Authentication:** Required (User isolated)
* **Query Parameters:**
  - `unread_only` (boolean): `true` to return only unread notifications.
  - `page` (integer): default `1`.
  - `limit` (integer): default `20`.
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "notifications": [
    {
      "id": 1,
      "user_id": 2,
      "channel": "in_app",
      "title": "Welcome to DropTrend AI",
      "message": "Start researching high-margin products today.",
      "status": "unread",
      "is_read": false,
      "type": "WELCOME",
      "metadata": { "welcome": true },
      "read_at": null,
      "created_at": "2026-11-08T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "total_pages": 1
  },
  "unread_count": 1
}
```

### 3.2 Mark Notification as Read
* **Method & Path:** `PATCH /api/v1/notifications/:id/read`
* **Authentication:** Required (User isolated)
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Notification marked as read.",
  "notification_id": 1
}
```
* **Error Response (`404 NOT_FOUND`):** If notification does not belong to logged-in seller.

### 3.3 Mark All Notifications as Read
* **Method & Path:** `PATCH /api/v1/notifications/read-all`
* **Authentication:** Required
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "All notifications marked as read.",
  "updated_count": 3
}
```

### 3.4 Send / Queue Notification
* **Method & Path:** `POST /api/v1/notifications/send`
* **Authentication:** Required
* **Request Body:**
```json
{
  "channel": "email",
  "type": "PRICE_DROP_ALERT",
  "title": "Supplier Price Reduced",
  "message": "Shenzhen TopTech reduced power bank cost by $2.00.",
  "metadata": { "product_id": 1 }
}
```
* **Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Notification queued and recorded successfully.",
  "data": {
    "notification_id": 12,
    "user_id": 2,
    "channel": "email",
    "type": "PRICE_DROP_ALERT",
    "title": "Supplier Price Reduced",
    "message": "Shenzhen TopTech reduced power bank cost by $2.00.",
    "status": "delivered",
    "error": null
  }
}
```

---

## 4. Subscription & Payment Endpoints (`/api/v1/payments`)

### 4.1 Get Subscription Plans Catalog
* **Method & Path:** `GET /api/v1/payments/plans`
* **Authentication:** Public
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Starter Tier",
      "code": "starter",
      "price": "0.00",
      "currency": "USD",
      "interval_type": "month",
      "features": ["10 Searches / Day", "5 Saved Products", "Basic Metrics"]
    },
    {
      "id": 2,
      "name": "Pro Growth Merchant",
      "code": "pro_seller",
      "price": "29.00",
      "currency": "USD",
      "interval_type": "month",
      "features": ["Unlimited Searches", "Unlimited Saved Products", "Gemini AI Insights", "Priority Alerts"]
    },
    {
      "id": 3,
      "name": "Enterprise Brand",
      "code": "enterprise_brand",
      "price": "99.00",
      "currency": "USD",
      "interval_type": "month",
      "features": ["Dedicated Sourcing Agent", "Custom Webhooks", "Export to CSV/Shopify"]
    }
  ]
}
```

### 4.2 Create Checkout Session (Sandbox)
* **Method & Path:** `POST /api/v1/payments/checkout`
* **Authentication:** Required
* **Request Body:**
```json
{
  "plan_code": "pro_seller"
}
```
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "session_id": "cs_test_35b4e616a2943f50b687dca18cb8aee6",
    "transaction_ref": "txn_89e41416bf8021c32c45e548",
    "checkout_url": "https://checkout.droptrend.mock/session/cs_test_35b4e616a2943f50b687dca18cb8aee6?plan=pro_seller",
    "plan": {
      "id": 2,
      "name": "Pro Growth Merchant",
      "code": "pro_seller",
      "price": "29.00",
      "currency": "USD"
    },
    "mode": "sandbox_test"
  }
}
```

### 4.3 Webhook Event Receiver
* **Method & Path:** `POST /api/v1/payments/webhook`
* **Authentication:** HMAC SHA-256 Signature Header (`x-webhook-signature` or `stripe-signature`)
* **Request Headers:**
  - `x-webhook-signature: <hmac_sha256_hex>`
* **Request Body Example:**
```json
{
  "type": "checkout.session.completed",
  "data": {
    "user_id": 2,
    "plan_code": "pro_seller",
    "amount": 29.00,
    "currency": "USD"
  }
}
```
* **Success Response (`200 OK`):**
```json
{
  "received": true,
  "processed": true,
  "event_type": "checkout.session.completed",
  "status": "subscription_activated"
}
```
* **Tampered / Forged Error (`401 Unauthorized`):**
```json
{
  "error": {
    "code": "INVALID_SIGNATURE",
    "message": "HMAC signature verification failed. Untrusted webhook sender."
  }
}
```

### 4.4 Get User Subscription Status
* **Method & Path:** `GET /api/v1/payments/subscription`
* **Authentication:** Required
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "has_active_subscription": true,
    "subscription_id": 1,
    "status": "active",
    "current_period_start": "2026-11-08T00:00:00.000Z",
    "current_period_end": "2026-12-08T00:00:00.000Z",
    "plan": {
      "id": 2,
      "name": "Pro Growth Merchant",
      "code": "pro_seller",
      "price": "29.00",
      "currency": "USD"
    }
  }
}
```

---

## 5. Background Job Queue Endpoints (`/api/v1/jobs`)

### 5.1 Enqueue Background Job
* **Method & Path:** `POST /api/v1/jobs/enqueue`
* **Authentication:** Required
* **Request Body:**
```json
{
  "job_type": "ai_batch_analysis",
  "payload": { "product_ids": [1, 2, 3] },
  "idempotency_key": "idem_batch_ai_prod_1_2_3",
  "max_attempts": 3
}
```
* **Success Response (`201 Created` for new job; `200 OK` if duplicate idempotency key):**
```json
{
  "success": true,
  "job": {
    "id": 5,
    "user_id": 2,
    "job_type": "ai_batch_analysis",
    "status": "pending",
    "idempotency_key": "idem_batch_ai_prod_1_2_3",
    "attempts": 0,
    "max_attempts": 3
  },
  "is_duplicate": false,
  "message": "Job enqueued successfully."
}
```

### 5.2 Get Job Status
* **Method & Path:** `GET /api/v1/jobs/:id/status`
* **Authentication:** Required (User isolated)
* **Success Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "id": 5,
    "user_id": 2,
    "job_type": "ai_batch_analysis",
    "status": "completed",
    "attempts": 1,
    "max_attempts": 3,
    "result": { "processed_count": 3 },
    "error_message": null,
    "completed_at": "2026-11-08T00:05:00.000Z"
  }
}
```

---

## 6. Advanced Filtering & Batch Operations

### 6.1 Filter Products by Min Score & Sort by Trend Growth
* **Method & Path:** `GET /api/v1/products?min_score=80&sort=growth_desc`
* **Authentication:** Public
* **Query Parameters:**
  - `min_score`: Filter products with `p.opportunity_score >= min_score`.
  - `sort`: `growth_desc` orders by `tm.growth_rate DESC`.

### 6.2 Batch Save Products
* **Method & Path:** `POST /api/v1/saved-products/batch`
* **Authentication:** Required
* **Request Body:**
```json
{
  "product_ids": [1, 2, 3],
  "notes": "Q4 Holiday Candidates"
}
```
* **Success Response (`200 OK`):**
```json
{
  "status": "success",
  "message": "Batch save completed: 2 saved, 1 skipped.",
  "data": {
    "saved_count": 2,
    "skipped_count": 1,
    "saved_ids": [1, 3],
    "skipped_ids": [2]
  }
}
```

### 6.3 Batch Delete Saved Bookmarks
* **Method & Path:** `POST /api/v1/saved-products/batch-delete`
* **Authentication:** Required (Strictly isolated to caller's bookmarks)
* **Request Body:**
```json
{
  "saved_ids": [14, 15]
}
```
* **Success Response (`200 OK`):**
```json
{
  "status": "success",
  "message": "Batch delete completed: 2 removed.",
  "data": {
    "deleted_count": 2,
    "requested_count": 2
  }
}
```

