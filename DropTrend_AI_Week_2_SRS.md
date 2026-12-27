# DropTrend AI
## Week 2 Report: Software Requirements Specification (SRS)

**Document standard:** IEEE 830 style  
**Version:** 1.0  
**Project:** DropTrend AI, Real Time E Commerce Winning Product and Supplier Finder  
**Status:** Initial requirements draft for class project

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification defines the initial functional and nonfunctional requirements for DropTrend AI. It describes the system scope, users, use cases, system behavior, and measurable quality targets. It will guide design, implementation, and testing.

### 1.2 Scope
DropTrend AI is a web based product research tool intended to help e commerce sellers review potentially promising products, assess available trend information, estimate potential profit, compare supplier information, and organize research in one dashboard.

The system supports decision making. It does not guarantee that a product will sell successfully or that a supplier is trustworthy. Data freshness and availability depend on the data sources connected to the system.

### 1.3 Intended Audience
This document is intended for the student development team, project supervisor, testers, and other reviewers.

### 1.4 Definitions
1. **MVP:** Minimum Viable Product, the first usable version with essential features.
2. **User:** A person who accesses DropTrend AI.
3. **Product opportunity score:** A score calculated from documented product factors.
4. **Supplier comparison:** A view of available supplier details side by side.
5. **Latency:** The time taken for a system request to produce a response.
6. **Availability:** The percentage of time the service is accessible.

### 1.5 References
This document follows the general structure of an IEEE 830 style Software Requirements Specification. The project requirements supplied for Week 1 are used as the initial source for the target users and MVP scope.

## 2. Overall Description

### 2.1 Product Perspective
DropTrend AI is planned as a web application with a dashboard. It may use external data sources for product trends and supplier information. External integrations must be documented and tested before they are treated as available features.

### 2.2 Product Functions
The planned system will:
1. Allow users to access the application securely.
2. Display product research results.
3. Show available trend information for products.
4. Calculate a product opportunity score using defined factors.
5. Estimate potential profit from user supplied or available cost values.
6. Compare available supplier details.
7. Display the information in a central dashboard.

### 2.3 User Classes
**Beginner seller:** Needs a clear interface and simple explanations of product metrics.

**Small e commerce business owner:** Needs faster product comparison and research summaries.

**Administrator:** Maintains user access and basic system configuration, if administrator functionality is included in the approved project scope.

### 2.4 Operating Environment
The MVP is intended to run in a modern desktop or mobile web browser. The implementation technology and hosting environment will be finalized by the project team and supervisor.

### 2.5 Constraints
1. The project should prioritize free or low cost tools suitable for a class project.
2. Live trend and supplier data depends on the availability and terms of external sources.
3. The system must label estimated values clearly.
4. The system must not describe a supplier as verified unless a verification process supports that claim.
5. Any third party service must be used according to its access limits and terms.

### 2.6 Assumptions and Dependencies
1. Users have access to an internet connection and a supported browser.
2. Product and supplier information may be incomplete or delayed.
3. Some MVP demonstrations may use clearly labelled sample data if a live data source is unavailable.
4. Currency, marketplace, and shipping assumptions must be shown wherever they affect profit estimates.

## 3. Specific Functional Requirements

### FR 1: Secure Access
The system shall provide a user access mechanism appropriate to the approved MVP scope. If accounts are implemented, passwords must be stored using a suitable one way password hashing method.

### FR 2: Product Discovery
The system shall display a list of products with available fields such as product name, source, price, trend indicator, and last updated time.

### FR 3: Product Details
The system shall allow a user to open a product record and view its available research details and source references.

### FR 4: Opportunity Scoring
The system shall calculate an opportunity score using documented factors and a consistent scoring rule. The system shall explain the factors used and shall not present the score as a guarantee of sales.

### FR 5: Profitability Calculation
The system shall estimate profit using the values supplied or available for selling price, product cost, shipping, platform fees, advertising, and other entered costs.

**Suggested calculation:**

Estimated profit = Selling price minus product cost minus shipping cost minus platform fees minus advertising cost minus other costs.

The system shall identify missing cost values and label the result as an estimate.

