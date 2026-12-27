# DropTrend AI: Lab 8 Environment Setup & Configuration Guide

**Project:** DropTrend AI — Real Time E-Commerce Winning Product & Supplier Finder  
**Target Environment:** Windows 10/11, Node.js v24.19.0, XAMPP MariaDB 10.4.32

---

## 1. Prerequisites
1. **Node.js**: `v20.x` or `v24.x` (verified on `v24.19.0`).
2. **XAMPP Control Panel**:
   - Apache and MySQL (MariaDB 10.4.32) running on default port `3306`.
   - Dedicated database: `droptrend_ai`.
3. **Git**: Installed for version tracking.

---

## 2. Server Environment Configuration (`server/.env`)

Create or update `server/.env` based on `server/.env.example`:

```env
# Server Runtime
PORT=5000
NODE_ENV=development

# Database Configuration (XAMPP MariaDB)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=droptrend_ai

# JWT Authentication & Authorization
JWT_SECRET=your_jwt_secret_min_32_chars_here
JWT_EXPIRES_IN=24h
COOKIE_SECRET=your_cookie_secret_here

# Google Gemini AI Integration (Lab 8)
# If omitted or invalid, the backend automatically uses domain fallback text.
GEMINI_API_KEY=
GEMINI_MODEL=gemini-1.5-flash

# Multi-Channel Messaging Provider (Lab 8)
# Supported: console (default), email_mock, whatsapp_mock, simulate_failure
MESSAGING_PROVIDER=console

# Payment & Subscription Gateway (Lab 8)
# Supported: stripe_sandbox_mock, paypal_sandbox_mock
PAYMENT_PROVIDER=stripe_sandbox_mock
PAYMENT_WEBHOOK_SECRET=your_webhook_secret_here

# Geolocation & Maps Provider (Lab 8)
# Supported: openstreetmap
MAP_PROVIDER=openstreetmap
```

> [!NOTE]
> Never commit `server/.env` containing production API keys. `server/.env.example` has been updated with safe placeholder configurations.

---

## 3. Client Environment Configuration (`client/.env`)

Create or verify `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 4. Database Setup & Migration Instructions

### Step 4.1: Database Safety Backup
A pre-Lab 8 safety backup exists at:
`DropTrend_AI_Final_Evidence/backups/droptrend_ai_pre_lab8_backup.sql`

To take a fresh backup at any time via mysqldump:
```powershell
C:\xampp\mysql\bin\mysqldump.exe -u root droptrend_ai > DropTrend_AI_Final_Evidence/backups/manual_backup.sql
```

### Step 4.2: Execute Lab 8 Database Migration
Run the idempotent migration script from the `server/` directory:
```powershell
cd server
node src/database/run_lab8_migration.js
```
This script safely:
1. Adds `latitude`, `longitude`, `city`, and `address` columns to `suppliers` (if not present).
2. Updates verified geo-coordinates for all 6 suppliers.
3. Creates `background_jobs`, `subscription_plans`, `subscriptions`, `payment_transactions`, and `notifications` tables.
4. Seeds 3 subscription tiers (Starter, Pro Growth, Enterprise) and initial notification records.

### Step 4.3: Verify Schema Integrity
```powershell
node src/database/lab7_db_audit.js
```
Expected output: 16 verified tables in `droptrend_ai`.

---

## 5. Running the Application

### 5.1 Run Express API Backend
In terminal 1:
```powershell
cd server
npm install
npm run dev
```
Backend runs on `http://localhost:5000/api/v1`.  
Health check: `http://localhost:5000/api/v1/health`  
Database health: `http://localhost:5000/api/v1/health/db`

### 5.2 Run React Frontend
In terminal 2:
```powershell
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 5.3 Build for Production
```powershell
cd client
npm run build
```

---

## 6. Running the Complete Automated Test Suite (68 Tests)

To execute all tests across Lab 3, Lab 4, Lab 5, Lab 6, and Lab 8:
```powershell
cd server
npm test
```
To run only the Lab 8 secondary modules test suite:
```powershell
npm run test:lab8
```

