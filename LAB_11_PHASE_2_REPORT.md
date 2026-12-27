# DropTrend AI — Lab 11 Phase 2: Repository Preparation & Cloud Database Readiness
## Phase 2 Report

**Date:** November 28, 2026  
**Project:** DropTrend AI — Real-Time E-Commerce Winning Product & Supplier Finder  
**Status:** **Phase 2 Complete — Ready for Review & Approval**

---

## 1. Files Inspected and Modified

### Inspected:
* `.gitignore` (Root ignore rules)
* `package-lock.json` (Root, `client/package-lock.json`, `server/package-lock.json`)
* `client/package.json` & `client/vite.config.js`
* `server/package.json`
* `server/src/database/schema.sql` & `server/src/database/seeds.sql`
* `server/src/database/setup.js` & `server/src/database/verify.js`
* `server/src/config/db.js`
* All 11 automated test suites in `server/tests/`

### Modified:
1. **`.gitignore`**
   - Added ignore directives for test coverage outputs (`coverage/`, `.nyc_output/`, `.c8_output/`).
   - Added ignore directives for database backups and dumps (`backups/`, `DropTrend_AI_Final_Evidence/backups/`, `*.backup.sql`, `*.sql.bak`, `*.dump`).
2. **`server/src/config/db.js`**
   - Implemented conditional TLS/SSL configuration:
     - When `DB_SSL === 'true'`: Enables TLS connection with `minVersion: 'TLSv1.2'` and strict certificate validation (`rejectUnauthorized: true`).
     - When `DB_SSL` is not `'true'` (default): Retains standard unencrypted TCP connection for local XAMPP MariaDB and test runners.
   - Updated connection pool and direct fallback connection in `testDbConnection()`.
3. **`server/src/database/setup.js` & `server/src/database/verify.js`**
   - Added conditional SSL support so that cloud database setup and table verification commands execute securely over TLS when `DB_SSL=true`.

---

## 2. Git Ignore Verification & Commit Readiness

### Status of Secrets & Sensitive Files:
* `client/.env`: **IGNORED** (Verified with `git status --ignored`)
* `server/.env`: **IGNORED** (Verified with `git status --ignored`)
* `client/node_modules/`: **IGNORED**
* `server/node_modules/`: **IGNORED**
* `client/dist/`: **IGNORED**
* `coverage/` and `server/coverage/`: **IGNORED**
* `DropTrend_AI_Final_Evidence/backups/`: **IGNORED**

### Proposed Files for Initial Commit:
* Frontend application (`client/src/`, `client/public/`, `client/index.html`, `client/package.json`, `client/package-lock.json`, `client/vite.config.js`, `client/.env.example`)
* Backend API (`server/src/`, `server/tests/`, `server/scripts/`, `server/package.json`, `server/package-lock.json`, `server/.env.example`)
* Database definitions (`server/src/database/schema.sql`, `server/src/database/seeds.sql`, `setup.js`, `verify.js`)
* Project documentation and reports (`LAB_*.md`, `DropTrend_AI_*.md`)
* Root configuration (`.gitignore`, `package-lock.json`)

*No commits have been made yet in accordance with Phase 2 instructions.*

---

## 3. Database SSL Configuration Details

### Implementation in `server/src/config/db.js`:
```javascript
const useSsl = process.env.DB_SSL === 'true';

const sslConfig = useSsl
  ? {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
      ...(process.env.DB_CA_CERT ? { ca: process.env.DB_CA_CERT } : {})
    }
  : undefined;

const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'droptrend_ai',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  ...(sslConfig ? { ssl: sslConfig } : {})
};
```

### Verification Testing:
1. **Local MariaDB Connection (Without SSL):**
   - Output: `Connected to MariaDB server (version: 10.4.32-MariaDB)`
   - Status: **SUCCESS**
2. **Configuration Inspection (`DB_SSL=true`):**
   - Output: `{ sslPresent: true, minVersion: 'TLSv1.2', rejectUnauthorized: true }`
   - Status: **SUCCESS**
3. **Full Regression Suite:**
   - 165 / 165 automated tests passed across all 11 suites with 0 failures.
   - Vite production build succeeded in 1.95s.
   - Local MariaDB table counts remained completely unchanged (4 users, 8 products, 6 suppliers, 6 estimates, 2 saved products, 2 payments, 1 background job).

---

## 4. Cloud Database Compatibility & Migration Risks (TiDB Cloud)

TiDB Cloud Serverless is wire-compatible with MySQL 8.0 and MariaDB. However, the following specific behaviors must be tested on the live instance during migration:

