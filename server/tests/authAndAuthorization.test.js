/**
 * DropTrend AI — Authentication & Authorization Automated Test Suite (Lab 4)
 * Covers all 14 required test scenarios
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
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
      console.log(`[Lab 4 Test Suite] Running on ephemeral server: ${baseUrl}`);
      resolve();
    });
  });
}

async function stopServer() {
  return new Promise((resolve) => {
    if (server) {
      server.close(async () => {
        await pool.end();
        resolve();
      });
    } else {
      resolve();
    }
  });
}

async function runTestSuite() {
  console.log('====================================================');
  console.log('DropTrend AI — Lab 4 Auth & Authorization Test Suite');
  console.log('====================================================\n');

  await startServer();

  let sellerAToken = null;
  let sellerAUser = null;
  let sellerBToken = null;
  let sellerBUser = null;
  let adminToken = null;
  let sellerAEstimateId = null;

  try {
    // -------------------------------------------------------------------------
    // Test 1: Successful registration
    // -------------------------------------------------------------------------
    try {
      // Clean up previous test user if present
      await pool.query("DELETE FROM users WHERE email = 'seller.alpha@droptrend.ai'");

      const res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Seller Alpha',
          email: 'seller.alpha@droptrend.ai',
          password: 'Password123!',
          password_confirmation: 'Password123!'
        })
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.user.id > 0);
      assert.equal(data.data.user.email, 'seller.alpha@droptrend.ai');
      assert.deepEqual(data.data.user.roles, ['seller']);
      assert.equal(data.data.user.password_hash, undefined, 'Password hash must never be returned');
      assert.ok(data.data.token, 'Token must be returned');

      sellerAToken = data.data.token;
      sellerAUser = data.data.user;

      recordTest('Test 1: Successful registration', true, `User #${sellerAUser.id} created with role 'seller'`);
    } catch (err) {
      recordTest('Test 1: Successful registration', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 2: Duplicate email rejection
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Duplicate Alpha',
          email: 'seller.alpha@droptrend.ai',
          password: 'Password123!',
          password_confirmation: 'Password123!'
        })
      });

      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.error.code, 'EMAIL_ALREADY_EXISTS');
      recordTest('Test 2: Duplicate email rejection', true, 'HTTP 409 Conflict returned');
    } catch (err) {
      recordTest('Test 2: Duplicate email rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 3: Password hashing verification
    // -------------------------------------------------------------------------
    try {
      const [rows] = await pool.query(
        'SELECT password_hash FROM users WHERE email = ?',
        ['seller.alpha@droptrend.ai']
      );
      assert.ok(rows.length === 1);
      const hash = rows[0].password_hash;
      assert.notEqual(hash, 'Password123!', 'Password must never be stored as plain text');
      assert.ok(hash.startsWith('$2'), 'Password must be hashed with bcrypt ($2a/b)');
      const match = await bcrypt.compare('Password123!', hash);
      assert.equal(match, true, 'Bcrypt hash must match original password');
      recordTest('Test 3: Password hashing verification', true, 'Stored bcrypt hash verified in MariaDB');
    } catch (err) {
      recordTest('Test 3: Password hashing verification', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 4: Successful login
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'seller.alpha@droptrend.ai',
          password: 'Password123!'
        })
      });

      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.equal(data.data.user.email, 'seller.alpha@droptrend.ai');
      assert.ok(data.data.token);
      sellerAToken = data.data.token; // Refresh token
      recordTest('Test 4: Successful login', true, 'JWT token issued successfully');
    } catch (err) {
      recordTest('Test 4: Successful login', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 5: Invalid password rejection
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'seller.alpha@droptrend.ai',
          password: 'WrongPassword999!'
        })
      });

      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error.code, 'INVALID_CREDENTIALS');
      assert.equal(data.error.message, 'Invalid email or password.');
      recordTest('Test 5: Invalid password rejection', true, 'HTTP 401 with generic error message');
    } catch (err) {
      recordTest('Test 5: Invalid password rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 6: Missing token rejection
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates`);
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error.code, 'UNAUTHORIZED');
      recordTest('Test 6: Missing token rejection', true, 'HTTP 401 returned for unauthenticated request');
    } catch (err) {
      recordTest('Test 6: Missing token rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 7: Invalid JWT rejection
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates`, {
        headers: { 'Authorization': 'Bearer garbage.invalid.jwtToken' }
      });
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error.code, 'INVALID_TOKEN');
      recordTest('Test 7: Invalid JWT rejection', true, 'HTTP 401 INVALID_TOKEN returned');
    } catch (err) {
      recordTest('Test 7: Invalid JWT rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 8: Expired JWT rejection
    // -------------------------------------------------------------------------
    try {
      const expiredToken = jwt.sign(
        { id: sellerAUser.id, email: sellerAUser.email, roles: ['seller'] },
        process.env.JWT_SECRET || 'fake_test_only_expired_jwt_secret_not_for_production',
        { expiresIn: '-1s' }
      );

      const res = await fetch(`${baseUrl}/profit-estimates`, {
        headers: { 'Authorization': `Bearer ${expiredToken}` }
      });
      assert.equal(res.status, 401);
      const data = await res.json();
      assert.equal(data.error.code, 'TOKEN_EXPIRED');
      recordTest('Test 8: Expired JWT rejection', true, 'HTTP 401 TOKEN_EXPIRED returned');
    } catch (err) {
      recordTest('Test 8: Expired JWT rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 9: Authenticated endpoint access (/auth/me)
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/auth/me`, {
        headers: { 'Authorization': `Bearer ${sellerAToken}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.equal(data.data.user.email, 'seller.alpha@droptrend.ai');
      recordTest('Test 9: Authenticated endpoint access', true, 'Verified GET /auth/me returns safe profile');
    } catch (err) {
      recordTest('Test 9: Authenticated endpoint access', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 10: Seller data isolation
    // -------------------------------------------------------------------------
    try {
      // 10a: Seller A creates a new estimate
      const createRes = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sellerAToken}`
        },
        body: JSON.stringify({
          selling_price: 89.99,
          product_cost: 25.00,
          shipping_cost: 5.00,
          platform_fees: 6.00,
          advertising_cost: 12.00,
          other_costs: 2.00,
          currency: 'USD',
          product_id: 1
        })
      });

      assert.equal(createRes.status, 201);
      const createData = await createRes.json();
      sellerAEstimateId = createData.data.id;
      assert.equal(createData.data.user_id, sellerAUser.id, 'user_id must match authenticated user');

      // 10b: Login as Seller B (Ahmad Seller, user id: 2)
      const loginB = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'seller@droptrend.ai',
          password: 'Password123!'
        })
      });
      const dataB = await loginB.json();
      sellerBToken = dataB.data.token;
      sellerBUser = dataB.data.user;

      // 10c: Seller B retrieves estimates list
      const listResB = await fetch(`${baseUrl}/profit-estimates`, {
        headers: { 'Authorization': `Bearer ${sellerBToken}` }
      });
      assert.equal(listResB.status, 200);
      const listDataB = await listResB.json();
      
      // Confirm Seller A's estimate is NOT in Seller B's list
      const foundInB = listDataB.data.some(e => e.id === sellerAEstimateId);
      assert.equal(foundInB, false, "Seller B must never see Seller A's estimates in listing");

      recordTest('Test 10: Seller data isolation', true, `Seller B list strictly isolated from Seller A (Estimate #${sellerAEstimateId})`);
    } catch (err) {
      recordTest('Test 10: Seller data isolation', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 11: Preventing access to another seller's profit estimate
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates/${sellerAEstimateId}`, {
        headers: { 'Authorization': `Bearer ${sellerBToken}` }
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.error.code, 'FORBIDDEN');
      recordTest('Test 11: Preventing access to another seller\'s profit estimate', true, 'HTTP 403 returned when Seller B probes Seller A record');
    } catch (err) {
      recordTest('Test 11: Preventing access to another seller\'s profit estimate', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 12: Preventing unauthorized deletion
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates/${sellerAEstimateId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${sellerBToken}` }
      });
      assert.equal(res.status, 403);
      const data = await res.json();
      assert.equal(data.error.code, 'FORBIDDEN');

      // Verify the record was NOT deleted
      const checkRes = await fetch(`${baseUrl}/profit-estimates/${sellerAEstimateId}`, {
        headers: { 'Authorization': `Bearer ${sellerAToken}` }
      });
      assert.equal(checkRes.status, 200, 'Record must still exist after unauthorized delete attempt');
      recordTest('Test 12: Preventing unauthorized deletion', true, 'HTTP 403 returned and record preserved');
    } catch (err) {
      recordTest('Test 12: Preventing unauthorized deletion', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 13: Admin role protection
    // -------------------------------------------------------------------------
    try {
      // 13a: Login as Admin
      const loginAdmin = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@droptrend.ai',
          password: 'Password123!'
        })
      });
      const dataAdmin = await loginAdmin.json();
      adminToken = dataAdmin.data.token;
      assert.ok(dataAdmin.data.user.roles.includes('admin'));

      // 13b: Admin can access cross-seller estimates with 'all=true'
      const adminList = await fetch(`${baseUrl}/profit-estimates?all=true`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.equal(adminList.status, 200);
      const adminListData = await adminList.json();
      const hasSellerA = adminListData.data.some(e => e.id === sellerAEstimateId);
      assert.equal(hasSellerA, true, "Admin with all=true must be able to inspect cross-tenant records");

      recordTest('Test 13: Admin role protection', true, 'Admin privileges verified & distinguished from seller permissions');
    } catch (err) {
      recordTest('Test 13: Admin role protection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 14: Logout and token revocation
    // -------------------------------------------------------------------------
    try {
      // 14a: Seller A logs out
      const logoutRes = await fetch(`${baseUrl}/auth/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${sellerAToken}` }
      });
      assert.equal(logoutRes.status, 200);
      const logoutData = await logoutRes.json();
      assert.equal(logoutData.status, 'success');

      // 14b: Verify revoked token in MariaDB
      const [revokedRows] = await pool.query(
        'SELECT id FROM revoked_tokens WHERE user_id = ?',
        [sellerAUser.id]
      );
      assert.ok(revokedRows.length > 0, 'Revocation record must be stored in database');

      // 14c: Attempting to use the revoked token must return 401
      const blockedRes = await fetch(`${baseUrl}/profit-estimates`, {
        headers: { 'Authorization': `Bearer ${sellerAToken}` }
      });
      assert.equal(blockedRes.status, 401);
      const blockedData = await blockedRes.json();
      assert.equal(blockedData.error.code, 'TOKEN_REVOKED');

      recordTest('Test 14: Logout and token revocation', true, 'Revoked token rejected with HTTP 401 TOKEN_REVOKED');
    } catch (err) {
      recordTest('Test 14: Logout and token revocation', false, err.message);
    }

    // Clean up created estimate and test user
    if (sellerAEstimateId) {
      await pool.query('DELETE FROM profit_estimates WHERE id = ?', [sellerAEstimateId]);
    }
    if (sellerAUser?.id) {
      await pool.query('DELETE FROM users WHERE id = ?', [sellerAUser.id]);
    }

  } finally {
    await stopServer();
  }

  console.log('\n====================================================');
  const allPassed = testResults.every(t => t.passed);
  console.log(`Total Tests: ${testResults.length} | Passed: ${testResults.filter(t => t.passed).length} | Failed: ${testResults.filter(t => !t.passed).length}`);
  console.log(`Suite Status: ${allPassed ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
  console.log('====================================================\n');

  if (!allPassed) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

