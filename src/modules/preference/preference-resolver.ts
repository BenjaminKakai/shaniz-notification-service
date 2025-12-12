import { userPreferenceRepository } from '../../repositories/user-preference-repository';
import { Logger } from '../../config/logger';
import { ChannelType, NotificationType } from '@prisma/client';
import { UserPreference } from '../../types';
import { isInQuietHours } from '../../utils/date-helpers';

export class PreferenceResolver {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'PreferenceResolver' });
  }

  async resolvePreferences(userId: string): Promise<UserPreference> {
    try {
      const dbPreference = await userPreferenceRepository.findByUserId(userId);

      if (!dbPreference) {
        return this.getDefaultPreferences(userId);
      }

      return {
        userId: dbPreference.userId,
        channels: {
          sms: dbPreference.smsEnabled,
          email: dbPreference.emailEnabled,
          push: dbPreference.pushEnabled,
          inApp: dbPreference.inAppEnabled,
          webhook: dbPreference.webhookEnabled,
        },
        quietHours: dbPreference.quietHoursEnabled
          ? {
              enabled: true,
              start: dbPreference.quietHoursStart || '22:00',
              end: dbPreference.quietHoursEnd || '08:00',
              timezone: dbPreference.quietHoursTimezone || 'UTC',
            }
          : undefined,
        frequencyLimits: {
          maxPerHour: dbPreference.maxNotificationsPerHour,
          maxPerDay: dbPreference.maxNotificationsPerDay,
        },
        typePreferences: (dbPreference.typePreferences as Record<NotificationType, { sms: boolean; email: boolean; push: boolean; inApp: boolean; webhook: boolean }>) || {},
      };
    } catch (error) {
      this.logger.error('Failed to resolve preferences', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      return this.getDefaultPreferences(userId);
    }
  }

  async isChannelEnabled(
    userId: string,
    channel: ChannelType,
    notificationType?: NotificationType
  ): Promise<boolean> {
    const preferences = await this.resolvePreferences(userId);

    if (notificationType && preferences.typePreferences?.[notificationType]) {
      return preferences.typePreferences[notificationType][channel.toLowerCase() as keyof typeof preferences.channels];
    }

    return preferences.channels[channel.toLowerCase() as keyof typeof preferences.channels];
  }

  async filterEnabledChannels(
    userId: string,
    channels: ChannelType[],
    notificationType?: NotificationType
  ): Promise<ChannelType[]> {
    const enabledChannels: ChannelType[] = [];

    for (const channel of channels) {
      const isEnabled = await this.isChannelEnabled(userId, channel, notificationType);
      if (isEnabled) {
        enabledChannels.push(channel);
      }
    }

    return enabledChannels;
  }

  async shouldSuppressDueToQuietHours(userId: string): Promise<boolean> {
    try {
      const preferences = await this.resolvePreferences(userId);

      if (!preferences.quietHours?.enabled) {
        return false;
      }

      return isInQuietHours(
        new Date(),
        preferences.quietHours.start,
        preferences.quietHours.end,
        preferences.quietHours.timezone
      );
    } catch (error) {
      this.logger.error('Failed to check quiet hours', {
        error: error instanceof Error ? error.message : 'Unknown error',
        userId,
      });
      return false;
    }
  }

  private getDefaultPreferences(userId: string): UserPreference {
    return {
      userId,
      channels: {
        sms: true,
        email: true,
        push: true,
        inApp: true,
        webhook: false,
      },
      frequencyLimits: {
        maxPerHour: 100,
        maxPerDay: 500,
      },
    };
  }
}

export const preferenceResolver = new PreferenceResolver();
