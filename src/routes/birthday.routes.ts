import { Router } from 'express';
import { birthdayScheduler } from '../schedulers/birthday-scheduler';
import { Logger } from '../config/logger';

const router = Router();
const logger = new Logger({ module: 'BirthdayRoutes' });

/**
 * POST /api/birthday/trigger
 * Manually trigger birthday notification check (for testing)
 */
router.post('/trigger', async (_req, res) => {
  try {
    logger.info('Manual birthday notification trigger requested');

    await birthdayScheduler.runNow();

    res.status(200).json({
      success: true,
      message: 'Birthday notification check triggered successfully',
    });
  } catch (error) {
    logger.error('Failed to trigger birthday notifications', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      success: false,
      message: 'Failed to trigger birthday notifications',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/birthday/status
 * Get birthday scheduler status
 */
router.get('/status', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Birthday notification scheduler is running',
    schedule: 'Daily at 8:00 AM UTC',
  });
});

export default router;
