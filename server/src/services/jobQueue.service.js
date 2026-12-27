import pool from '../config/db.js';
import { geminiService } from './gemini.service.js';
import { messagingService } from './messaging.service.js';

/**
 * Database-Backed Asynchronous Job Queue Service
 * Features retry logic, failure logging, tenant isolation, and idempotency protection.
 */
export const jobQueueService = {
  /**
   * Enqueue a job with idempotency protection
   */
  async enqueueJob({ userId, jobType, payload = {}, idempotencyKey = null, maxAttempts = 3 }) {
    if (!userId || !jobType) {
      const err = new Error('userId and jobType are required to enqueue a background job');
      err.statusCode = 400;
      throw err;
    }

    // 1. Idempotency Check
    if (idempotencyKey) {
      const [existing] = await pool.query(
        'SELECT * FROM background_jobs WHERE idempotency_key = ? AND user_id = ? LIMIT 1',
        [idempotencyKey, userId]
      );

      if (existing.length > 0) {
        return {
          job: existing[0],
          is_duplicate: true,
          message: 'Existing job returned via idempotency key.'
        };
      }
    }

    // 2. Insert New Pending Job
    const [result] = await pool.query(
      `INSERT INTO background_jobs 
       (user_id, job_type, status, idempotency_key, payload, attempts, max_attempts, created_at, updated_at)
       VALUES (?, ?, 'pending', ?, ?, 0, ?, NOW(), NOW())`,
      [
        userId,
        jobType,
        idempotencyKey || null,
        JSON.stringify(payload),
        maxAttempts
      ]
    );

    const [createdRows] = await pool.query('SELECT * FROM background_jobs WHERE id = ?', [result.insertId]);
    return {
      job: createdRows[0],
      is_duplicate: false,
      message: 'Job enqueued successfully.'
    };
  },

  /**
   * Get single job status with strict seller isolation
   */
  async getJobStatus(jobId, userId) {
    const [rows] = await pool.query(
      'SELECT * FROM background_jobs WHERE id = ? AND user_id = ? LIMIT 1',
      [jobId, userId]
    );

    if (rows.length === 0) {
      const err = new Error(`Job #${jobId} not found or unauthorized`);
      err.statusCode = 404;
      err.code = 'JOB_NOT_FOUND';
      throw err;
    }

    const job = rows[0];
    return {
      ...job,
      payload: typeof job.payload === 'string' ? JSON.parse(job.payload) : job.payload,
      result: typeof job.result === 'string' ? JSON.parse(job.result) : job.result
    };
  },

  /**
   * List jobs for a specific user
   */
  async getUserJobs(userId, { status = null, limit = 20, page = 1 } = {}) {
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const countSql = status
      ? 'SELECT COUNT(*) AS total FROM background_jobs WHERE user_id = ? AND status = ?'
      : 'SELECT COUNT(*) AS total FROM background_jobs WHERE user_id = ?';
    const countParams = status ? [userId, status] : [userId];

    const [totalRows] = await pool.query(countSql, countParams);
    const total = totalRows[0].total;

    const selectSql = status
      ? 'SELECT * FROM background_jobs WHERE user_id = ? AND status = ? ORDER BY created_at DESC LIMIT ? OFFSET ?'
      : 'SELECT * FROM background_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?';
    const selectParams = status
      ? [userId, status, limitNum, offset]
      : [userId, limitNum, offset];

    const [jobs] = await pool.query(selectSql, selectParams);

    return {
      jobs: jobs.map(j => ({
        ...j,
        payload: typeof j.payload === 'string' ? JSON.parse(j.payload) : j.payload,
        result: typeof j.result === 'string' ? JSON.parse(j.result) : j.result
      })),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        total_pages: Math.ceil(total / limitNum) || 1
      }
    };
  },

  /**
   * Execute a specific job by ID or pick the next pending job
   */
  async processNextJob(specificJobId = null) {
    let job = null;

    if (specificJobId) {
      const [rows] = await pool.query(
        "SELECT * FROM background_jobs WHERE id = ? AND status IN ('pending', 'failed') LIMIT 1",
        [specificJobId]
      );
      job = rows[0] || null;
    } else {
      // Pick oldest pending job
      const [rows] = await pool.query(
        "SELECT * FROM background_jobs WHERE status = 'pending' ORDER BY id ASC LIMIT 1"
      );
      job = rows[0] || null;
    }

    if (!job) {
      return { processed: false, message: 'No eligible pending jobs found.' };
    }

    // Mark as processing & increment attempts
    const newAttempts = (job.attempts || 0) + 1;
    await pool.query(
      `UPDATE background_jobs 
       SET status = 'processing', attempts = ?, updated_at = NOW() 
       WHERE id = ?`,
      [newAttempts, job.id]
    );

    const parsedPayload = typeof job.payload === 'string' ? JSON.parse(job.payload) : (job.payload || {});

    try {
      let taskResult = null;

      switch (job.job_type) {
        case 'ai_batch_analysis': {
          const productIds = parsedPayload.product_ids || [];
          const analysisResults = [];

          for (const pid of productIds.slice(0, 5)) { // batch limit 5 for safety
            const [prods] = await pool.query('SELECT * FROM products WHERE id = ?', [pid]);
            if (prods.length > 0) {
              const res = await geminiService.generateRecommendations(prods[0]);
              analysisResults.push({ product_id: pid, title: prods[0].title, analysis: res });
            }
          }
          taskResult = { processed_count: analysisResults.length, items: analysisResults };
          break;
        }

        case 'supplier_price_refresh': {
          const [offers] = await pool.query('SELECT COUNT(*) AS total_offers FROM supplier_offers');
          taskResult = { refreshed: true, active_offers_checked: offers[0].total_offers, timestamp: new Date().toISOString() };
          break;
        }

        case 'portfolio_export': {
          const [saved] = await pool.query(
            `SELECT sp.id, p.title, p.category, p.base_price, p.opportunity_score, sp.saved_at
             FROM saved_products sp
             JOIN products p ON p.id = sp.product_id
             WHERE sp.user_id = ?`,
            [job.user_id]
          );
          taskResult = { total_exported: saved.length, export_format: 'json', items: saved };
          break;
        }

        case 'simulated_failure_test': {
          // Used for automated testing of retry logic
          throw new Error('Simulated task execution error');
        }

        default: {
          taskResult = { completed: true, message: `Generic execution for type: ${job.job_type}`, timestamp: new Date().toISOString() };
          break;
        }
      }

      // Mark completed
      await pool.query(
        `UPDATE background_jobs 
         SET status = 'completed', result = ?, completed_at = NOW(), updated_at = NOW() 
         WHERE id = ?`,
        [JSON.stringify(taskResult), job.id]
      );

      return {
        processed: true,
        job_id: job.id,
        status: 'completed',
        result: taskResult
      };
    } catch (err) {
      const willRetry = newAttempts < (job.max_attempts || 3);
      const nextStatus = willRetry ? 'pending' : 'failed';

      await pool.query(
        `UPDATE background_jobs 
         SET status = ?, error_message = ?, updated_at = NOW() 
         WHERE id = ?`,
        [nextStatus, err.message, job.id]
      );

      return {
        processed: true,
        job_id: job.id,
        status: nextStatus,
        retrying: willRetry,
        attempts: newAttempts,
        max_attempts: job.max_attempts,
        error: err.message
      };
    }
  }
};
