/**
 * DropTrend AI — Lab 9 Admin Workstation & RBAC Security Automated Test Suite
 * Covers Admin Portal Endpoints, Server-Side RBAC, User Governance,
 * Session Suspension Enforcement, Telemetry Analytics, and Data Isolation.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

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
      console.log(`DropTrend AI — Lab 9 Admin API & RBAC Test Suite`);
      console.log(`====================================================\n`);
      console.log(`[Lab 9 Test Suite] Running on ephemeral server: ${baseUrl}`);
      resolve();
    });
  });
}

async function runTests() {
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

  // We will create a temporary test user for suspension tests to avoid mutating permanent accounts
  let tempUserId = null;
  let tempUserToken = null;

  try {
    // Setup temporary user
    const [tempRes] = await pool.query(
      `INSERT INTO users (name, email, password_hash, status)
       VALUES ('Temp Test Seller', 'temp.seller.lab9@droptrend.ai', '$2a$10$DummyHashForTestingPassword123!', 'active')`
    );
    tempUserId = tempRes.insertId;

    await pool.query(
      'INSERT INTO user_roles (user_id, role_id) VALUES (?, 2)',
      [tempUserId]
    );

    tempUserToken = generateToken({
      id: tempUserId,
      email: 'temp.seller.lab9@droptrend.ai',
      name: 'Temp Test Seller',
      roles: ['seller']
    });

    // -------------------------------------------------------------------------
    // TEST 1: Admin access to GET /api/v1/admin/overview
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/overview`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` }
      });
      assert.equal(res.status, 200, 'Admin should receive HTTP 200 on /admin/overview');
      const data = await res.json();
      assert.equal(data.success, true);
      assert.ok(data.data.governance_kpis.users.total >= 2);
      assert.ok(data.data.governance_kpis.catalog.total_products >= 8);
      assert.ok(data.data.charts.category_distribution.length > 0);
      recordTest('Test 1: Admin access to GET /admin/overview', true, `Total users: ${data.data.governance_kpis.users.total}, Products: ${data.data.governance_kpis.catalog.total_products}`);
    }

    // -------------------------------------------------------------------------
    // TEST 2: Seller access rejection to GET /api/v1/admin/overview
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/overview`, {
        headers: { Authorization: `Bearer ${tokenSeller}` }
      });
      assert.equal(res.status, 403, 'Seller must be rejected with HTTP 403 Forbidden');
      const data = await res.json();
      assert.equal(data.error.code, 'FORBIDDEN');
      recordTest('Test 2: Seller access rejection to /admin/overview', true, 'HTTP 403 FORBIDDEN returned correctly');
    }

    // -------------------------------------------------------------------------
    // TEST 3: Unauthenticated access rejection to /api/v1/admin/overview
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/overview`);
      assert.equal(res.status, 401, 'Unauthenticated request must return HTTP 401');
      const data = await res.json();
      assert.equal(data.error.code, 'UNAUTHORIZED');
      recordTest('Test 3: Unauthenticated access rejection to /admin/overview', true, 'HTTP 401 UNAUTHORIZED returned');
    }

    // -------------------------------------------------------------------------
    // TEST 4: Admin access to GET /api/v1/admin/users
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/users?limit=10`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.ok(Array.isArray(data.data) && data.data.length >= 2);
      // Password hash must NEVER be exposed
      for (const u of data.data) {
        assert.equal(u.password_hash, undefined, 'password_hash must never be exposed');
        assert.ok(Array.isArray(u.roles));
      }
      recordTest('Test 4: Admin access to GET /admin/users', true, `Retrieved ${data.data.length} users with safe fields`);
    }

    // -------------------------------------------------------------------------
    // TEST 5: Seller access rejection to /api/v1/admin/users
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/users`, {
        headers: { Authorization: `Bearer ${tokenSeller}` }
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.error.code, 'FORBIDDEN');
      recordTest('Test 5: Seller access rejection to /admin/users', true, 'Blocked non-admin with HTTP 403');
    }

    // -------------------------------------------------------------------------
    // TEST 6: Admin updating user status to 'suspended'
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/users/${tempUserId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAdmin}`
        },
        body: JSON.stringify({ status: 'suspended' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.equal(data.data.new_status, 'suspended');

      // Verify in database directly
      const [checkRows] = await pool.query('SELECT status FROM users WHERE id = ?', [tempUserId]);
      assert.equal(checkRows[0].status, 'suspended');
      recordTest('Test 6: Admin updating user status to suspended', true, `User #${tempUserId} status set to 'suspended'`);
    }

    // -------------------------------------------------------------------------
    // TEST 7: Suspended user blocked from active authenticated sessions
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${tempUserToken}` }
      });
      assert.equal(res.status, 403, 'Suspended user session must be rejected with HTTP 403');
      const data = await res.json();
      assert.equal(data.error.code, 'ACCOUNT_SUSPENDED');
      recordTest('Test 7: Suspended user blocked from authenticated sessions', true, 'Session blocked with ACCOUNT_SUSPENDED');
    }

    // -------------------------------------------------------------------------
    // TEST 8: Suspended user blocked from login
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'temp.seller.lab9@droptrend.ai',
          password: 'Password123!'
        })
      });
      assert.equal(res.status, 403, 'Suspended login must return HTTP 403');
      const data = await res.json();
      assert.equal(data.error.code, 'ACCOUNT_SUSPENDED');
      recordTest('Test 8: Suspended user blocked from login', true, 'Login rejected with ACCOUNT_SUSPENDED');
    }

    // -------------------------------------------------------------------------
    // TEST 9: Admin self-suspension protection
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/users/1/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAdmin}`
        },
        body: JSON.stringify({ status: 'suspended' })
      });
      assert.equal(res.status, 400, 'Self-suspension must be rejected with HTTP 400');
      const data = await res.json();
      assert.equal(data.error.code, 'SELF_SUSPENSION_PROHIBITED');
      recordTest('Test 9: Admin self-suspension protection', true, 'Self-suspension prohibited with HTTP 400');
    }

    // -------------------------------------------------------------------------
    // TEST 10: Admin restoring user status to 'active'
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/users/${tempUserId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAdmin}`
        },
        body: JSON.stringify({ status: 'active' })
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.data.new_status, 'active');

      // Restored user session should now work again
      const checkRes = await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${tempUserToken}` }
      });
      assert.equal(checkRes.status, 200, 'Active user can access authenticated endpoints');
      recordTest('Test 10: Admin restoring user status to active', true, `User #${tempUserId} restored and authenticated successfully`);
    }

    // -------------------------------------------------------------------------
    // TEST 11: Admin access to GET /api/v1/admin/jobs/telemetry
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/jobs/telemetry`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.ok(data.data.summary.total_jobs >= 0);
      assert.ok(Array.isArray(data.data.distribution));
      assert.ok(Array.isArray(data.data.recent_jobs));
      recordTest('Test 11: Admin access to GET /admin/jobs/telemetry', true, `Retrieved telemetry for ${data.data.summary.total_jobs} background jobs`);
    }

    // -------------------------------------------------------------------------
    // TEST 12: Seller access rejection to /api/v1/admin/jobs/telemetry
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/jobs/telemetry`, {
        headers: { Authorization: `Bearer ${tokenSeller}` }
      });
      assert.equal(res.status, 403);
      recordTest('Test 12: Seller access rejection to job telemetry', true, 'HTTP 403 returned');
    }

    // -------------------------------------------------------------------------
    // TEST 13: Admin access to GET /api/v1/admin/financials
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/financials`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.success, true);
      assert.ok(data.data.summary.gross_revenue !== undefined);
      assert.ok(Array.isArray(data.data.plan_adoption) && data.data.plan_adoption.length >= 3);
      recordTest('Test 13: Admin access to GET /admin/financials', true, `Gross revenue: $${data.data.summary.gross_revenue}, Plans: ${data.data.plan_adoption.length}`);
    }

    // -------------------------------------------------------------------------
    // TEST 14: Seller access rejection to /api/v1/admin/financials
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/admin/financials`, {
        headers: { Authorization: `Bearer ${tokenSeller}` }
      });
      assert.equal(res.status, 403);
      recordTest('Test 14: Seller access rejection to financials', true, 'HTTP 403 returned');
    }

    // -------------------------------------------------------------------------
    // TEST 15: Seller data isolation preserved across modules
    // -------------------------------------------------------------------------
    {
      // Seller A's profit estimates must remain isolated
      const res = await fetch(`${baseUrl}/profit-estimates`, {
        headers: { Authorization: `Bearer ${tokenSeller}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      for (const est of data.data) {
        assert.equal(est.user_id, 2, 'Only Seller A records should be returned');
      }
      recordTest('Test 15: Seller data isolation preserved', true, `Seller A retrieved ${data.data.length} strictly isolated records`);
    }

  } catch (error) {
    console.error('\n❌ Unhandled exception during Lab 9 testing:', error);
    recordTest('Test Suite Exception', false, error.message);
  } finally {
    // Clean up temporary user
    if (tempUserId) {
      await pool.query('DELETE FROM user_roles WHERE user_id = ?', [tempUserId]);
      await pool.query('DELETE FROM users WHERE id = ?', [tempUserId]);
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }

    console.log(`\n====================================================`);
    const passedCount = testResults.filter((t) => t.passed).length;
    const totalCount = testResults.length;
    console.log(`Total Tests: ${totalCount} | Passed: ${passedCount} | Failed: ${totalCount - passedCount}`);
    const suitePassed = passedCount === totalCount && totalCount >= 15;
    console.log(`Suite Status: ${suitePassed ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
    console.log(`====================================================\n`);

    process.exit(suitePassed ? 0 : 1);
  }
}

runTests();
