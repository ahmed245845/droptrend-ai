/**
 * DropTrend AI — Profitability Calculator API Test Suite
 * Automated tests for all 10 required test scenarios
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';
import { calculateProfitability } from '../src/services/profitCalculator.service.js';
import { validateProfitEstimatePayload } from '../src/validators/profitEstimate.validator.js';

let server;
let baseUrl;
let createdEstimateId = null;
const authToken = generateToken({ id: 2, email: 'seller@droptrend.ai', name: 'Ahmad Seller', roles: ['seller'] });
const authHeaders = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${authToken}`
};

const testResults = [];

function recordTest(name, passed, details = '') {
  testResults.push({ name, passed, details });
  const symbol = passed ? '✓' : '❌';
  console.log(`${symbol} ${name} ${details ? `(${details})` : ''}`);
}

async function startTestServer() {
  return new Promise((resolve) => {
    // Listen on dynamic available port
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      console.log(`[Test Suite] Ephemeral test server active on ${baseUrl}`);
      resolve();
    });
  });
}

async function stopTestServer() {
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
  console.log('DropTrend AI — Lab 3 Automated Test Suite');
  console.log('====================================================\n');

  await startTestServer();

  try {
    // -------------------------------------------------------------------------
    // Test 1: Successful profit calculation
    // -------------------------------------------------------------------------
    try {
      const result = calculateProfitability({
        selling_price: 100.00,
        product_cost: 40.00,
        shipping_cost: 10.00,
        platform_fees: 5.00,
        advertising_cost: 15.00,
        other_costs: 5.00,
        currency: 'USD'
      });
      assert.equal(result.total_cost, '75.00');
      assert.equal(result.estimated_profit, '25.00');
      assert.equal(result.profit_margin, '25.00');
      assert.equal(result.currency, 'USD');
      recordTest('Test 1: Successful profit calculation', true, 'Profit: $25.00, Margin: 25.00%');
    } catch (err) {
      recordTest('Test 1: Successful profit calculation', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 2: Successful loss calculation
    // -------------------------------------------------------------------------
    try {
      const result = calculateProfitability({
        selling_price: 50.00,
        product_cost: 40.00,
        shipping_cost: 10.00,
        platform_fees: 5.00,
        advertising_cost: 10.00,
        other_costs: 0.00,
        currency: 'USD'
      });
      assert.equal(result.total_cost, '65.00');
      assert.equal(result.estimated_profit, '-15.00');
      assert.equal(result.profit_margin, '-30.00');
      recordTest('Test 2: Successful loss calculation', true, 'Loss: -$15.00, Margin: -30.00%');
    } catch (err) {
      recordTest('Test 2: Successful loss calculation', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 3: Zero selling price rejection
    // -------------------------------------------------------------------------
    try {
      const v1 = validateProfitEstimatePayload({ selling_price: 0, product_cost: 20 });
      assert.equal(v1.isValid, false);
      assert.ok(v1.errors.selling_price.includes('greater than zero'));

      const res = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ selling_price: 0, product_cost: 20 })
      });
      assert.equal(res.status, 422);
      const data = await res.json();
      assert.equal(data.error.code, 'VALIDATION_ERROR');
      recordTest('Test 3: Zero selling price rejection', true, 'HTTP 422 returned correctly');
    } catch (err) {
      recordTest('Test 3: Zero selling price rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 4: Negative cost rejection
    // -------------------------------------------------------------------------
    try {
      const v = validateProfitEstimatePayload({
        selling_price: 50,
        product_cost: -10,
        shipping_cost: -5
      });
      assert.equal(v.isValid, false);
      assert.ok(v.errors.product_cost.includes('cannot be negative'));
      assert.ok(v.errors.shipping_cost.includes('cannot be negative'));

      const res = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ selling_price: 50, product_cost: -10 })
      });
      assert.equal(res.status, 422);
      recordTest('Test 4: Negative cost rejection', true, 'HTTP 422 with field-level rejection');
    } catch (err) {
      recordTest('Test 4: Negative cost rejection', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 5: Missing required fields
    // -------------------------------------------------------------------------
    try {
      const v = validateProfitEstimatePayload({});
      assert.equal(v.isValid, false);
      assert.ok(v.errors.selling_price);
      assert.ok(v.errors.product_cost);

      const res = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({})
      });
      assert.equal(res.status, 422);
      const data = await res.json();
      assert.equal(data.error.code, 'VALIDATION_ERROR');
      recordTest('Test 5: Missing required fields', true, 'Rejected missing price & cost');
    } catch (err) {
      recordTest('Test 5: Missing required fields', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 6: Saving an estimate to MariaDB
    // -------------------------------------------------------------------------
    try {
      const payload = {
        selling_price: '49.99',
        product_cost: '14.50',
        shipping_cost: '4.50',
        platform_fees: '3.50',
        advertising_cost: '8.00',
        other_costs: '1.00',
        currency: 'USD',
        product_id: 1,
        user_id: 2
      };

      const res = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(payload)
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.id > 0);
      assert.equal(data.data.total_cost, '31.50');
      assert.equal(data.data.estimated_profit, '18.49');
      assert.equal(data.data.profit_margin, '36.99');
      assert.equal(data.data.currency, 'USD');

      createdEstimateId = data.data.id;
      recordTest('Test 6: Saving an estimate to MariaDB', true, `Persisted with ID #${createdEstimateId}`);
    } catch (err) {
      recordTest('Test 6: Saving an estimate to MariaDB', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 7: Retrieving saved estimates
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates?page=1&limit=10`, {
        headers: authHeaders
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(Array.isArray(data.data));
      assert.ok(data.data.length > 0);
      assert.ok(data.pagination.total >= 1);
      recordTest('Test 7: Retrieving saved estimates', true, `Retrieved ${data.data.length} records, total: ${data.pagination.total}`);
    } catch (err) {
      recordTest('Test 7: Retrieving saved estimates', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 8: Retrieving a nonexistent estimate
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/profit-estimates/999999`, {
        headers: authHeaders
      });
      assert.equal(res.status, 404);
      const data = await res.json();
      assert.equal(data.error.code, 'NOT_FOUND');
      recordTest('Test 8: Retrieving a nonexistent estimate', true, 'HTTP 404 returned correctly');
    } catch (err) {
      recordTest('Test 8: Retrieving a nonexistent estimate', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 9: Deleting an estimate
    // -------------------------------------------------------------------------
    try {
      assert.ok(createdEstimateId, 'Estimate ID from Test 6 required');
      const res = await fetch(`${baseUrl}/profit-estimates/${createdEstimateId}`, {
        method: 'DELETE',
        headers: authHeaders
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');

      // Verify deletion in database
      const verifyRes = await fetch(`${baseUrl}/profit-estimates/${createdEstimateId}`, {
        headers: authHeaders
      });
      assert.equal(verifyRes.status, 404);
      recordTest('Test 9: Deleting an estimate', true, `Deleted ID #${createdEstimateId} and confirmed 404`);
    } catch (err) {
      recordTest('Test 9: Deleting an estimate', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 10: Invalid request handling
    // -------------------------------------------------------------------------
    try {
      // 10a: Invalid ID parameter
      const resId = await fetch(`${baseUrl}/profit-estimates/invalid-id`, {
        headers: authHeaders
      });
      assert.equal(resId.status, 400);

      // 10b: Invalid currency
      const resCurr = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          selling_price: 100,
          product_cost: 50,
          currency: 'INVALID_CURRENCY'
        })
      });
      assert.equal(resCurr.status, 422);

      // 10c: Non-numeric price
      const resType = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          selling_price: 'one hundred',
          product_cost: 50
        })
      });
      assert.equal(resType.status, 422);

      recordTest('Test 10: Invalid request handling', true, 'Handled non-numeric IDs, invalid currency, and non-numeric inputs');
    } catch (err) {
      recordTest('Test 10: Invalid request handling', false, err.message);
    }

  } finally {
    await stopTestServer();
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
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
