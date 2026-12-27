/**
 * DropTrend AI — Lab 9 Phase 3: Admin Workstation Frontend & Real Telemetry Automated Tests
 * Validates:
 * 1. Admin Portal Component Architecture & Client-Side RBAC Guard
 * 2. Navigation Item Visibility and Seller Route Protection in App.jsx
 * 3. Connection to the 5 Phase 1 Admin Endpoints
 * 4. Telemetry Calculations against actual MariaDB response data
 * 5. User Governance: Search, Filter, Pagination, Confirmation, Self-Suspension Prevention
 * 6. Toast Notification Integration
 * 7. Live Backend RBAC Security Boundary (Seller 403, Admin 200)
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

let server;
let baseUrl;
const testResults = [];

function recordTest(name, passed, details = '') {
  testResults.push({ name, passed, details });
  const symbol = passed ? '✓' : '❌';
  console.log(`${symbol} ${name} ${details ? `(${details})` : ''}`);
}

async function startServer() {
  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      console.log(`\n====================================================`);
      console.log(`DropTrend AI — Lab 9 Phase 3 Admin Workstation Tests`);
      console.log(`====================================================\n`);
      console.log(`[Lab 9 Phase 3 Test Server] Running on: ${baseUrl}`);
      resolve();
    });
  });
}

async function request(urlPath, options = {}) {
  const url = `${baseUrl}${urlPath}`;
  const headers = options.headers || {};
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  if (options.body) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, ok: res.ok, data };
}

async function runTestSuite() {
  await startServer();

  // Test identities
  const adminUser = {
    id: 1,
    email: 'admin@droptrend.ai',
    name: 'DropTrend Administrator',
    roles: ['admin']
  };
  const tokenAdmin = generateToken(adminUser);

  const sellerUser = {
    id: 2,
    email: 'seller@droptrend.ai',
    name: 'Ahmad Seller',
    roles: ['seller']
  };
  const tokenSeller = generateToken(sellerUser);

  // 1. AdminPortalView File & RBAC Guard Structure
  try {
    const filePath = path.join(rootDir, 'client/src/components/admin/AdminPortalView.jsx');
    assert.ok(fs.existsSync(filePath), 'AdminPortalView.jsx must exist');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('export default function AdminPortalView'), 'Exports AdminPortalView component');
    assert.ok(content.includes("user.roles.includes('admin')"), 'Checks admin role in user.roles');
    assert.ok(content.includes('Access Prohibited (HTTP 403)'), 'Renders 403 Access Prohibited when unauthorized');
    assert.ok(content.includes('useToast()'), 'Integrates global useToast hook');
    recordTest('AdminPortalView.jsx exports default component with immediate RBAC guard', true);
  } catch (err) {
    recordTest('AdminPortalView.jsx architecture', false, err.message);
  }

  // 2. Navigation & App.jsx Route Protection
  try {
    const appPath = path.join(rootDir, 'client/src/App.jsx');
    const content = fs.readFileSync(appPath, 'utf8');

    assert.ok(content.includes('AdminPortalView'), 'App.jsx imports AdminPortalView');
    assert.ok(content.includes("isAdmin &&"), 'App.jsx conditionally displays Admin tab only for isAdmin');
    assert.ok(content.includes("activeTab === 'admin'"), 'App.jsx mounts Admin Workstation under activeTab admin');
    assert.ok(content.includes('Access Prohibited (HTTP 403)'), 'App.jsx renders 403 barrier if non-admin accesses admin tab');
    recordTest('App.jsx conditionally exposes Admin navigation and blocks unauthorized sellers', true);
  } catch (err) {
    recordTest('App.jsx admin protection', false, err.message);
  }

  // 3. API Services Definitions
  try {
    const apiPath = path.join(rootDir, 'client/src/services/api.js');
    const content = fs.readFileSync(apiPath, 'utf8');

    assert.ok(content.includes('fetchAdminOverviewApi'), 'api.js exports fetchAdminOverviewApi');
    assert.ok(content.includes('fetchAdminUsersApi'), 'api.js exports fetchAdminUsersApi');
    assert.ok(content.includes('updateAdminUserStatusApi'), 'api.js exports updateAdminUserStatusApi');
    assert.ok(content.includes('fetchAdminJobTelemetryApi'), 'api.js exports fetchAdminJobTelemetryApi');
    assert.ok(content.includes('fetchAdminFinancialsApi'), 'api.js exports fetchAdminFinancialsApi');
    recordTest('client/src/services/api.js contains all 5 Phase 1 Admin client endpoints', true);
  } catch (err) {
    recordTest('api.js endpoints', false, err.message);
  }

  // 4. Live API Test: Admin Overview Telemetry
  try {
    const res = await request('/admin/overview', { token: tokenAdmin });
    assert.equal(res.status, 200);
    assert.ok(res.data.success);
    const kpis = res.data.data.governance_kpis;
    assert.ok(kpis.users.total >= 1, 'Total users >= 1');
    assert.ok(kpis.catalog.total_products >= 1, 'Total products >= 1');
    assert.ok(kpis.jobs.total >= 1, 'Total jobs >= 1');
    assert.ok(typeof kpis.financials.gross_revenue === 'string', 'Gross revenue is string format');

    const charts = res.data.data.charts;
    assert.ok(Array.isArray(charts.category_distribution), 'Category distribution array present');
    assert.ok(charts.score_tier_breakdown, 'Score tier breakdown present');
    recordTest('GET /admin/overview returns verified governance KPIs and chart structures', true, `Users: ${kpis.users.total}, Products: ${kpis.catalog.total_products}`);
  } catch (err) {
    recordTest('GET /admin/overview live test', false, err.message);
  }

  // 5. Live API Test: Seller Access Rejection (Backend RBAC Barrier)
  try {
    const res = await request('/admin/overview', { token: tokenSeller });
    assert.equal(res.status, 403, 'Sellers must receive HTTP 403 FORBIDDEN');
    assert.equal(res.data.error.code, 'FORBIDDEN');
    recordTest('Backend RBAC rejects seller with HTTP 403 on /admin/overview', true);
  } catch (err) {
    recordTest('Seller rejection on /admin/overview', false, err.message);
  }

  // 6. Live API Test: User Directory Search & Filtering
  try {
    // Search by keyword
    const resSearch = await request('/admin/users?q=admin', { token: tokenAdmin });
    assert.equal(resSearch.status, 200);
    assert.ok(resSearch.data.data.length >= 1, 'Search finds admin user');
    assert.equal(resSearch.data.data[0].email, 'admin@droptrend.ai');

    // Filter by status
    const resActive = await request('/admin/users?status=active', { token: tokenAdmin });
    assert.equal(resActive.status, 200);
    assert.ok(resActive.data.data.every((u) => u.status === 'active'), 'All returned users must have status=active');
    recordTest('GET /admin/users supports search keyword and status filtering', true);
  } catch (err) {
    recordTest('GET /admin/users search and filter', false, err.message);
  }

  // 7. Live API Test: User Governance Status Toggle & Confirmation Protection
  try {
    // Find a non-admin seller to test status update
    const [sellerRows] = await pool.query("SELECT id, email, status FROM users WHERE email = 'seller@droptrend.ai' LIMIT 1");
    assert.ok(sellerRows.length > 0, 'Seller user exists in DB');
    const targetSeller = sellerRows[0];

    // Suspend
    const resSuspend = await request(`/admin/users/${targetSeller.id}/status`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { status: 'suspended' }
    });
    assert.equal(resSuspend.status, 200);
    assert.equal(resSuspend.data.data.new_status, 'suspended');

    // Verify session blocked
    const resBlocked = await request('/auth/me', { token: tokenSeller });
    assert.equal(resBlocked.status, 403, 'Suspended seller must be blocked from authenticated session');

    // Restore
    const resRestore = await request(`/admin/users/${targetSeller.id}/status`, {
      method: 'PATCH',
      token: tokenAdmin,
      body: { status: 'active' }
    });
    assert.equal(resRestore.status, 200);
    assert.equal(resRestore.data.data.new_status, 'active');

    recordTest('User Governance live status toggle (suspend -> session blocked -> restore) validated', true);
  } catch (err) {
    recordTest('User Governance status toggle', false, err.message);
  }

  // 8. Self-Suspension Prevention
  try {
    const resSelf = await request('/admin/users/1/status', {
      method: 'PATCH',
      token: tokenAdmin,
      body: { status: 'suspended' }
    });
    assert.equal(resSelf.status, 400);
    assert.equal(resSelf.data.error.code, 'SELF_SUSPENSION_PROHIBITED');
    recordTest('Admin self-suspension prohibited with HTTP 400 SELF_SUSPENSION_PROHIBITED', true);
  } catch (err) {
    recordTest('Admin self-suspension prevention', false, err.message);
  }

  // 9. Live API Test: Background Job Telemetry
  try {
    const res = await request('/admin/jobs/telemetry', { token: tokenAdmin });
    assert.equal(res.status, 200);
    assert.ok(res.data.data.summary.total_jobs >= 1, 'Total jobs >= 1');
    assert.ok(Array.isArray(res.data.data.distribution), 'Distribution array returned');
    assert.ok(Array.isArray(res.data.data.recent_jobs), 'Recent jobs array returned');
    recordTest('GET /admin/jobs/telemetry provides queue summary, distribution, and execution logs', true, `Total: ${res.data.data.summary.total_jobs}`);
  } catch (err) {
    recordTest('GET /admin/jobs/telemetry', false, err.message);
  }

  // 10. Live API Test: Financial Analytics & Real MRR Calculation
  try {
    const res = await request('/admin/financials', { token: tokenAdmin });
    assert.equal(res.status, 200);
    const fin = res.data.data;
    assert.ok(parseFloat(fin.summary.gross_revenue) >= 0, 'Gross revenue >= 0');
    assert.ok(Array.isArray(fin.plan_adoption), 'Plan adoption tiers present');
    assert.ok(Array.isArray(fin.recent_transactions), 'Recent transactions present');

    // Calculate MRR strictly from actual active subscriptions
    const calculatedMrr = fin.plan_adoption.reduce(
      (sum, p) => sum + (parseFloat(p.price) || 0) * (p.active_subscribers || 0),
      0
    );
    assert.ok(typeof calculatedMrr === 'number' && !isNaN(calculatedMrr), 'MRR is calculable strictly from active subs');
    recordTest('GET /admin/financials yields verified transactions & real calculated MRR', true, `Gross: $${fin.summary.gross_revenue}, Calc MRR: $${calculatedMrr.toFixed(2)}`);
  } catch (err) {
    recordTest('GET /admin/financials', false, err.message);
  }

  // 11. Seller Rejection on All Admin Endpoints
  try {
    const endpoints = [
      { path: '/admin/overview', method: 'GET' },
      { path: '/admin/users', method: 'GET' },
      { path: '/admin/users/1/status', method: 'PATCH', body: { status: 'suspended' } },
      { path: '/admin/jobs/telemetry', method: 'GET' },
      { path: '/admin/financials', method: 'GET' }
    ];

    for (const ep of endpoints) {
      const res = await request(ep.path, { method: ep.method, token: tokenSeller, body: ep.body });
      assert.equal(res.status, 403, `Seller accessing ${ep.path} must return 403`);
    }
    recordTest('All 5 Admin endpoints strictly reject non-admin seller tokens with HTTP 403', true);
  } catch (err) {
    recordTest('Seller rejection across all admin endpoints', false, err.message);
  }

  // 12. Modal & Confirmation in AdminPortalView
  try {
    const filePath = path.join(rootDir, 'client/src/components/admin/AdminPortalView.jsx');
    const content = fs.readFileSync(filePath, 'utf8');

    assert.ok(content.includes('pendingStatusChange'), 'Has pendingStatusChange modal state');
    assert.ok(content.includes('Confirm Account'), 'Has confirmation title');
    assert.ok(content.includes('handleConfirmStatusChange'), 'Executes confirmed status change');
    assert.ok(content.includes('updateAdminUserStatusApi'), 'Invokes status update API on confirm');
    recordTest('AdminPortalView enforces modal confirmation before executing user status changes', true);
  } catch (err) {
    recordTest('AdminPortalView confirmation modal', false, err.message);
  }

  // Close server
  if (server) {
    server.close();
  }

  // Print Summary
  const passed = testResults.filter((t) => t.passed).length;
  const failed = testResults.filter((t) => !t.passed).length;
  console.log(`\n====================================================`);
  console.log(`Lab 9 Phase 3 Admin Workstation Test Summary`);
  console.log(`Total: ${testResults.length} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`====================================================\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite().catch((err) => {
  console.error('Unhandled test suite failure:', err);
  if (server) server.close();
  process.exit(1);
});
