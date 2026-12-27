/**
 * DropTrend AI — Lab 5 Automated Test Suite
 * Covers all 16 test cases for Product Discovery & Supplier Comparison
 */

process.env.NODE_ENV = 'test';

import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';
import { calculateOpportunityScore } from '../src/services/opportunityScore.service.js';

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
      console.log(`[Lab 5 Test Suite] Running on ephemeral server: ${baseUrl}`);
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
  console.log('DropTrend AI — Lab 5 Product & Supplier Test Suite');
  console.log('====================================================\n');

  await startServer();

  // Test credentials & tokens
  const sellerToken = generateToken({ id: 2, email: 'seller@droptrend.ai', name: 'Ahmad Seller', roles: ['seller'] });
  const otherUserToken = generateToken({ id: 3, email: 'demo.merchant@droptrend.ai', name: 'Demo Merchant', roles: ['seller'] });
  let savedBookmarkId = null;

  try {
    // -------------------------------------------------------------------------
    // Test 1: Product listing
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(Array.isArray(data.data));
      assert.ok(data.data.length >= 6);
      assert.ok(Array.isArray(data.categories));
      recordTest('Test 1: Product listing', true, `Retrieved ${data.data.length} products across ${data.categories.length} categories`);
    } catch (err) {
      recordTest('Test 1: Product listing', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 2: Product search
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products?q=pillow`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.length >= 1);
      assert.ok(data.data[0].title.toLowerCase().includes('pillow'));

      // Also test /products/search endpoint
      const searchRes = await fetch(`${baseUrl}/products/search?q=pillow`);
      assert.equal(searchRes.status, 200);

      recordTest('Test 2: Product search', true, `Found "${data.data[0].title}" matching "pillow"`);
    } catch (err) {
      recordTest('Test 2: Product search', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 3: Category filtering
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products?category=Pet+Supplies`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.length >= 1);
      assert.ok(data.data.every(p => p.category === 'Pet Supplies'));
      recordTest('Test 3: Category filtering', true, `Filtered ${data.data.length} items in 'Pet Supplies'`);
    } catch (err) {
      recordTest('Test 3: Category filtering', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 4: Price filtering
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products?min_price=20&max_price=30`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.length >= 1);
      assert.ok(data.data.every(p => Number(p.base_price) >= 20 && Number(p.base_price) <= 30));
      recordTest('Test 4: Price filtering', true, `All products within $20 - $30 range`);
    } catch (err) {
      recordTest('Test 4: Price filtering', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 5: Pagination
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products?page=2&limit=3`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.equal(data.pagination.page, 2);
      assert.equal(data.pagination.limit, 3);
      assert.ok(data.pagination.totalPages >= 2);
      recordTest('Test 5: Pagination', true, `Page 2/total ${data.pagination.totalPages} retrieved with limit 3`);
    } catch (err) {
      recordTest('Test 5: Pagination', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 6: Product details
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.equal(data.data.id, 1);
      assert.ok(data.data.sources.length >= 1);
      assert.ok(data.data.opportunity_analysis);
      assert.ok(data.data.opportunity_analysis.score > 0);
      recordTest('Test 6: Product details', true, `Details for "${data.data.title}" with telemetry`);
    } catch (err) {
      recordTest('Test 6: Product details', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 7: Trend metrics retrieval
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1/trends`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(Array.isArray(data.data));
      assert.ok(data.data.length >= 1);
      assert.ok(data.data[0].search_volume > 0);
      recordTest('Test 7: Trend metrics retrieval', true, `Found ${data.data.length} trend snapshots`);
    } catch (err) {
      recordTest('Test 7: Trend metrics retrieval', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 8: Opportunity score calculation
    // -------------------------------------------------------------------------
    try {
      const result = calculateOpportunityScore({
        searchVolume: 120000,
        growthRate: 110,
        sentimentScore: 0.90,
        supplierOfferCount: 3,
        averageRating: 4.8,
        minDeliveryDays: 4
      });
      assert.ok(result.score >= 80 && result.score <= 100);
      assert.ok(['A', 'A+'].includes(result.grade));
      assert.ok(result.breakdown.demandScore);
      assert.ok(result.sampleDataNotice);
      recordTest('Test 8: Opportunity score calculation', true, `Calculated score: ${result.score} (Grade: ${result.grade})`);
    } catch (err) {
      recordTest('Test 8: Opportunity score calculation', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 9: Supplier comparison
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1/supplier-comparison`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.offers.length >= 2);
      assert.ok(data.comparison_summary.best_price_offer);
      assert.ok(data.comparison_summary.fastest_shipping_offer);
      recordTest('Test 9: Supplier comparison', true, `Compared ${data.offers.length} suppliers for Product 1`);
    } catch (err) {
      recordTest('Test 9: Supplier comparison', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 10: Supplier sorting
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/products/1/supplier-comparison?sort=days_asc`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.offers[0].estimated_days <= data.offers[1].estimated_days);
      recordTest('Test 10: Supplier sorting', true, `Sorted by delivery days: fastest is ${data.offers[0].estimated_days} days`);
    } catch (err) {
      recordTest('Test 10: Supplier sorting', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 11: Saving a product
    // -------------------------------------------------------------------------
    try {
      // Clear any prior bookmark for product 3 for user 2
      await pool.query('DELETE FROM saved_products WHERE user_id = 2 AND product_id = 3');

      const res = await fetch(`${baseUrl}/saved-products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sellerToken}`
        },
        body: JSON.stringify({
          product_id: 3,
          notes: 'Test bookmark for RGB lamp Q4 campaign.'
        })
      });

      assert.equal(res.status, 201);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.id > 0);
      assert.equal(data.data.product_id, 3);
      savedBookmarkId = data.data.id;
      recordTest('Test 11: Saving a product', true, `Saved bookmark ID #${savedBookmarkId}`);
    } catch (err) {
      recordTest('Test 11: Saving a product', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 12: Duplicate save prevention
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/saved-products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sellerToken}`
        },
        body: JSON.stringify({ product_id: 3 })
      });

      assert.equal(res.status, 409);
      const data = await res.json();
      assert.equal(data.error.code, 'DUPLICATE_SAVE');
      recordTest('Test 12: Duplicate save prevention', true, 'HTTP 409 Conflict returned for duplicate bookmark');
    } catch (err) {
      recordTest('Test 12: Duplicate save prevention', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 13: Retrieving saved products
    // -------------------------------------------------------------------------
    try {
      const res = await fetch(`${baseUrl}/saved-products`, {
        headers: { 'Authorization': `Bearer ${sellerToken}` }
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.status, 'success');
      assert.ok(data.data.length >= 1);
      assert.ok(data.data.some(b => b.product_id === 3));
      recordTest('Test 13: Retrieving saved products', true, `Retrieved ${data.data.length} bookmarks for Ahmad Seller`);
    } catch (err) {
      recordTest('Test 13: Retrieving saved products', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 14: Unauthorized saved product access
    // -------------------------------------------------------------------------
    try {
      // 14a: Unauthenticated access returns 401
      const unauthRes = await fetch(`${baseUrl}/saved-products`);
      assert.equal(unauthRes.status, 401);

      // 14b: Other user attempting to delete Seller's bookmark returns 403
      const crossDeleteRes = await fetch(`${baseUrl}/saved-products/${savedBookmarkId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${otherUserToken}` }
      });
      assert.equal(crossDeleteRes.status, 403);

      recordTest('Test 14: Unauthorized saved product access', true, 'Blocked unauthenticated (401) and cross-tenant delete (403)');
    } catch (err) {
      recordTest('Test 14: Unauthorized saved product access', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 15: Removing saved products
    // -------------------------------------------------------------------------
    try {
      assert.ok(savedBookmarkId, 'Saved bookmark ID required');
      const res = await fetch(`${baseUrl}/saved-products/${savedBookmarkId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${sellerToken}` }
      });
      assert.equal(res.status, 200);

      // Verify deletion in database
      const [check] = await pool.query('SELECT id FROM saved_products WHERE id = ?', [savedBookmarkId]);
      assert.equal(check.length, 0);
      recordTest('Test 15: Removing saved products', true, `Deleted bookmark ID #${savedBookmarkId} successfully`);
    } catch (err) {
      recordTest('Test 15: Removing saved products', false, err.message);
    }

    // -------------------------------------------------------------------------
    // Test 16: Regression tests for Lab 3 and Lab 4
    // -------------------------------------------------------------------------
    try {
      // Regression 1: Profit calculator still calculates and returns 201
      const calcRes = await fetch(`${baseUrl}/profit-estimates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sellerToken}`
        },
        body: JSON.stringify({
          selling_price: 39.99,
          product_cost: 9.20,
          shipping_cost: 2.80,
          platform_fees: 3.50,
          advertising_cost: 7.00,
          other_costs: 1.00,
          currency: 'USD'
        })
      });
      assert.equal(calcRes.status, 201);
      const calcData = await calcRes.json();
      assert.equal(calcData.data.estimated_profit, '16.49');

      // Clean up test estimate
      await pool.query('DELETE FROM profit_estimates WHERE id = ?', [calcData.data.id]);

      // Regression 2: Health endpoints still working
      const healthRes = await fetch(`${baseUrl}/health/db`);
      assert.equal(healthRes.status, 200);

      recordTest('Test 16: Regression tests for Lab 3 and Lab 4', true, 'All Lab 3 and Lab 4 APIs fully backward compatible');
    } catch (err) {
      recordTest('Test 16: Regression tests for Lab 3 and Lab 4', false, err.message);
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
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
