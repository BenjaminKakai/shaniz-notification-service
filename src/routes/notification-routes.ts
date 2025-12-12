import { Router } from 'express';
import { notificationController } from '../controllers/notification-controller';
import { authMiddleware } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rate-limiter';

const router = Router();

router.use(authMiddleware);
router.use(apiRateLimiter);

router.post('/', notificationController.create.bind(notificationController));

router.get('/me', notificationController.getUserNotifications.bind(notificationController));

router.get('/:id', notificationController.getById.bind(notificationController));

export default router;
