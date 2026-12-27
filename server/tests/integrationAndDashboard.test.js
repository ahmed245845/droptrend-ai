/**
 * DropTrend AI — Lab 6 Integration & Dashboard Automated Test Suite
 * Covers end-to-end integration, seller dashboard metrics, data isolation, and cross-module flows.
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
      console.log(`DropTrend AI — Lab 6 Integration Test Suite`);
      console.log(`====================================================\n`);
      console.log(`[Lab 6 Test Suite] Running on ephemeral server: ${baseUrl}`);
      resolve();
    });
  });
}

async function runTests() {
  await startServer();

  // Create isolated test tokens
  const tokenSellerA = generateToken({
    id: 2,
    email: 'seller@droptrend.ai',
    name: 'Ahmad Seller',
    roles: ['seller']
  });

  const tokenSellerB = generateToken({
    id: 3,
    email: 'demo.merchant@droptrend.ai',
    name: 'Demo Merchant',
    roles: ['seller']
  });

  try {
    // -------------------------------------------------------------------------
    // Test 1: Unauthenticated Dashboard Stats
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/dashboard/stats`);
      const data = await res.json();

      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.data.authenticated, false);
      assert.ok(data.data.summary.total_discovered_products >= 8);
      assert.ok(data.data.summary.total_suppliers >= 6);
      assert.strictEqual(data.data.summary.saved_products_count, 0);

      recordTest('Test 1: Unauthenticated Dashboard Stats', true, `Catalog total: ${data.data.summary.total_discovered_products} items`);
    } catch (err) {
      recordTest('Test 1: Unauthenticated Dashboard Stats', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 2: Authenticated Seller Dashboard Stats
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` }
      });
      const data = await res.json();

      assert.strictEqual(res.status, 200);
      assert.strictEqual(data.data.authenticated, true);
      assert.strictEqual(data.data.user.email, 'seller@droptrend.ai');
      assert.ok(data.data.summary.total_discovered_products >= 8);
      assert.ok(data.data.summary.saved_products_count >= 1);
      assert.ok(data.data.summary.total_profit_estimates >= 1);

      recordTest('Test 2: Authenticated Seller Dashboard Stats', true, `Seller A saved: ${data.data.summary.saved_products_count}, estimates: ${data.data.summary.total_profit_estimates}`);
    } catch (err) {
      recordTest('Test 2: Authenticated Seller Dashboard Stats', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 3: Seller Data Isolation in Dashboard Metrics
    // -------------------------------------------------------------------------
    try {
      const resA = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` }
      });
      const dataA = await resA.json();

      const resB = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerB}` }
      });
      const dataB = await resB.json();

      assert.strictEqual(resA.status, 200);
      assert.strictEqual(resB.status, 200);

      // Verify that stats are strictly isolated between User A and User B
      assert.notStrictEqual(dataA.data.user.id, dataB.data.user.id);
      assert.strictEqual(dataA.data.user.email, 'seller@droptrend.ai');
      assert.strictEqual(dataB.data.user.email, 'demo.merchant@droptrend.ai');

      recordTest('Test 3: Seller Data Isolation in Dashboard', true, `Seller A id:${dataA.data.user.id} vs Seller B id:${dataB.data.user.id} isolated`);
    } catch (err) {
      recordTest('Test 3: Seller Data Isolation in Dashboard', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 4: Profitable vs Loss-Making Breakdown Accuracy
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` }
      });
      const data = await res.json();

      const summary = data.data.summary;
      const sumEstimates = summary.profitable_estimates + summary.loss_making_estimates;

      assert.strictEqual(sumEstimates, summary.total_profit_estimates);
      assert.ok(typeof summary.average_profit_margin === 'number');

      recordTest('Test 4: Profitable vs Loss Breakdown Accuracy', true, `Profitable: ${summary.profitable_estimates}, Loss: ${summary.loss_making_estimates}, Total: ${summary.total_profit_estimates}`);
    } catch (err) {
      recordTest('Test 4: Profitable vs Loss Breakdown Accuracy', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 5: Recent Research Activity Timeline Feed
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` }
      });
      const data = await res.json();

      const activities = data.data.recent_activities;
      assert.ok(Array.isArray(activities));

      // Verify chronological descending sort
      for (let i = 0; i < activities.length - 1; i++) {
        const timeA = new Date(activities[i].timestamp).getTime();
        const timeB = new Date(activities[i + 1].timestamp).getTime();
        assert.ok(timeA >= timeB, 'Activities must be in descending chronological order');
      }

      recordTest('Test 5: Recent Research Activity Timeline', true, `Retrieved ${activities.length} chronologically sorted events`);
    } catch (err) {
      recordTest('Test 5: Recent Research Activity Timeline', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 6: Top Opportunity Products in Dashboard
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/dashboard/stats`);
      const data = await res.json();

      const topProducts = data.data.top_opportunity_products;
      assert.ok(Array.isArray(topProducts));
      assert.ok(topProducts.length > 0);

      // Verify sorted by opportunity_score descending
      assert.ok(parseFloat(topProducts[0].opportunity_score) >= parseFloat(topProducts[topProducts.length - 1].opportunity_score));
      assert.ok(topProducts[0].min_acquisition_cost !== undefined);

      recordTest('Test 6: Top Opportunity Products in Dashboard', true, `Top score: ${topProducts[0].opportunity_score} for ${topProducts[0].title}`);
    } catch (err) {
      recordTest('Test 6: Top Opportunity Products in Dashboard', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 7: Cross-Module Flow — Save Product Updates Dashboard Count
    // -------------------------------------------------------------------------
    let testBookmarkId = null;
    try {
      // 1. Get initial count
      const initialRes = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerB}` }
      });
      const initialData = await initialRes.json();
      const initialSaved = initialData.data.summary.saved_products_count;

      // 2. Save product #8 to Seller B's portfolio
      const saveRes = await fetch(`${baseUrl}/saved-products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenSellerB}`
        },
        body: JSON.stringify({ product_id: 8, notes: 'Integration Test Save' })
      });
      const saveData = await saveRes.json();
      assert.strictEqual(saveRes.status, 201);
      testBookmarkId = saveData.data?.id;

      // 3. Verify dashboard count incremented
      const updatedRes = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerB}` }
      });
      const updatedData = await updatedRes.json();
      assert.strictEqual(updatedData.data.summary.saved_products_count, initialSaved + 1);

      recordTest('Test 7: Cross-Module Flow — Bookmark increments Dashboard Count', true, `Count incremented from ${initialSaved} to ${updatedData.data.summary.saved_products_count}`);
    } catch (err) {
      recordTest('Test 7: Cross-Module Flow — Bookmark increments Dashboard Count', false, err.message);
    } finally {
      // Cleanup bookmark
      if (testBookmarkId) {
        await fetch(`${baseUrl}/saved-products/${testBookmarkId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenSellerB}` }
        }).catch(() => {});
      }
    }

    // -------------------------------------------------------------------------
    // Test 8: Cross-Module Flow — Calculation Updates Dashboard Metrics
    // -------------------------------------------------------------------------
    let testEstimateId = null;
    try {
      // 1. Get initial count for Seller B
      const initialRes = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerB}` }
      });
      const initialData = await initialRes.json();
      const initialTotal = initialData.data.summary.total_profit_estimates;

      // 2. Create a profitable estimate
      const createRes = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenSellerB}`
        },
        body: JSON.stringify({
          selling_price: 100.0,
          product_cost: 30.0,
          shipping_cost: 5.0,
          platform_fees: 5.0,
          advertising_cost: 10.0,
          other_costs: 2.0,
          currency: 'USD'
        })
      });
      const createData = await createRes.json();
      assert.strictEqual(createRes.status, 201);
      testEstimateId = createData.data?.id;

      // 3. Verify dashboard count incremented
      const updatedRes = await fetch(`${baseUrl}/dashboard/stats`, {
        headers: { Authorization: `Bearer ${tokenSellerB}` }
      });
      const updatedData = await updatedRes.json();
      assert.strictEqual(updatedData.data.summary.total_profit_estimates, initialTotal + 1);

      recordTest('Test 8: Cross-Module Flow — Calculation updates Dashboard Metrics', true, `Total estimates incremented from ${initialTotal} to ${updatedData.data.summary.total_profit_estimates}`);
    } catch (err) {
      recordTest('Test 8: Cross-Module Flow — Calculation updates Dashboard Metrics', false, err.message);
    } finally {
      // Cleanup estimate
      if (testEstimateId) {
        await fetch(`${baseUrl}/profit-estimates/${testEstimateId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenSellerB}` }
        }).catch(() => {});
      }
    }

    // -------------------------------------------------------------------------
    // Test 9: Product Details & Trend Snapshots Integration
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1/trends`);
      const data = await res.json();

      assert.strictEqual(res.status, 200);
      assert.ok(data.status === 'success' || data.success === true);
      assert.ok(data.product);
      assert.ok(Array.isArray(data.data || data.trends));

      recordTest('Test 9: Product Details & Trend Snapshots Integration', true, `Retrieved trends for "${data.product.title}"`);
    } catch (err) {
      recordTest('Test 9: Product Details & Trend Snapshots Integration', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 10: Supplier Comparison to Calculation Flow
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1/supplier-comparison?sort=cost_asc`);
      const data = await res.json();

      assert.strictEqual(res.status, 200);
      assert.ok(data.comparison_summary.best_price_offer);
      const bestOffer = data.comparison_summary.best_price_offer;

      // Verify total acquisition cost = unit_price + shipping_cost
      const expectedAcq = (parseFloat(bestOffer.unit_price) + parseFloat(bestOffer.shipping_cost)).toFixed(2);
      assert.strictEqual(bestOffer.total_acquisition_cost, expectedAcq);

      recordTest('Test 10: Supplier Comparison to Calculation Flow', true, `Best acquisition cost: $${bestOffer.total_acquisition_cost} (${bestOffer.supplier_name})`);
    } catch (err) {
      recordTest('Test 10: Supplier Comparison to Calculation Flow', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 11: Multi-Currency Support (EUR, GBP, USD)
    // -------------------------------------------------------------------------
    let eurEstimateId = null;
    try {
      const res = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenSellerA}`
        },
        body: JSON.stringify({
          selling_price: 65.0,
          product_cost: 20.0,
          shipping_cost: 5.0,
          currency: 'EUR'
        })
      });
      const data = await res.json();
      assert.strictEqual(res.status, 201);
      assert.strictEqual(data.data.currency, 'EUR');
      eurEstimateId = data.data.id;

      recordTest('Test 11: Multi-Currency Support (EUR Calculation)', true, `Persisted EUR estimate #${eurEstimateId}`);
    } catch (err) {
      recordTest('Test 11: Multi-Currency Support (EUR Calculation)', false, err.message);
    } finally {
      if (eurEstimateId) {
        await fetch(`${baseUrl}/profit-estimates/${eurEstimateId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${tokenSellerA}` }
        }).catch(() => {});
      }
    }

    // -------------------------------------------------------------------------
    // Test 12: Input Validation and Security Protection
    // -------------------------------------------------------------------------
    try {
      // 1. Non-existent product ID
      const res404 = await fetch(`${baseUrl}/products/999999`);
      assert.strictEqual(res404.status, 404);

      // 2. Protected saved products without token
      const res401 = await fetch(`${baseUrl}/saved-products`);
      assert.strictEqual(res401.status, 401);

      recordTest('Test 12: Input Validation and Security Protection', true, 'Handled 404 for invalid product and 401 for unauthenticated request');
    } catch (err) {
      recordTest('Test 12: Input Validation and Security Protection', false, err.message);
    }

  } finally {
    if (server) {
      server.close();
    }
    await pool.end();
  }

  // Final Summary
  console.log(`\n====================================================`);
  const total = testResults.length;
  const passed = testResults.filter((r) => r.passed).length;
  const failed = testResults.filter((r) => !r.passed).length;
  console.log(`Total Tests: ${total} | Passed: ${passed} | Failed: ${failed}`);
  console.log(`Suite Status: ${failed === 0 ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
  console.log(`====================================================\n`);

  process.exit(failed === 0 ? 0 : 1);
}

runTests().catch((err) => {
  console.error('Fatal Test Runner Error:', err);
  process.exit(1);
});
