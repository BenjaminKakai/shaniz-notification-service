import { Router } from 'express';
import { cacheController } from '../controllers/cache.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// All cache routes require authentication
router.use(authMiddleware);

// Reset cache
router.post('/reset', cacheController.resetCache.bind(cacheController));

// Get cache stats
router.get('/stats', cacheController.getCacheStats.bind(cacheController));

export default router;
