import { Router } from 'express';
import { templateController } from '../controllers/template-controller';
import { authMiddleware } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rate-limiter';

const router = Router();

router.use(authMiddleware);
router.use(apiRateLimiter);

// Template CRUD routes
router.get('/', templateController.getAll.bind(templateController));
router.get('/:id', templateController.getById.bind(templateController));
router.post('/', templateController.create.bind(templateController));
router.put('/:id', templateController.update.bind(templateController));
router.delete('/:id', templateController.delete.bind(templateController));

export default router;
