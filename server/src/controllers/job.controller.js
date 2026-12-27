import { jobQueueService } from '../services/jobQueue.service.js';
import { validateJobEnqueuePayload } from '../validators/job.validator.js';

export const jobController = {
  /**
   * POST /api/v1/jobs/enqueue
   * Enqueue a new asynchronous task
   */
  async enqueue(req, res, next) {
    try {
      const userId = req.user.id;
      const validation = validateJobEnqueuePayload(req.body);

      if (!validation.isValid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Job enqueue validation failed.',
            details: validation.errors
          }
        });
      }

      const { job_type, payload, idempotency_key, max_attempts } = validation.clean;

      const result = await jobQueueService.enqueueJob({
        userId,
        jobType: job_type,
        payload,
        idempotencyKey: idempotency_key,
        maxAttempts: max_attempts
      });

      const statusCode = result.is_duplicate ? 200 : 201;
      return res.status(statusCode).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/jobs/:id/status
   * Check status and execution progress of a job
   */
  async getStatus(req, res, next) {
    try {
      const userId = req.user.id;
      const jobId = Number(req.params.id);

      if (!Number.isInteger(jobId) || jobId <= 0) {
        return res.status(400).json({
          error: {
            code: 'INVALID_ID',
            message: 'Job ID must be a positive integer.'
          }
        });
      }

      const job = await jobQueueService.getJobStatus(jobId, userId);
      return res.status(200).json({
        success: true,
        data: job
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * GET /api/v1/jobs/my-jobs
   * List authenticated user's jobs
   */
  async getMyJobs(req, res, next) {
    try {
      const userId = req.user.id;
      const { status, limit, page } = req.query;

      const result = await jobQueueService.getUserJobs(userId, { status, limit, page });
      return res.status(200).json({
        success: true,
        ...result
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * POST /api/v1/jobs/process-next
   * Trigger worker tick to process next job or specific job ID
   */
  async processNext(req, res, next) {
    try {
      const { job_id } = req.body;
      const result = await jobQueueService.processNextJob(job_id ? Number(job_id) : null);

      return res.status(200).json({
        success: true,
        data: result
      });
    } catch (err) {
      next(err);
    }
  }
};

