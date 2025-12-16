import { userPreferenceRepository } from '../repositories/user-preference-repository';
import { UserPreference } from '@prisma/client';
import { logger } from '../config/logger';
import {
  CreateUserPreferenceInput,
  UpdateUserPreferenceInput,
} from '../validators/user-preference.validator';

export class UserPreferenceService {
  async createUserPreference(
    userId: string,
    data?: CreateUserPreferenceInput
  ): Promise<UserPreference> {
    try {
      // Check if preference already exists
      const existing = await userPreferenceRepository.findByUserId(userId);
      if (existing) {
        return existing;
      }

      const preference = await userPreferenceRepository.create({
        userId,
        ...data,
      });

      logger.info('User preference created', { userId });
      return preference;
    } catch (error) {
      logger.error('Failed to create user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async getUserPreference(userId: string): Promise<UserPreference> {
    try {
      const preference = await userPreferenceRepository.findByUserId(userId);

      if (!preference) {
        // Auto-create preference if it doesn't exist
        return await this.createUserPreference(userId);
      }

      return preference;
    } catch (error) {
      logger.error('Failed to get user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async updateUserPreference(
    userId: string,
    data: UpdateUserPreferenceInput
  ): Promise<UserPreference> {
    try {
      // Validate quiet hours
      if (data.quietHoursEnabled) {
        if (!data.quietHoursStart || !data.quietHoursEnd) {
          throw new Error('Quiet hours start and end times are required when enabled');
        }
      }

      // Filter out null values for typePreferences
      const updateData: any = { ...data };
      if (updateData.typePreferences === null) {
        delete updateData.typePreferences;
      }

      const preference = await userPreferenceRepository.upsert(userId, updateData);

      logger.info('User preference updated', { userId });
      return preference;
    } catch (error) {
      logger.error('Failed to update user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async deleteUserPreference(userId: string): Promise<void> {
    try {
      await userPreferenceRepository.delete(userId);
      logger.info('User preference deleted', { userId });
    } catch (error) {
      logger.error('Failed to delete user preference', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async isChannelEnabled(userId: string, channel: string): Promise<boolean> {
    try {
      const preference = await this.getUserPreference(userId);

      switch (channel.toUpperCase()) {
        case 'SMS':
          return preference.smsEnabled;
        case 'EMAIL':
          return preference.emailEnabled;
        case 'PUSH':
          return preference.pushEnabled;
        case 'IN_APP':
          return preference.inAppEnabled;
        case 'WEBHOOK':
          return preference.webhookEnabled;
        default:
          return false;
      }
    } catch (error) {
      logger.error('Failed to check channel enabled status', {
        userId,
        channel,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }

  async isInQuietHours(userId: string): Promise<boolean> {
    try {
      const preference = await this.getUserPreference(userId);

      if (!preference.quietHoursEnabled || !preference.quietHoursStart || !preference.quietHoursEnd) {
        return false;
      }

      const now = new Date();
      const timezone = preference.quietHoursTimezone || 'UTC';

      // Get current time in user's timezone
      const currentTime = now.toLocaleTimeString('en-US', {
        timeZone: timezone,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      });

      const start = preference.quietHoursStart;
      const end = preference.quietHoursEnd;

      // Check if current time is within quiet hours
      if (start <= end) {
        return currentTime >= start && currentTime <= end;
      } else {
        // Handle cases where quiet hours span midnight
        return currentTime >= start || currentTime <= end;
      }
    } catch (error) {
      logger.error('Failed to check quiet hours', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }
}

export const userPreferenceService = new UserPreferenceService();