### FR 6: Supplier Comparison
The system shall allow a user to compare available supplier records using fields such as supplier name, product cost, shipping information, delivery estimate, source link, and data update time when available.

### FR 7: Dashboard
The system shall present product research, opportunity scores, profit estimates, and supplier comparison entry points in a central dashboard.

### FR 8: Data Source and Freshness
The system shall show the source and last updated time for externally sourced information when the source provides that information. Sample or demonstration data shall be labelled.

### FR 9: Error Handling
The system shall show a readable error message when a request fails and shall not display a false success message when an operation has failed.

## 4. Formal Use Case Specifications

### UC 1: Discover Products
**Primary actor:** E commerce seller  
**Goal:** Find products for further research.  
**Preconditions:** The application is available. Product data or labelled sample data exists.  
**Trigger:** The user opens Product Discovery.

**Main flow**
1. The user opens the product discovery page.
2. The system retrieves available product records.
3. The system displays the product list and available trend indicators.
4. The user reviews the results.
5. The user selects a product to view details.

**Alternative flows**
1. If no records are available, the system displays a clear empty state.
2. If a data source fails, the system reports that current results could not be loaded and avoids claiming the data is live.

**Postconditions:** The user can view available product research results.

### UC 2: View Product Details and Opportunity Score
**Primary actor:** E commerce seller  
**Goal:** Understand the available evidence for a product.  
**Preconditions:** A product record exists.  
**Trigger:** The user selects a product.

**Main flow**
1. The user selects a product.
2. The system displays product details and source information.
3. The system calculates or retrieves the opportunity score.
4. The system displays the score and the factors used.
5. The user reviews the information.

**Alternative flows**
1. If required scoring data is missing, the system indicates that the score is unavailable or incomplete.
2. If the product source is unavailable, the system displays the last known update time when available.

**Postconditions:** The user has seen the product details and scoring explanation.

### UC 3: Estimate Product Profit
**Primary actor:** E commerce seller  
**Goal:** Estimate the potential profit of a product.  
**Preconditions:** The profit calculator is available.  
**Trigger:** The user opens the calculator for a product or enters costs manually.

**Main flow**
1. The user enters selling price.
2. The user enters product cost and shipping cost.
3. The user enters applicable fees, advertising costs, and other costs.
4. The user requests a calculation.
5. The system validates the values.
6. The system calculates and displays estimated profit.
7. The system labels the result as an estimate.

**Alternative flows**
1. If a required value is missing, the system asks the user to complete it or clearly explains which assumptions were used.
2. If a value is invalid, the system displays a validation message and does not calculate a misleading result.

**Postconditions:** An estimated profit result is displayed for the supplied values.

### UC 4: Compare Suppliers
**Primary actor:** E commerce seller  
**Goal:** Compare available supplier options for a product.  
**Preconditions:** Supplier records are available for the selected product or category.  
**Trigger:** The user selects Supplier Comparison.

**Main flow**
1. The user opens supplier comparison.
2. The system retrieves available supplier records.
3. The system displays comparable fields such as price, shipping, delivery estimate, and source.
4. The user compares the options.
5. The user opens a source link for further checks, if available.

**Alternative flows**
1. If no supplier records are available, the system explains that no comparison data was found.
2. If a field is missing, the system marks it as unavailable rather than inventing a value.

**Postconditions:** The user can review the available supplier options.

### UC 5: Review Research Dashboard
**Primary actor:** E commerce seller  
**Goal:** Review research information from one place.  
**Preconditions:** The dashboard is accessible.  
**Trigger:** The user opens the dashboard.

**Main flow**
1. The user opens the dashboard.
2. The system displays available product summaries.
3. The system shows available trend indicators, opportunity scores, and profit estimates.
4. The user selects a summary to open its detailed view.

**Alternative flows**
1. If some information cannot be loaded, the dashboard displays the available information and indicates the unavailable section.
2. If no data exists, the dashboard displays an empty state with guidance.

**Postconditions:** The user can navigate to relevant product research functions.

## 5. System Use Case Diagram

