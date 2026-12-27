# DropTrend AI: Database Modeling & UI Wireframes

## Lab objective
Convert project requirements into a proposed database model, API contract, and screen layouts. These are designs, not live implementation.

## ERD
![ERD](DropTrend_AI_ERD.png)

Entities: users, roles, user_roles, products, product_sources, trend_metrics, suppliers, supplier_offers, saved_products, profit_estimates. PK means Primary Key; FK means Foreign Key.

Relationships:
- users and roles connect many to many through user_roles.
- products have many product_sources and trend_metrics.
- products and suppliers connect through supplier_offers.
- users and products connect many to many through saved_products.
- users and products each have one to many profit_estimates.

## Indexing
| Table | Index | Purpose |
|---|---|---|
| users | UNIQUE(email) | Login and uniqueness |
| roles | UNIQUE(name) | Unique role names |
| user_roles | UNIQUE(user_id, role_id) | Prevent duplicate role assignment |
| products | INDEX(category, created_at) | Category and recent product filters |
| products | INDEX(title) or full text | Product search |
| product_sources | UNIQUE(provider, external_id) | Prevent duplicate source records |
| product_sources | INDEX(product_id, fetched_at) | Latest source lookup |
| trend_metrics | INDEX(product_id, measured_at) | Trend history |
| suppliers | INDEX(country) | Supplier country filter |
| supplier_offers | INDEX(product_id, price) | Sort offers by price |
| supplier_offers | INDEX(supplier_id, product_id) | Supplier offer lookup |
| saved_products | UNIQUE(user_id, product_id) | Prevent duplicate saves |
| saved_products | INDEX(user_id, saved_at) | Recent saved products |
| profit_estimates | INDEX(user_id, created_at) | User estimate history |

Use DECIMAL for money, store currency codes, and confirm engine specific index syntax after selecting PostgreSQL, MySQL, or MariaDB.

## REST API contracts
The first MVP uses REST rather than GraphQL. Base path: `/api/v1`. JSON bodies. Protected routes require a bearer token.

| Method and path | Auth | Request | Success |
|---|---|---|---|
| POST `/auth/register` | Public | name, email, password | 201 user and token |
| POST `/auth/login` | Public | email, password | 200 user and token |
| POST `/auth/logout` | Bearer | none | 204 |
| GET `/me` | Bearer | none | 200 user and roles |
| GET `/products` | Bearer | q, category, min_price, max_price, sort, page, per_page | 200 products and pagination |
| GET `/products/{product_id}` | Bearer | product_id | 200 product, sources, trends |
| GET `/products/{product_id}/trends` | Bearer | period, page, per_page | 200 trend metrics |
| POST `/products/{product_id}/save` | Bearer | none | 201 saved product |
| DELETE `/products/{product_id}/save` | Bearer | product_id | 204 |
| GET `/saved-products` | Bearer | page, per_page | 200 saved products |
| POST `/profit-estimates` | Bearer | product_id, selling_price, product_cost, shipping, fees, advertising, other_costs, currency | 201 estimate |
| GET `/profit-estimates` | Bearer | page, per_page | 200 estimates |
| GET `/products/{product_id}/supplier-offers` | Bearer | currency, sort, page, per_page | 200 offers |
| GET `/dashboard/summary` | Bearer | none | 200 dashboard summary |
| GET `/admin/users` | Administrator | q, status, page, per_page | 200 users |
| PATCH `/admin/users/{user_id}/status` | Administrator | status | 200 updated user |

Pagination defaults to page 1 and 20 records, maximum 100. Dates use ISO 8601 UTC. Money values use decimal strings. Error format: `{ "error": { "code": "...", "message": "...", "details": {} } }`. Common status codes: 400, 401, 403, 404, 422, 429, 500.

## UI wireframes
These are low fidelity layouts, not final visual designs.

### 1. Dashboard
![Dashboard](DropTrend_AI_Wireframe_Dashboard.png)

### 2. Product Discovery
![Product Discovery](DropTrend_AI_Wireframe_Product_Discovery.png)

### 3. Product Details
![Product Details](DropTrend_AI_Wireframe_Product_Details.png)

### 4. Profit Calculator
![Profit Calculator](DropTrend_AI_Wireframe_Profit_Calculator.png)

### 5. Supplier Comparison
![Supplier Comparison](DropTrend_AI_Wireframe_Supplier_Comparison.png)

## Assumptions
- MVP roles: seller and administrator.
- External data providers are not selected yet.
- Opportunity score formula must be defined before coding.
- Supplier prices include currency and retrieval time.
- REST is selected for MVP; GraphQL can be reviewed later.
- Final schema and indexes depend on database engine selection.

## Conclusion
The lab defines the proposed ERD, indexing plan, REST API contracts, and five screen wireframes. None of these designs imply that the database or endpoints are already implemented.