1. **Auto-Increment Key Allocation:**
   - *Risk:* TiDB allocates `AUTO_INCREMENT` values in distributed batches. IDs are guaranteed to be unique and positive, but may not be strictly consecutive ($1, 2, 3$).
   - *Impact on DropTrend AI:* Low. The application references records by explicit ID rather than sequential arithmetic.
2. **Database Selection Directive (`USE \`droptrend_ai\`;`):**
   - *Risk:* `schema.sql` (line 13) and `seeds.sql` (line 7) contain `USE \`droptrend_ai\`;`. On TiDB Cloud Serverless, clusters typically supply a pre-assigned database name (e.g. `test` or user-defined).
   - *Migration Strategy:* During cloud schema execution, ensure the target database on TiDB matches `DB_NAME` or create the database before executing the script.
3. **JSON Extraction and Unquoting:**
   - *Features:* `JSON_EXTRACT` and `JSON_UNQUOTE` are used in payment webhook idempotency checks.
   - *Compatibility:* Supported in TiDB 5.0+. Must be verified with a test payment event on the live cloud cluster.
4. **Collation and Character Set:**
   - *Features:* `CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`.
   - *Compatibility:* Supported in TiDB 4.0+.
5. **Geospatial Trigonometric Queries:**
   - *Features:* Haversine distance formula in `supplier.controller.js` (`ASIN`, `RADIANS`, `COS`, `SIN`, `SQRT`).
   - *Compatibility:* Native MySQL mathematical functions; supported in TiDB.

---

## 5. GitHub Actions CI/CD Workflow Plan

### Pipeline Architecture:
* **Trigger:** `push` and `pull_request` on `master` or `main`.
* **Job 1: Frontend Build Validation (`client`)**
  - OS: `ubuntu-latest`
  - Node Version: `20.x`
  - Steps: `npm ci` $\to$ `npm run build`
  - Validates: JSX transformations, Tailwind CSS compilation, asset generation.
* **Job 2: Backend Test Suite with MariaDB Service Container (`server`)**
  - OS: `ubuntu-latest`
  - Service Container: `mariadb:10.4` on port `3306` with healthcheck (`mysqladmin ping`).
  - Steps:
    1. Checkout repository
    2. Setup Node.js 20.x
    3. `npm ci`
    4. `npm run db:setup` (creates schema and seed fixtures in CI MariaDB)
    5. `npm test` (runs all 11 test suites / 165 tests)
  - Environment Variables Injected:
    - `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD=ci_root_password`, `DB_NAME=droptrend_ai`, `DB_SSL=false`
    - `NODE_ENV=test`, `JWT_SECRET=ci_test_secret_key_minimum_32_characters_12345`

*The workflow file (`.github/workflows/ci.yml`) will be created in Phase 3 after remote repository linkage is established.*

---

## 6. Manual Steps Required from User

The following steps require your action because they involve your personal cloud accounts and credentials:

1. **GitHub Repository Creation:**
   - Create a new repository on your GitHub account (e.g. `droptrend-ai` or `open-trend-ai`).
   - Keep it **Private** (recommended) or Public.
   - Do **NOT** initialize it with a README, .gitignore, or license (we already have our prepared local repository).
   - Copy the repository remote URL (e.g. `https://github.com/<your-username>/droptrend-ai.git`).
2. **TiDB Cloud Serverless Account (Free Tier):**
   - Sign up at [https://tidbcloud.com](https://tidbcloud.com) (free tier, no credit card required).
   - Create a free **Serverless Cluster**.
   - Note the connection details:
     - Host (e.g. `gateway01.us-east-1.prod.aws.tidbcloud.com`)
     - Port (`4000`)
     - User (e.g. `xxxx.root`)
     - Password
     - Database name (`droptrend_ai` or `test`)

---

## 7. Exact Commands to Run Next (When Approved)

Once you approve and provide your GitHub remote URL, the following commands will be executed:

```powershell
# 1. Stage prepared files (excluding ignored .env and coverage)
git add .

# 2. Review staged files to verify zero secrets are staged
git status

# 3. Create initial commit
git commit -m "feat(core): complete DropTrend AI baseline with 165 automated tests and cloud SSL support"

# 4. Link remote repository
git remote add origin <YOUR_GITHUB_REPO_URL>
git branch -M main

# 5. Push to GitHub (requires your approval)
git push -u origin main
```

---

> [!NOTE]
> Phase 2 preparation is complete. No commits have been made, no remote has been linked, no code was pushed, and no cloud accounts were touched. Please review this report and let me know when you are ready to proceed with GitHub linking and cloud database setup.