The following Mermaid diagram shows the main actor and MVP use cases. If the report portal does not render Mermaid diagrams, keep this source in the report and create a diagram image in a diagram tool if required by the instructor.

```mermaid
flowchart LR
    Seller[E commerce Seller]
    Admin[Administrator]

    UC1((Discover Products))
    UC2((View Product Details))
    UC3((Review Opportunity Score))
    UC4((Estimate Profit))
    UC5((Compare Suppliers))
    UC6((Review Dashboard))
    UC7((Manage User Access))

    Seller --- UC1
    Seller --- UC2
    Seller --- UC3
    Seller --- UC4
    Seller --- UC5
    Seller --- UC6
    Admin --- UC7
```

## 6. Nonfunctional Requirements

These are proposed measurable targets for the class MVP. They should be checked against the actual hosting environment and adjusted with supervisor approval if needed.

### NFR 1: Performance and Latency
1. For 95 percent of dashboard and product list requests using the agreed test dataset, the response time shall be 2.5 seconds or less under 20 concurrent simulated users.
2. For 95 percent of profit calculations, the response time shall be 1 second or less.
3. Requests to external data providers may take longer. The system shall show a loading state and a clear error or timeout message if a request exceeds 10 seconds.

### NFR 2: Security
1. All production traffic shall use HTTPS.
2. If user accounts are implemented, passwords shall never be stored as plain text.
3. All forms shall validate user input on the server.
4. Access to protected pages and actions shall be checked on the server, not only hidden in the interface.
5. The system shall use parameterized database queries or a trusted ORM to reduce SQL injection risk.
6. Authentication and authorization failures shall not reveal passwords, secret keys, or internal stack traces.
7. Secrets and API keys shall be stored outside source code and excluded from version control.

### NFR 3: Availability
1. The target availability for a hosted demonstration environment shall be 99 percent per calendar month, excluding announced maintenance and failures of external providers.
2. If the class project runs only on a local development computer, availability shall be evaluated as a design target rather than a measured production commitment.
3. The system shall display a helpful message when it is temporarily unavailable or cannot reach an external data source.

### NFR 4: Usability
1. A first time test user shall be able to open product details and reach the profit calculator within 3 minutes, after a brief explanation of the interface.
2. Validation messages shall identify the field or action that needs correction.
3. The core dashboard shall remain usable at a viewport width of 360 pixels and above.

### NFR 5: Reliability and Calculation Accuracy
1. Profit calculation test cases shall produce results matching independently calculated expected values to two decimal places.
2. Invalid negative prices and costs shall be rejected unless a specific field legitimately permits a negative value.
3. Missing inputs shall be identified and shall not silently be treated as verified real values.

### NFR 6: Maintainability
1. Product scoring weights and formulas shall be documented.
2. Core calculation logic shall have automated tests for normal, boundary, and invalid inputs.
3. Changes to one feature should not require unrelated features to be rewritten.

### NFR 7: Data Transparency
1. Externally sourced records shall show their source and update time whenever the provider makes those details available.
2. Sample data shall be clearly labelled as sample data.
3. The interface shall describe profit and opportunity scores as estimates, not guarantees.

## 7. Acceptance Criteria

The Week 2 requirements will be accepted when:
1. The SRS includes project scope, users, constraints, assumptions, and functional requirements.
2. Five formal use cases include actors, preconditions, main flows, alternatives, and postconditions.
3. A system use case diagram identifies the main actor and MVP use cases.
4. Nonfunctional requirements include measurable targets for latency, security, and availability.
5. Requirements can be reviewed and tested during later development.

## 8. Open Questions for Supervisor Approval
1. Which marketplace or marketplaces should the MVP focus on?
2. Which currency should the profit calculator use by default?
3. Which product trend and supplier data sources are allowed and feasible?
4. Is account registration required in the first version?
5. Is the target availability of 99 percent suitable for the class demonstration environment?

## 9. Conclusion
This SRS establishes the initial requirements for DropTrend AI. It defines the system scope, main functions, formal use cases, and measurable nonfunctional targets. These requirements provide a basis for architecture design, interface planning, implementation, and testing. Requirements that depend on external data sources will be confirmed before they are treated as implemented capabilities.
