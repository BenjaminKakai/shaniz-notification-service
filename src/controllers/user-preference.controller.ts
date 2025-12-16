import { Request, Response, NextFunction } from 'express';
import { userPreferenceService } from '../services/user-preference.service';
import {
  createUserPreferenceSchema,
  updateUserPreferenceSchema,
} from '../validators/user-preference.validator';

export class UserPreferenceController {
  async createUserPreference(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      if (!userId) {
        return next(new Error('User ID is required'));
      }

      const validatedData = createUserPreferenceSchema.parse(req.body);

      const preference = await userPreferenceService.createUserPreference(userId, validatedData);

      res.status(201).json({
        message: 'User preference created successfully',
        preference,
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserPreference(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      if (!userId) {
        return next(new Error('User ID is required'));
      }

      const preference = await userPreferenceService.getUserPreference(userId);

      res.status(200).json({
        preference,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateUserPreference(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      if (!userId) {
        return next(new Error('User ID is required'));
      }

      const validatedData = updateUserPreferenceSchema.parse(req.body);

      const preference = await userPreferenceService.updateUserPreference(userId, validatedData);

      res.status(200).json({
        message: 'User preference updated successfully',
        preference,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteUserPreference(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.params;
      if (!userId) {
        return next(new Error('User ID is required'));
      }

      await userPreferenceService.deleteUserPreference(userId);

      res.status(200).json({
        message: 'User preference deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const userPreferenceController = new UserPreferenceController();
