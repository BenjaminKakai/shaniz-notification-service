import { Router } from 'express';
import { userPreferenceController } from '../controllers/user-preference.controller';
import { authMiddleware } from '../middleware/auth';

const router = Router();

// Create user preferences (no auth required for initial creation)
router.post('/:userId', userPreferenceController.createUserPreference.bind(userPreferenceController));

// All other routes require authentication
router.use(authMiddleware);

// Get user preferences
router.get('/:userId', userPreferenceController.getUserPreference.bind(userPreferenceController));

// Update user preferences
router.put('/:userId', userPreferenceController.updateUserPreference.bind(userPreferenceController));

// Delete user preferences
router.delete('/:userId', userPreferenceController.deleteUserPreference.bind(userPreferenceController));

export default router;
