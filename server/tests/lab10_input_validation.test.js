import assert from 'assert';
import http from 'http';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';

/**
 * DropTrend AI — Lab 10 Input Validation & Boundary Enforcement Test Suite
 * Validates rigorous request body, query parameter, and boundary validation
 * across all DropTrend AI API endpoints.
 */

let server;
let baseUrl;
const testResults = [];

function recordTest(name, passed, details = '') {
  testResults.push({ name, passed, details });
  console.log(`${passed ? '✓' : '✗'} ${name} ${details ? `(${details})` : ''}`);
}

function startServer() {
  return new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      console.log(`\n====================================================`);
      console.log(`DropTrend AI — Lab 10 Input Validation Test Suite`);
      console.log(`====================================================\n`);
      console.log(`[Input Validation Test Server] Running on: ${baseUrl}`);
      resolve();
    });
  });
}

async function runTests() {
  await startServer();

  const tokenSeller = generateToken({
    id: 2,
    email: 'seller@droptrend.ai',
    name: 'Ahmad Seller',
    roles: ['seller']
  });

  try {
    // =========================================================================
    // 1. PRODUCT CATALOG QUERY VALIDATION
    // =========================================================================
    {
      // 1A. Negative page parameter
      const resBadPage = await fetch(`${baseUrl}/products?page=-5`);
      assert.equal(resBadPage.status, 400);
      recordTest('InputValidation: Rejection of negative page parameter', true, 'HTTP 400 returned');

      // 1B. Excessive limit parameter (> 100)
      const resBigLimit = await fetch(`${baseUrl}/products?limit=500`);
      assert.equal(resBigLimit.status, 400);
      recordTest('InputValidation: Rejection of excessive page limit (>100)', true, 'HTTP 400 returned');

      // 1C. Invalid sorting parameter
      const resBadSort = await fetch(`${baseUrl}/products?sort=malicious_column_asc`);
      assert.equal(resBadSort.status, 400);
      recordTest('InputValidation: Rejection of unsupported sort option', true, 'HTTP 400 returned');

      // 1D. Cross-field check: max_price < min_price
      const resPriceCross = await fetch(`${baseUrl}/products?min_price=100&max_price=20`);
      assert.equal(resPriceCross.status, 400);
      recordTest('InputValidation: Rejection when max_price < min_price', true, 'HTTP 400 returned');

      // 1E. min_score out of range (> 100)
      const resScoreRange = await fetch(`${baseUrl}/products?min_score=150`);
      assert.equal(resScoreRange.status, 400);
      recordTest('InputValidation: Rejection of min_score > 100', true, 'HTTP 400 returned');
    }

    // =========================================================================
    // 2. BACKGROUND JOB ENQUEUE VALIDATION
    // =========================================================================
    {
      // 2A. Missing job_type
      const resMissingType = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({ payload: {} })
      });
      assert.equal(resMissingType.status, 400);
      recordTest('InputValidation: Missing job_type rejection', true, 'HTTP 400 returned');

      // 2B. Unsupported job_type
      const resBadType = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({ job_type: 'unauthorized_shell_exec', payload: {} })
      });
      assert.equal(resBadType.status, 400);
      recordTest('InputValidation: Unsupported job_type allowlist rejection', true, 'HTTP 400 returned');

      // 2C. Out of bounds max_attempts (> 10)
      const resBadAttempts = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({ job_type: 'portfolio_export', max_attempts: 999 })
      });
      assert.equal(resBadAttempts.status, 400);
      recordTest('InputValidation: max_attempts out of range (>10) rejection', true, 'HTTP 400 returned');
    }

    // =========================================================================
    // 3. MESSAGING & NOTIFICATION INPUT VALIDATION
    // =========================================================================
    {
      // 3A. Missing title & message
      const resEmptyNotif = await fetch(`${baseUrl}/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({})
      });
      assert.equal(resEmptyNotif.status, 400);
      recordTest('InputValidation: Empty notification payload rejection', true, 'HTTP 400 returned');

      // 3B. Unsupported delivery channel
      const resBadChannel = await fetch(`${baseUrl}/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({
          channel: 'smoke_signals',
          title: 'Hello',
          message: 'World'
        })
      });
      assert.equal(resBadChannel.status, 400);
      recordTest('InputValidation: Unsupported delivery channel rejection', true, 'HTTP 400 returned');

      // 3C. Title exceeding 200 characters
      const longTitle = 'T'.repeat(250);
      const resLongTitle = await fetch(`${baseUrl}/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({
          title: longTitle,
          message: 'Valid message'
        })
      });
      assert.equal(resLongTitle.status, 400);
      recordTest('InputValidation: Notification title length bound (>200 chars)', true, 'HTTP 400 returned');
    }

    // =========================================================================
    // 4. PAYMENT CHECKOUT INPUT VALIDATION
    // =========================================================================
    {
      // 4A. Missing plan_code
      const resNoPlan = await fetch(`${baseUrl}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({})
      });
      assert.equal(resNoPlan.status, 400);
      recordTest('InputValidation: Missing plan_code rejection', true, 'HTTP 400 returned');

      // 4B. Unsupported plan_code
      const resBadPlan = await fetch(`${baseUrl}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSeller}`
        },
        body: JSON.stringify({ plan_code: 'hacker_free_lifetime_tier' })
      });
      assert.equal(resBadPlan.status, 400);
      recordTest('InputValidation: Unsupported subscription plan allowlist rejection', true, 'HTTP 400 returned');
    }

    // =========================================================================
    // 5. AUTHENTICATION PAYLOAD VALIDATION
    // =========================================================================
    {
      // 5A. Malformed email address
      const resBadEmail = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test User',
          email: 'not-an-email',
          password: 'Password123!',
          confirm_password: 'Password123!'
        })
      });
      assert.equal(resBadEmail.status, 422);
      recordTest('InputValidation: Malformed email rejection on register', true, 'HTTP 422 returned');

      // 5B. Weak password (< 8 chars)
      const resShortPass = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test User',
          email: 'valid_email@droptrend.ai',
          password: 'pass',
          confirm_password: 'pass'
        })
      });
      assert.equal(resShortPass.status, 422);
      recordTest('InputValidation: Short password (<8 chars) rejection', true, 'HTTP 422 returned');

      // 5C. Mismatched password confirmation
      const resMismatch = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test User',
          email: 'valid_email@droptrend.ai',
          password: 'Password123!',
          confirm_password: 'DifferentPassword123!'
        })
      });
      assert.equal(resMismatch.status, 422);
      recordTest('InputValidation: Mismatched password confirmation rejection', true, 'HTTP 422 returned');
    }

  } catch (error) {
    console.error('\n❌ Unhandled exception during Input Validation testing:', error);
    recordTest('Test Suite Exception', false, error.message);
  } finally {
    if (server) {
      server.close();
    }

    console.log(`\n====================================================`);
    const passedCount = testResults.filter(t => t.passed).length;
    const totalCount = testResults.length;
    console.log(`Input Validation Tests: ${totalCount} | Passed: ${passedCount} | Failed: ${totalCount - passedCount}`);
    const suitePassed = passedCount === totalCount && totalCount >= 14;
    console.log(`Suite Status: ${suitePassed ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
    console.log(`====================================================\n`);

    process.exit(suitePassed ? 0 : 1);
  }
}

runTests();
