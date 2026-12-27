/**
 * DropTrend AI — Lab 8 Secondary Modules & Third-Party Integrations Test Suite
 * Covers Gemini AI, Messaging, OpenStreetMap Geolocation, Payment Architecture,
 * Database Job Queue, Advanced Filters, and Batch Operations with Multi-Tenant Isolation.
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';
import { paymentService } from '../src/services/payment.service.js';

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
      console.log(`DropTrend AI — Lab 8 Secondary Modules Test Suite`);
      console.log(`====================================================\n`);
      console.log(`[Lab 8 Test Suite] Running on ephemeral server: ${baseUrl}`);
      resolve();
    });
  });
}

async function runTests() {
  await startServer();

  // Test identities
  const tokenSellerA = generateToken({
    id: 2,
    email: 'seller@droptrend.ai',
    name: 'Ahmad Seller',
    roles: ['seller']
  });

  const tokenSellerB = generateToken({
    id: 3,
    email: 'test_seller_isolated@droptrend.ai',
    name: 'Competitor Seller',
    roles: ['seller']
  });

  // Track payment fixtures for test isolation cleanup
  let testPaymentSessionId = null;
  const testWebhookEventId = `evt_test_lab8_${Date.now()}`;
  const testBackgroundJobIds = [];

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Gemini AI Description Generation & Fallback Grace
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/ai/description`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ product_id: 1 })
      });
      const data = await res.json();
      assert.equal(res.status, 200, 'Should return HTTP 200 for AI description');
      assert.equal(data.success, true);
      assert.ok(data.data.description, 'Should contain generated description text');
      assert.ok(['gemini_api_live', 'domain_fallback'].includes(data.data.source), 'Source must be valid');
      recordTest('Test 1: Gemini AI description generation & fallback grace', true, `Source: ${data.data.source}`);
    }

    // -------------------------------------------------------------------------
    // TEST 2: AI Opportunity Score Explanation & Input Validation
    // -------------------------------------------------------------------------
    {
      // Valid explain score
      const res = await fetch(`${baseUrl}/ai/explain-score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ product_id: 1 })
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.ok(data.data.explanation, 'Should provide plain-language explanation');
      assert.ok(data.data.score_analysis, 'Should include score breakdown telemetry');

      // Invalid product ID validation
      const invalidRes = await fetch(`${baseUrl}/ai/explain-score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ product_id: 99999 })
      });
      assert.equal(invalidRes.status, 404, 'Should reject nonexistent product with HTTP 404');
      recordTest('Test 2: AI score explanation & input validation', true, 'Handled valid analysis and 404 cleanly');
    }

    // -------------------------------------------------------------------------
    // TEST 3: Multi-Channel Messaging Delivery (In-App, Email Mock, WhatsApp Mock)
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          channel: 'email',
          type: 'PRICE_DROP_ALERT',
          title: 'Supplier Price Alert',
          message: 'Supplier TopTech reduced unit price by $2.00 for Product #1.',
          metadata: { product_id: 1, old_price: 14.00, new_price: 12.00 }
        })
      });
      const data = await res.json();
      assert.equal(res.status, 201, 'Should return HTTP 201 Created');
      assert.equal(data.success, true);
      assert.equal(data.data.user_id, 2);
      assert.equal(data.data.channel, 'email');
      assert.ok(data.data.notification_id > 0);
      recordTest('Test 3: Multi-channel messaging delivery', true, `Queued notification #${data.data.notification_id}`);
    }

    // -------------------------------------------------------------------------
    // TEST 4: Messaging Provider Failure Handling & Resilient Persistence
    // -------------------------------------------------------------------------
    {
      // Verify notification is persisted in MariaDB even if provider mode triggers fallback
      const [rows] = await pool.query(
        'SELECT * FROM notifications WHERE user_id = 2 ORDER BY id DESC LIMIT 1'
      );
      assert.ok(rows.length > 0, 'Notification must be stored in MariaDB notifications table');
      assert.equal(rows[0].title, 'Supplier Price Alert');
      assert.equal(rows[0].status, 'unread');
      recordTest('Test 4: Messaging provider failure & DB persistence', true, `Record #${rows[0].id} safely stored`);
    }

    // -------------------------------------------------------------------------
    // TEST 5: In-App Notification Retrieval, Unread Count & Mark-As-Read Isolation
    // -------------------------------------------------------------------------
    {
      // Seller A reads notifications
      const resA = await fetch(`${baseUrl}/notifications?unread_only=true`, {
        headers: { 'Authorization': `Bearer ${tokenSellerA}` }
      });
      const dataA = await resA.json();
      assert.equal(resA.status, 200);
      assert.ok(dataA.unread_count >= 1, 'Should reflect unread count');
      const targetNotifId = dataA.notifications[0].id;

      // Seller B attempts to mark Seller A's notification as read (Cross-tenant violation)
      const resHacker = await fetch(`${baseUrl}/notifications/${targetNotifId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${tokenSellerB}` }
      });
      assert.equal(resHacker.status, 404, 'Seller B must NOT be able to modify Seller A notification');

      // Seller A marks it as read legitimately
      const resRead = await fetch(`${baseUrl}/notifications/${targetNotifId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${tokenSellerA}` }
      });
      assert.equal(resRead.status, 200, 'Legitimate owner can mark notification as read');
      recordTest('Test 5: Notification retrieval & mark-as-read isolation', true, `Isolation enforced for #${targetNotifId}`);
    }

    // -------------------------------------------------------------------------
    // TEST 6: Supplier Location & Map Coordinates Retrieval
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/suppliers/1/location`);
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.status, 'success');
      assert.equal(data.data.has_coordinates, true);
      assert.equal(data.data.city, 'Shenzhen');
      assert.ok(data.data.latitude !== null && data.data.longitude !== null);
      assert.ok(data.data.open_street_map_url.includes('openstreetmap.org'));
      recordTest('Test 6: Supplier location & map coordinates retrieval', true, `Coords: ${data.data.latitude}, ${data.data.longitude}`);
    }

    // -------------------------------------------------------------------------
    // TEST 7: Missing Supplier Coordinates Graceful Handling
    // -------------------------------------------------------------------------
    {
      // Insert temporary supplier with NULL coordinates
      const [ins] = await pool.query(
        "INSERT INTO suppliers (name, country, city, address, rating, latitude, longitude) VALUES ('Test Supplier No Coords', 'Unknown', NULL, NULL, 3.5, NULL, NULL)"
      );
      const tempSuppId = ins.insertId;

      try {
        const res = await fetch(`${baseUrl}/suppliers/${tempSuppId}/location`);
        const data = await res.json();
        assert.equal(res.status, 200);
        assert.equal(data.data.has_coordinates, false, 'has_coordinates must be false when coords are null');
        assert.equal(data.data.latitude, null);
        assert.equal(data.data.open_street_map_url, null);
        recordTest('Test 7: Missing supplier coordinates graceful handling', true, 'Returned has_coordinates: false without error');
      } finally {
        await pool.query('DELETE FROM suppliers WHERE id = ?', [tempSuppId]);
      }
    }

    // -------------------------------------------------------------------------
    // TEST 8: Subscription Plans Catalog Retrieval
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/payments/plans`);
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.ok(Array.isArray(data.data) && data.data.length >= 3, 'Should list at least 3 subscription tiers');
      const codes = data.data.map(p => p.code);
      assert.ok(codes.includes('starter') && codes.includes('pro_seller') && codes.includes('enterprise_brand'));
      recordTest('Test 8: Subscription plans catalog retrieval', true, `Loaded tiers: ${codes.join(', ')}`);
    }

    // -------------------------------------------------------------------------
    // TEST 9: Sandbox Checkout Session Creation
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/payments/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ plan_code: 'pro_seller' })
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.ok(data.data.session_id.startsWith('cs_test_'), 'Session ID should start with cs_test_');
      assert.ok(data.data.checkout_url.includes('session/cs_test_'));
      testPaymentSessionId = data.data.session_id;
      recordTest('Test 9: Sandbox checkout session creation', true, `Session: ${data.data.session_id}`);
    }

    // -------------------------------------------------------------------------
    // TEST 10: Webhook HMAC SHA-256 Signature Verification & Idempotency
    // -------------------------------------------------------------------------
    {
      const webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET || 'fake_test_only_webhook_secret_not_for_production';
      const eventPayload = {
        id: testWebhookEventId,
        type: 'checkout.session.completed',
        data: {
          session_id: testPaymentSessionId,
          user_id: 2,
          plan_code: 'pro_seller',
          amount: 29.00,
          currency: 'USD'
        }
      };
      const rawBody = JSON.stringify(eventPayload);

      // 10A: Forged/Tampered signature test
      const badRes = await fetch(`${baseUrl}/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-signature': 'invalid_forged_signature_hex_1234567890'
        },
        body: rawBody
      });
      assert.equal(badRes.status, 401, 'Tampered webhook must be rejected with HTTP 401');

      // 10B: Valid HMAC SHA-256 signature test
      const validSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      const goodRes = await fetch(`${baseUrl}/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-signature': validSignature
        },
        body: rawBody
      });
      assert.equal(goodRes.status, 200, 'Valid HMAC signature must be accepted with HTTP 200');
      const goodData = await goodRes.json();
      assert.equal(goodData.received, true);
      assert.equal(goodData.duplicate, false, 'First webhook event processing must not be duplicate');

      // 10C: Idempotency verification - Re-delivering the exact same webhook event
      const duplicateRes = await fetch(`${baseUrl}/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-signature': validSignature
        },
        body: rawBody
      });
      assert.equal(duplicateRes.status, 200, 'Re-delivered webhook must be acknowledged with HTTP 200');
      const dupData = await duplicateRes.json();
      assert.equal(dupData.received, true);
      assert.equal(dupData.duplicate, true, 'Duplicate webhook event must be flagged as duplicate');
      assert.equal(dupData.status, 'already_processed', 'Status must be already_processed');

      recordTest('Test 10: Webhook HMAC SHA-256 verification & idempotency protection', true, 'Blocked forged (401), accepted initial (200), prevented duplicate re-execution (200 already_processed)');
    }

    // -------------------------------------------------------------------------
    // TEST 11: Webhook Event Processing & Subscription Upgrade
    // -------------------------------------------------------------------------
    {
      const res = await fetch(`${baseUrl}/payments/subscription`, {
        headers: { 'Authorization': `Bearer ${tokenSellerA}` }
      });
      const data = await res.json();
      assert.equal(res.status, 200);
      assert.equal(data.success, true);
      assert.equal(data.data.has_active_subscription, true, 'User subscription must be active after webhook');
      assert.equal(data.data.plan.code, 'pro_seller');
      recordTest('Test 11: Webhook event processing & subscription upgrade', true, 'Upgraded to Pro Seller tier');
    }

    // -------------------------------------------------------------------------
    // TEST 12: Background Job Enqueuing & Idempotency Duplicate Prevention
    // -------------------------------------------------------------------------
    {
      const idempotencyKey = `idem_test_${Date.now()}`;

      // First enqueue
      const res1 = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          job_type: 'portfolio_export',
          payload: { format: 'json' },
          idempotency_key: idempotencyKey
        })
      });
      const data1 = await res1.json();
      assert.equal(res1.status, 201, 'First enqueue returns HTTP 201');
      assert.equal(data1.is_duplicate, false);
      const jobId = data1.job.id;
      testBackgroundJobIds.push(jobId);

      // Duplicate enqueue with same idempotency key
      const res2 = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          job_type: 'portfolio_export',
          payload: { format: 'json' },
          idempotency_key: idempotencyKey
        })
      });
      const data2 = await res2.json();
      assert.equal(res2.status, 200, 'Duplicate enqueue returns HTTP 200');
      assert.equal(data2.is_duplicate, true, 'is_duplicate flag must be true');
      assert.equal(data2.job.id, jobId, 'Returned job ID must match original');
      recordTest('Test 12: Background job enqueuing & idempotency protection', true, `Job #${jobId} protected against duplicates`);
    }

    // -------------------------------------------------------------------------
    // TEST 13: Background Job Worker Execution Lifecycle & Retry
    // -------------------------------------------------------------------------
    {
      // 13A: Enqueue and process successful job
      const resEnqueue = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          job_type: 'supplier_price_refresh',
          payload: {}
        })
      });
      const enqData = await resEnqueue.json();
      const testJobId = enqData.job.id;
      testBackgroundJobIds.push(testJobId);

      // Trigger worker tick
      const resProc = await fetch(`${baseUrl}/jobs/process-next`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ job_id: testJobId })
      });
      const procData = await resProc.json();
      assert.equal(procData.data.status, 'completed', 'Job must complete successfully');

      // Verify status endpoint
      const resStatus = await fetch(`${baseUrl}/jobs/${testJobId}/status`, {
        headers: { 'Authorization': `Bearer ${tokenSellerA}` }
      });
      const statusData = await resStatus.json();
      assert.equal(statusData.data.status, 'completed');
      assert.ok(statusData.data.result.refreshed === true);

      // 13B: Enqueue simulated failure job to verify retry counter
      const resFailEnq = await fetch(`${baseUrl}/jobs/enqueue`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          job_type: 'simulated_failure_test',
          payload: {},
          max_attempts: 2
        })
      });
      const failEnqData = await resFailEnq.json();
      const failJobId = failEnqData.job.id;
      testBackgroundJobIds.push(failJobId);

      // First failure attempt -> retrying (status remains pending)
      const procFail1 = await fetch(`${baseUrl}/jobs/process-next`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ job_id: failJobId })
      });
      const failData1 = await procFail1.json();
      assert.equal(failData1.data.status, 'pending', 'Status pending after 1st failure (retry available)');
      assert.equal(failData1.data.attempts, 1);

      // Second failure attempt -> exhausted (status transitions to failed)
      const procFail2 = await fetch(`${baseUrl}/jobs/process-next`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ job_id: failJobId })
      });
      const failData2 = await procFail2.json();
      assert.equal(failData2.data.status, 'failed', 'Status failed after max attempts reached');
      assert.equal(failData2.data.attempts, 2);

      recordTest('Test 13: Background job worker execution & retry counter', true, `Job #${testJobId} completed, #${failJobId} retried and failed cleanly`);
    }

    // -------------------------------------------------------------------------
    // TEST 14: Advanced Search, Min Score Filtering & Growth Sorting
    // -------------------------------------------------------------------------
    {
      // Filter products with min_score = 80
      const resScore = await fetch(`${baseUrl}/products?min_score=80`);
      const dataScore = await resScore.json();
      assert.equal(resScore.status, 200);
      assert.ok(dataScore.data.length > 0, 'Should find products with score >= 80');
      for (const prod of dataScore.data) {
        assert.ok(Number(prod.opportunity_score) >= 80, `Product score ${prod.opportunity_score} must be >= 80`);
      }

      // Sort products by growth rate descending
      const resGrowth = await fetch(`${baseUrl}/products?sort=growth_desc`);
      const dataGrowth = await resGrowth.json();
      assert.equal(resGrowth.status, 200);
      assert.ok(dataGrowth.data.length >= 2);
      const rates = dataGrowth.data.map(p => Number(p.growth_rate || 0));
      for (let i = 0; i < rates.length - 1; i++) {
        assert.ok(rates[i] >= rates[i + 1], `Rates must be in descending order: ${rates[i]} >= ${rates[i + 1]}`);
      }

      recordTest('Test 14: Advanced search, min_score filtering & growth sorting', true, `min_score verified; growth rates ordered correctly`);
    }

    // -------------------------------------------------------------------------
    // TEST 15: Batch Product Save & Duplicate Skipping
    // -------------------------------------------------------------------------
    {
      // Clean up previous test bookmarks for Seller A for products 2 and 3
      await pool.query('DELETE FROM saved_products WHERE user_id = 2 AND product_id IN (2, 3)');

      // Batch save products 2 and 3
      const res1 = await fetch(`${baseUrl}/saved-products/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ product_ids: [2, 3], notes: 'Batch Lab 8 Test' })
      });
      const data1 = await res1.json();
      assert.equal(res1.status, 200);
      assert.equal(data1.data.saved_count, 2, 'Should save 2 new products');
      assert.equal(data1.data.skipped_count, 0);

      // Repeat batch save with product 2, 3, and nonexistent 9999
      const res2 = await fetch(`${baseUrl}/saved-products/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ product_ids: [2, 3, 9999], notes: 'Duplicate batch' })
      });
      const data2 = await res2.json();
      assert.equal(res2.status, 200);
      assert.equal(data2.data.saved_count, 0, 'Already saved items must not be re-saved');
      assert.equal(data2.data.skipped_count, 2, '2 items skipped as duplicates');

      recordTest('Test 15: Batch product save & duplicate skipping', true, 'Saved 2 initial, skipped 2 duplicates');
    }

    // -------------------------------------------------------------------------
    // TEST 16: Batch Product Delete & Multi-Tenant Isolation
    // -------------------------------------------------------------------------
    {
      // Fetch Seller A's bookmarks for products 2 and 3
      const [rowsA] = await pool.query(
        'SELECT id FROM saved_products WHERE user_id = 2 AND product_id IN (2, 3)'
      );
      assert.equal(rowsA.length, 2);
      const sellerASavedIds = rowsA.map(r => r.id);

      // Seller B attempts to batch delete Seller A's bookmarks (Cross-tenant attack)
      const resHacker = await fetch(`${baseUrl}/saved-products/batch-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerB}`
        },
        body: JSON.stringify({ saved_ids: sellerASavedIds })
      });
      const dataHacker = await resHacker.json();
      assert.equal(resHacker.status, 200);
      assert.equal(dataHacker.data.deleted_count, 0, 'Seller B must delete 0 records from Seller A');

      // Seller A legitimately batch deletes their own bookmarks
      const resOwner = await fetch(`${baseUrl}/saved-products/batch-delete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({ saved_ids: sellerASavedIds })
      });
      const dataOwner = await resOwner.json();
      assert.equal(resOwner.status, 200);
      assert.equal(dataOwner.data.deleted_count, 2, 'Seller A successfully deleted both bookmarks');

      // Confirm deletion in MariaDB
      const [checkRows] = await pool.query(
        'SELECT id FROM saved_products WHERE id IN (?)',
        [sellerASavedIds]
      );
      assert.equal(checkRows.length, 0, 'Bookmarks must no longer exist in MariaDB');

      recordTest('Test 16: Batch product delete & multi-tenant isolation', true, 'Cross-tenant delete blocked (0 deleted), owner deleted (2 deleted)');
    }

  } catch (error) {
    console.error('\n❌ Unhandled exception during Lab 8 testing:', error);
    recordTest('Test Suite Exception', false, error.message);
  } finally {
    // -------------------------------------------------------------------------
    // TEST DATA ISOLATION CLEANUP: Prevent modifying persistent development DB
    // -------------------------------------------------------------------------
    try {
      if (testPaymentSessionId || testWebhookEventId) {
        await pool.query(
          `DELETE FROM payment_transactions 
           WHERE provider_payment_id = ? 
              OR JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.id')) = ?
              OR JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.sessionId')) = ?
              OR JSON_UNQUOTE(JSON_EXTRACT(metadata, '$.data.session_id')) = ?`,
          [testPaymentSessionId, testWebhookEventId, testPaymentSessionId, testPaymentSessionId]
        );
      }

      if (testBackgroundJobIds.length > 0) {
        await pool.query('DELETE FROM background_jobs WHERE id IN (?)', [testBackgroundJobIds]);
      }
    } catch (cleanupErr) {
      console.warn('⚠️ Warning: Failed to clean up test fixtures:', cleanupErr.message);
    }

    if (server) {
      server.close();
    }

    console.log(`\n====================================================`);
    const passedCount = testResults.filter(t => t.passed).length;
    const totalCount = testResults.length;
    console.log(`Total Tests: ${totalCount} | Passed: ${passedCount} | Failed: ${totalCount - passedCount}`);
    const suitePassed = passedCount === totalCount && totalCount >= 16;
    console.log(`Suite Status: ${suitePassed ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
    console.log(`====================================================\n`);

    process.exit(suitePassed ? 0 : 1);
  }
}

runTests();
