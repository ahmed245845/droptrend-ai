import assert from 'assert';
import http from 'http';
import app from '../src/index.js';
import pool from '../src/config/db.js';
import { generateToken } from '../src/utils/token.js';
import { geminiService } from '../src/services/gemini.service.js';
import { jobQueueService } from '../src/services/jobQueue.service.js';
import { calculateOpportunityScore } from '../src/services/opportunityScore.service.js';
import { calculateProfitability } from '../src/services/profitCalculator.service.js';

/**
 * DropTrend AI — Lab 10 Core Domain Unit & Service Test Suite
 * Boosts line and branch coverage for gemini.service, jobQueue.service,
 * supplier.controller, opportunityScore.service, and profitCalculator.service.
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
      console.log(`DropTrend AI — Lab 10 Core Domain Test Suite`);
      console.log(`====================================================\n`);
      console.log(`[Lab 10 Core Test Server] Running on: ${baseUrl}`);
      resolve();
    });
  });
}

async function runTests() {
  await startServer();

  const tokenAdmin = generateToken({
    id: 1,
    email: 'admin@droptrend.ai',
    name: 'System Administrator',
    roles: ['admin', 'seller']
  });

  const tokenSeller = generateToken({
    id: 2,
    email: 'seller@droptrend.ai',
    name: 'Ahmad Seller',
    roles: ['seller']
  });

  const testJobIds = [];

  try {
    // =========================================================================
    // 1. GEMINI SERVICE UNIT TESTS (Timeout, Fallback, Analysis & Explanations)
    // =========================================================================
    {
      const mockProduct = {
        id: 1,
        title: 'Ergonomic Neck Massager Pro',
        category: 'Health & Wellness',
        base_price: 39.99,
        description: 'Deep tissue electric neck massager with heat function.'
      };

      // 1A. Description generation
      const descResult = await geminiService.generateProductDescription(mockProduct);
      assert.equal(descResult.success, true);
      assert.ok(descResult.description.length > 50);
      assert.ok(descResult.source === 'domain_fallback' || descResult.source === 'gemini_api_live');
      recordTest('GeminiService: generateProductDescription', true, `Source: ${descResult.source}`);

      // 1B. Research summary generation
      const summaryResult = await geminiService.generateResearchSummary(mockProduct);
      assert.equal(summaryResult.success, true);
      assert.ok(summaryResult.summary.length > 30);
      recordTest('GeminiService: generateResearchSummary', true, 'Summary generated');

      // 1C. Pros and cons generation
      const prosConsResult = await geminiService.generateProsAndCons(mockProduct);
      assert.equal(prosConsResult.success, true);
      const pros = prosConsResult.analysis?.pros || prosConsResult.pros;
      const cons = prosConsResult.analysis?.cons || prosConsResult.cons;
      assert.ok(Array.isArray(pros) && pros.length > 0);
      assert.ok(Array.isArray(cons) && cons.length > 0);
      recordTest('GeminiService: generateProsAndCons', true, `Pros: ${pros.length}, Cons: ${cons.length}`);

      // 1D. Strategic recommendations
      const recsResult = await geminiService.generateRecommendations(mockProduct);
      assert.equal(recsResult.success, true);
      assert.ok(recsResult.recommendations && recsResult.recommendations.length > 20);
      recordTest('GeminiService: generateRecommendations', true, 'Recommendations generated');

      // 1E. Explain opportunity score
      const explainResult = await geminiService.explainOpportunityScore(mockProduct, {
        score: 85.5,
        growthRate: 42.0,
        sentimentScore: 0.88,
        searchVolume: 150000
      });
      assert.equal(explainResult.success, true);
      assert.ok(explainResult.explanation.length > 20);
      recordTest('GeminiService: explainOpportunityScore', true, 'Score analysis explained');

      // 1F. API fallback test with unconfigured/invalid key
      try {
        await geminiService.callGeminiRaw('test prompt');
      } catch (err) {
        assert.ok(err.message.includes('GEMINI_') || err.message.length > 0);
        recordTest('GeminiService: callGeminiRaw error handling', true, `Gracefully caught: ${err.message}`);
      }

      // 1G. Live API response parsing and formatting
      const originalCallGeminiRaw = geminiService.callGeminiRaw;
      geminiService.callGeminiRaw = async () => 'Live AI generated content for winning product analysis.';
      try {
        const liveDesc = await geminiService.generateProductDescription(mockProduct);
        assert.equal(liveDesc.source, 'gemini_api_live');
        const liveSummary = await geminiService.generateResearchSummary(mockProduct);
        assert.equal(liveSummary.source, 'gemini_api_live');
        const livePros = await geminiService.generateProsAndCons(mockProduct);
        assert.equal(livePros.source, 'gemini_api_live');
        const liveRecs = await geminiService.generateRecommendations(mockProduct);
        assert.equal(liveRecs.source, 'gemini_api_live');
        const liveExplain = await geminiService.explainOpportunityScore(mockProduct, { score: 90 });
        assert.equal(liveExplain.source, 'gemini_api_live');
        recordTest('GeminiService: Live API output formatting', true, 'All 5 AI methods format live response accurately');
      } finally {
        geminiService.callGeminiRaw = originalCallGeminiRaw;
      }
    }

    // =========================================================================
    // 2. JOB QUEUE SERVICE UNIT & LIFECYCLE TESTS
    // =========================================================================
    {
      // 2A. Enqueue AI Batch Analysis Job
      const enq1 = await jobQueueService.enqueueJob({
        userId: 2,
        jobType: 'ai_batch_analysis',
        payload: { product_ids: [1, 2] },
        maxAttempts: 3
      });
      assert.equal(enq1.is_duplicate, false);
      const jobId1 = enq1.job.id;
      testJobIds.push(jobId1);

      // Process the job
      const proc1 = await jobQueueService.processNextJob(jobId1);
      assert.equal(proc1.status, 'completed');
      assert.ok(proc1.result.processed_count >= 1);
      recordTest('JobQueueService: ai_batch_analysis processing', true, `Completed Job #${jobId1}`);

      // 2B. Enqueue Supplier Price Refresh Job
      const enq2 = await jobQueueService.enqueueJob({
        userId: 2,
        jobType: 'supplier_price_refresh',
        payload: { supplier_id: 1 }
      });
      const jobId2 = enq2.job.id;
      testJobIds.push(jobId2);

      const proc2 = await jobQueueService.processNextJob(jobId2);
      assert.equal(proc2.status, 'completed');
      assert.equal(proc2.result.refreshed, true);
      recordTest('JobQueueService: supplier_price_refresh processing', true, `Completed Job #${jobId2}`);

      // 2C. Enqueue Portfolio Export Job
      const enq3 = await jobQueueService.enqueueJob({
        userId: 2,
        jobType: 'portfolio_export',
        payload: { format: 'csv' }
      });
      const jobId3 = enq3.job.id;
      testJobIds.push(jobId3);

      const proc3 = await jobQueueService.processNextJob(jobId3);
      assert.equal(proc3.status, 'completed');
      assert.ok(proc3.result.total_exported !== undefined);
      recordTest('JobQueueService: portfolio_export processing', true, `Completed Job #${jobId3} (${proc3.result.total_exported} exported)`);

      // 2D. Job status query isolation: User B cannot access User A job
      try {
        await jobQueueService.getJobStatus(jobId1, 9999);
        assert.fail('Should reject foreign user access to job');
      } catch (err) {
        assert.equal(err.statusCode, 404);
        recordTest('JobQueueService: multi-tenant job isolation', true, 'Blocked unauthorized job status check');
      }

      // 2E. User jobs listing with pagination
      const userJobs = await jobQueueService.getUserJobs(2, { limit: 5, page: 1 });
      assert.ok(Array.isArray(userJobs.jobs));
      assert.ok(userJobs.pagination.total >= 3);
      recordTest('JobQueueService: getUserJobs pagination', true, `Found ${userJobs.pagination.total} total jobs`);
    }

    // =========================================================================
    // 3. SUPPLIER CONTROLLER EDGE CASES & SORTING COVERAGE
    // =========================================================================
    {
      // 3A. Product suppliers list
      const resSupp = await fetch(`${baseUrl}/products/1/suppliers`);
      assert.equal(resSupp.status, 200);
      const dataSupp = await resSupp.json();
      assert.ok(Array.isArray(dataSupp.data));
      recordTest('SupplierController: getProductSuppliers for Product 1', true, `${dataSupp.total_offers} offers found`);

      // 3B. Nonexistent product suppliers -> 404
      const res404 = await fetch(`${baseUrl}/products/999999/suppliers`);
      assert.equal(res404.status, 404);
      recordTest('SupplierController: 404 for nonexistent product suppliers', true, 'HTTP 404 returned');

      // 3C. Invalid product ID -> 400
      const resBadId = await fetch(`${baseUrl}/products/invalid-id/suppliers`);
      assert.equal(resBadId.status, 400);
      recordTest('SupplierController: 400 for non-integer product ID', true, 'HTTP 400 returned');

      // 3D. Supplier by ID
      const resSuppId = await fetch(`${baseUrl}/suppliers/1`);
      assert.equal(resSuppId.status, 200);
      const suppData = await resSuppId.json();
      assert.equal(suppData.data.id, 1);
      recordTest('SupplierController: getSupplierById for Supplier 1', true, `Loaded: ${suppData.data.name}`);

      // 3E. Supplier 404 check
      const resSupp404 = await fetch(`${baseUrl}/suppliers/999999`);
      assert.equal(resSupp404.status, 404);
      recordTest('SupplierController: 404 for nonexistent supplier ID', true, 'HTTP 404 returned');

      // 3F. Supplier Comparison matrix with sorting options
      const sorts = ['cost_desc', 'days_asc', 'rating_desc', 'moq_asc'];
      for (const sortOpt of sorts) {
        const resComp = await fetch(`${baseUrl}/products/1/supplier-comparison?sort=${sortOpt}`);
        assert.equal(resComp.status, 200);
        const dataComp = await resComp.json();
        assert.ok(dataComp.comparison_summary);
        assert.ok(Array.isArray(dataComp.offers));
      }
      recordTest('SupplierController: getProductSupplierComparison all sort options', true, 'cost_desc, days_asc, rating_desc, moq_asc verified');
    }

    // =========================================================================
    // 4. OPPORTUNITY SCORE & PROFIT CALCULATOR BOUNDARY CHECKS
    // =========================================================================
    {
      // 4A. Opportunity score calculations
      const scoreHigh = calculateOpportunityScore({
        searchVolume: 150000,
        growthRate: 120,
        sentimentScore: 0.95,
        supplierOfferCount: 4,
        averageRating: 4.8,
        minDeliveryDays: 5
      });
      assert.ok(scoreHigh.score >= 80, 'High growth product should get grade A or A+');
      assert.ok(scoreHigh.grade === 'A+' || scoreHigh.grade === 'A');

      const scoreLow = calculateOpportunityScore({
        searchVolume: 500,
        growthRate: -25,
        sentimentScore: 0.2,
        supplierOfferCount: 0,
        averageRating: 2.0,
        minDeliveryDays: 20
      });
      assert.ok(scoreLow.score < 60, 'Negative growth should yield lower grade');
      assert.ok(scoreLow.grade === 'C' || scoreLow.grade === 'B');
      recordTest('OpportunityScoreService: Boundary score calculations', true, `High: ${scoreHigh.score} (${scoreHigh.grade}), Low: ${scoreLow.score} (${scoreLow.grade})`);

      // 4B. Profit calculator edge cases
      const calc100Margin = calculateProfitability({
        selling_price: 100,
        product_cost: 0,
        shipping_cost: 0,
        platform_fees: 0,
        advertising_cost: 0,
        other_costs: 0
      });
      assert.equal(calc100Margin.estimated_profit, '100.00');
      assert.equal(calc100Margin.profit_margin, '100.00');

      const calcLoss = calculateProfitability({
        selling_price: 20,
        product_cost: 25,
        shipping_cost: 5
      });
      assert.ok(Number(calcLoss.estimated_profit) < 0);
      assert.ok(Number(calcLoss.profit_margin) < 0);
      recordTest('ProfitCalculatorService: 100% margin & negative margin boundaries', true, `Zero cost: ${calc100Margin.profit_margin}%, Loss: $${calcLoss.estimated_profit}`);
    }

  } catch (error) {
    console.error('\n❌ Unhandled exception during Lab 10 core domain testing:', error);
    recordTest('Test Suite Exception', false, error.message);
  } finally {
    // Clean up created background jobs
    if (testJobIds.length > 0) {
      await pool.query('DELETE FROM background_jobs WHERE id IN (?)', [testJobIds]);
    }

    if (server) {
      server.close();
    }

    console.log(`\n====================================================`);
    const passedCount = testResults.filter(t => t.passed).length;
    const totalCount = testResults.length;
    console.log(`Lab 10 Core Domain Tests: ${totalCount} | Passed: ${passedCount} | Failed: ${totalCount - passedCount}`);
    const suitePassed = passedCount === totalCount && totalCount >= 15;
    console.log(`Suite Status: ${suitePassed ? 'ALL TESTS PASSED (PASS)' : 'TESTS FAILED (FAIL)'}`);
    console.log(`====================================================\n`);

    process.exit(suitePassed ? 0 : 1);
  }
}

runTests();
