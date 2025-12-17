import { Router } from 'express';
import { notificationController } from '../controllers/notification-controller';
import { authMiddleware } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rate-limiter';

const router = Router();

router.use(authMiddleware);
router.use(apiRateLimiter);

// Notification CRUD routes
router.post('/', notificationController.create.bind(notificationController));
router.get('/', notificationController.getAll.bind(notificationController));
router.get('/me', notificationController.getUserNotifications.bind(notificationController));
router.get('/:id', notificationController.getById.bind(notificationController));
router.delete('/:id', notificationController.delete.bind(notificationController));

// Delivery routes
router.get('/deliveries', notificationController.getDeliveries.bind(notificationController));
router.get('/deliveries/:id', notificationController.getDeliveryById.bind(notificationController));

export default router;
