# DropTrend AI: High-Level Architecture & Cloud Topology

## 1. Purpose
This document proposes the high-level design for DropTrend AI, a platform that helps online sellers discover promising products, review trend information, estimate potential profit, compare suppliers, and manage research. This is a design proposal, not evidence of an already deployed system.

## 2. Three-Tier Architecture

```mermaid
flowchart LR
    A["Client / Presentation Tier<br/>Browser UI<br/>Search, product views, dashboard"]
    B["API / Application Tier<br/>HTTPS API, auth, validation<br/>Trend scoring, profit calculation<br/>Supplier comparison"]
    C[("Database Tier<br/>Users, products, suppliers<br/>scores, saved research, audit data")]
    W["Background Worker / Scheduler<br/>Refresh data, recalculate scores<br/>retry jobs, notifications"]
    X["External Market / Supplier Sources"]
    A -->|"HTTPS / JSON"| B
    B -->|"SQL / ORM"| C
    B -->|"Queue jobs"| W
    W -->|"API requests"| X
    X -->|"Validated source data"| W
    W -->|"Persist normalized results"| C
```

### Responsibilities
- **Client tier:** responsive browser interface. It must not connect directly to the database or contain secret API keys.
- **API tier:** authentication, authorization, validation, business rules, rate limiting, product discovery, trend scoring, profit estimates, supplier comparison, and logging.
- **Database tier:** users and roles, product snapshots, supplier records, source timestamps, saved research, configuration, and audit events.
- **Background processing:** scheduled jobs retrieve external data, normalize it, update freshness timestamps, recalculate scores, and retry transient failures.

## 3. DFD Level 0: Context Diagram

```mermaid
flowchart LR
    Seller["E-commerce Seller"]
    Admin["Administrator"]
    Sources["External Market / Supplier Sources"]
    System(("Process 0:<br/>DropTrend AI"))
    Seller -->|"Search criteria, filters, costs, dashboard requests"| System
    System -->|"Product candidates, scores, estimates, comparisons"| Seller
    Admin -->|"Authorized access and operational actions"| System
    System -->|"Status and audit summaries"| Admin
    System -->|"Data requests"| Sources
    Sources -->|"Product, trend, supplier data"| System
```

The system boundary is the central DropTrend AI process. The seller, administrator, and external providers are outside the application boundary.

## 4. DFD Level 1: Main Processes

```mermaid
flowchart TB
    Seller["Seller"]
    Sources["External data sources"]
    Admin["Administrator"]
    P1["1.0 Discover Products"]
    P2["2.0 Analyze Opportunity"]
    P3["3.0 Estimate Profit"]
    P4["4.0 Compare Suppliers"]
    P5["5.0 Dashboard & Access"]
    D1[("D1: Application Database")]
    Seller -->|"Search filters"| P1
    P1 -->|"Candidate products"| P2
    P2 -->|"Product and trend details"| Seller
    P1 <-->|"Fetch and refresh data"| Sources
    P2 -->|"Product/cost inputs"| P3
    P3 -->|"Estimated profit and margin"| Seller
    P2 -->|"Supplier candidates"| P4
    P4 -->|"Supplier comparison"| Seller
    Seller -->|"Save/review research"| P5
    Admin -->|"Authorized user/access actions"| P5
    P1 <--> D1
    P2 <--> D1
    P3 <--> D1
    P4 <--> D1
    P5 <--> D1
```

### Process descriptions
1. **Discover Products:** accepts search terms and filters, then returns matching candidates.
2. **Analyze Opportunity:** uses available trend signals and product details to produce a transparent score. Show the factors and freshness of the data.
3. **Estimate Profit:** calculates estimated profit and margin from selling price, product cost, shipping, marketplace fees, advertising, and other costs. Clearly identify missing inputs.
4. **Compare Suppliers:** compares price, shipping, delivery estimate, minimum order quantity, and reliability signals when available.
5. **Dashboard & Access:** displays saved research and summaries, enforces permissions, and records important administrative/security events.

## 5. System Boundaries

**Inside the boundary**
- Web application and API endpoints.
- Authentication, authorization, validation, and business logic.
- Opportunity scoring and profit estimation rules.
- Supplier comparison, saved research, dashboard, and audit logging.
- Database, background jobs, scheduler, and configured monitoring.

**Outside the boundary**
- User browser, device, and internet connection.
- Third-party market, trend, marketplace, and supplier platforms.
- Cloud provider infrastructure and managed services.
- Email/notification providers if added later.

External data is untrusted until validated and normalized. Store the source and retrieval timestamp, handle provider outages, and follow provider terms, quotas, and data-use rules. Do not claim a supplier API exists until a provider has been selected and verified.

## 6. Proposed Cloud Infrastructure Stack

| Layer | Proposed choice | Why |
|---|---|---|
| Frontend | Static or managed web hosting with HTTPS | Low maintenance and simple deployments |
| API | Containerized app or managed application service | Keeps business logic server-side and makes deployments repeatable |
| Database | Managed PostgreSQL | Transactions, relational integrity, backups, structured records |
| Background jobs | Queue or small worker process plus scheduler | Refreshes data asynchronously and supports retries |
| Secrets | Cloud secret manager or protected environment variables | Keeps credentials out of source control and browser code |
| Observability | Centralized logs, uptime checks, error tracking, basic metrics | Helps detect failures and slow requests |
| Security/networking | HTTPS, least privilege, private database networking, firewall rules | Limits exposure and unauthorized access |
| Backups | Automated backups and periodic restore tests | Helps recover from accidental data loss |

For a student MVP, use a small managed deployment rather than Kubernetes or a complex microservice architecture. Check free-tier limits, sleep policies, backup availability, and regional constraints before choosing a vendor.

## 7. Security and Operational Requirements
- Use HTTPS for all production traffic.
- Enforce server-side authentication and authorization on protected routes.
- Use least-privilege database credentials; avoid public database access.
- Validate input and use parameterized queries or a safe ORM.
- Rate-limit sensitive endpoints and external-provider calls.
- Keep API keys and credentials server-side.
- Avoid logging passwords, access tokens, or unnecessary personal data.
- Define backup retention and test restoration.
- Show source and last-updated time for external information; label calculations as estimates.

## 8. Decisions Still Required
- Cloud provider and region within the project budget.
- Actual product-trend and supplier data providers and their access terms.
- User model: single admin with multiple sellers, or a multi-tenant organization model.
- Expected traffic, data retention, recovery time, and recovery point objectives.
- Final framework and deployment method.

## 9. Conclusion
The design separates presentation, application logic, and persistence, with background processing for external data refresh. DFD Level 0 defines external interactions and DFD Level 1 decomposes the core workflows. A small managed cloud stack balances cost, security, and maintainability. Provider and deployment decisions must be confirmed before implementation.
