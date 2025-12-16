import { Router } from 'express';
import { broadcastController } from '../controllers/broadcast.controller';
import { authMiddleware } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rate-limiter';

const router = Router();

// All broadcast routes require authentication
router.use(authMiddleware);
router.use(apiRateLimiter);

// Create broadcast
router.post('/', broadcastController.createBroadcast.bind(broadcastController));

// Get all broadcasts
router.get('/', broadcastController.getBroadcasts.bind(broadcastController));

// Get broadcast by ID
router.get('/:id', broadcastController.getBroadcastById.bind(broadcastController));

// Update broadcast
router.put('/:id', broadcastController.updateBroadcast.bind(broadcastController));

// Cancel broadcast
router.put('/:id/cancel', broadcastController.cancelBroadcast.bind(broadcastController));

// Reschedule broadcast
router.put('/:id/reschedule', broadcastController.rescheduleBroadcast.bind(broadcastController));

// Delete broadcast
router.delete('/:id', broadcastController.deleteBroadcast.bind(broadcastController));

export default router;
