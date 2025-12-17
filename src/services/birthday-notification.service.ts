import moment from 'moment-timezone';
import { prisma } from '../config/database';
import { Logger } from '../config/logger';
import { notificationService } from './notification-service';
import { Helpers } from '../utils/helpers';
import { BirthdayNotificationData } from '../types/kafka-events';
import { NotificationType, NotificationPriority, ChannelType } from '@prisma/client';

export class BirthdayNotificationService {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'BirthdayNotificationService' });
  }

  async processBirthdayNotifications(data: BirthdayNotificationData): Promise<void> {
    try {
      const { users } = data;

      if (!users || users.length === 0) {
        this.logger.warn('No users provided for birthday notifications');
        return;
      }

      this.logger.info(`Processing birthday notifications for ${users.length} users`);

      for (const user of users) {
        await this.processUserBirthday(user);
      }

      this.logger.info(`Completed birthday notifications for ${users.length} users`);
    } catch (error) {
      this.logger.error('Failed to process birthday notifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private async processUserBirthday(user: BirthdayNotificationData['users'][0]): Promise<void> {
    try {
      const timezone = user.preferences?.default_timezone || 'UTC';
      const daysUntilBirthday = Helpers.getDaysUntilBirthday(user.dob, timezone);
      const username = user.username || `${user.first_name} ${user.last_name}`;
      const birthday = moment.utc(user.dob).format('MMMM Do');

      // Determine message type and priority
      const { wisheeTemplateCode, wisherTemplateCode, priority, wisheePayload, wisherPayload } =
        this.getBirthdayMessageDetails(daysUntilBirthday, username, birthday);

      // 1. Send notification to the birthday person (wishee)
      await this.sendWisheeNotification(user, wisheeTemplateCode, wisheePayload, priority, daysUntilBirthday);

      // 2. Send notifications to contacts (wishers)
      if (user.contacts && user.contacts.length > 0) {
        await this.sendWisherNotifications(
          user,
          wisherTemplateCode,
          wisherPayload,
          priority,
          daysUntilBirthday
        );
      }
    } catch (error) {
      this.logger.error('Failed to process user birthday', {
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private getBirthdayMessageDetails(daysUntil: number, username: string, birthday: string) {
    if (daysUntil === 0) {
      return {
        wisheeTemplateCode: 'WISHEE_BIRTHDAY_WISH',
        wisherTemplateCode: 'WISHER_BIRTHDAY_WISH',
        priority: NotificationPriority.HIGH,
        wisheePayload: { name: username },
        wisherPayload: { name: username },
      };
    } else if (daysUntil === 1) {
      return {
        wisheeTemplateCode: 'WISHEE_TOMORROW_BIRTHDAY_REMINDER',
        wisherTemplateCode: 'WISHER_TOMORROW_BIRTHDAY_REMINDER',
        priority: NotificationPriority.MEDIUM,
        wisheePayload: { name: username },
        wisherPayload: { name: username },
      };
    } else {
      return {
        wisheeTemplateCode: 'WISHEE_UPCOMING_BIRTHDAY_REMINDER',
        wisherTemplateCode: 'WISHER_UPCOMING_BIRTHDAY_REMINDER',
        priority: NotificationPriority.LOW,
        wisheePayload: { name: username, date: birthday, days: daysUntil.toString() },
        wisherPayload: { name: username, date: birthday, days: daysUntil.toString() },
      };
    }
  }

  private async sendWisheeNotification(
    user: BirthdayNotificationData['users'][0],
    templateCode: string,
    payload: Record<string, any>,
    priority: NotificationPriority,
    daysUntil: number
  ): Promise<void> {
    try {
      // Find template by name (since we're using template names in seed)
      const template = await prisma.template.findFirst({
        where: { name: this.getTemplateName(templateCode) },
      });

      const channels: ChannelType[] = [ChannelType.IN_APP];

      // Add push notification if user has devices
      const fcmTokens = user.devices?.flatMap((device) => device.fcm_token).filter((token) => token);
      if (fcmTokens && fcmTokens.length > 0) {
        channels.push(ChannelType.PUSH);
      }

      await notificationService.createNotification({
        type: NotificationType.SOCIAL,
        userId: user.id,
        priority,
        payload: {
          ...payload,
          title: daysUntil === 0 ? 'Happy Birthday! 🎂' : 'Birthday Reminder 🎈',
          imageUrl: user.profile_picture || user.avatar?.url,
        },
        channels,
        templateId: template?.id,
        metadata: {
          origin_service: 'contact-service',
          type: 'birthday',
          entity_id: user.id,
          entity_type: 'USER',
        },
      });

      this.logger.info('Wishee notification sent', { userId: user.id, daysUntil });
    } catch (error) {
      this.logger.error('Failed to send wishee notification', {
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private async sendWisherNotifications(
    user: BirthdayNotificationData['users'][0],
    templateCode: string,
    payload: Record<string, any>,
    priority: NotificationPriority,
    daysUntil: number
  ): Promise<void> {
    try {
      // Find template by name
      const template = await prisma.template.findFirst({
        where: { name: this.getTemplateName(templateCode) },
      });

      const notifications = [];

      for (const contact of user.contacts || []) {
        if (!contact.user_details) continue;

        const channels: ChannelType[] = [ChannelType.IN_APP];

        // Add push notification if contact has devices
        const fcmTokens = contact.user_details.devices
          ?.flatMap((device) => device.fcm_token)
          .filter((token) => token);

        if (fcmTokens && fcmTokens.length > 0) {
          channels.push(ChannelType.PUSH);
        }

        notifications.push(
          notificationService.createNotification({
            type: NotificationType.SOCIAL,
            userId: contact.contact_id,
            priority,
            payload: {
              ...payload,
              title: daysUntil === 0 ? 'Happy Birthday! 🎂' : 'Birthday Reminder 🎁',
              imageUrl: user.profile_picture || user.avatar?.url,
            },
            channels,
            templateId: template?.id,
            metadata: {
              origin_service: 'contact-service',
              type: 'birthday',
              entity_id: user.id,
              entity_type: 'USER',
            },
          })
        );
      }

      await Promise.all(notifications);

      this.logger.info('Wisher notifications sent', {
        userId: user.id,
        contactCount: user.contacts?.length || 0,
        daysUntil,
      });
    } catch (error) {
      this.logger.error('Failed to send wisher notifications', {
        userId: user.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  private getTemplateName(templateCode: string): string {
    const templateMap: Record<string, string> = {
      WISHEE_BIRTHDAY_WISH: 'Wishee Birthday Wish',
      WISHER_BIRTHDAY_WISH: 'Wisher Birthday Wish',
      WISHEE_TOMORROW_BIRTHDAY_REMINDER: 'Wishee Tomorrow Birthday',
      WISHER_TOMORROW_BIRTHDAY_REMINDER: 'Wisher Tomorrow Birthday',
      WISHEE_UPCOMING_BIRTHDAY_REMINDER: 'Wishee Upcoming Birthday',
      WISHER_UPCOMING_BIRTHDAY_REMINDER: 'Wisher Upcoming Birthday',
    };

    return templateMap[templateCode] || templateCode;
  }

  /**
   * Fetch users with upcoming birthdays from contact service
   */
  async fetchUpcomingBirthdays(days: number = 7): Promise<BirthdayNotificationData> {
    try {
      const { config } = await import('../config/env');

      if (!config.CONTACT_SERVICE_URL) {
        this.logger.warn('CONTACT_SERVICE_URL not configured, skipping birthday fetch');
        return { users: [] };
      }

      this.logger.info(`Fetching users with birthdays in the next ${days} days from contact service`);

      const url = `${config.CONTACT_SERVICE_URL}/api/birthdays/upcoming?days=${days}`;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      // Add API key if available
      if (config.API_KEY) {
        headers['X-API-Key'] = config.API_KEY;
      }

      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      if (!response.ok) {
        throw new Error(`Contact service returned ${response.status}: ${response.statusText}`);
      }

      const data = (await response.json()) as any;

      // Handle different response formats
      const users = data.users || data.data || (Array.isArray(data) ? data : []);

      this.logger.info(`Fetched ${users.length} users with upcoming birthdays`);

      return { users };
    } catch (error) {
      this.logger.error('Failed to fetch upcoming birthdays', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return { users: [] };
    }
  }

  /**
   * Run birthday notification check
   * This should be called by a cron job
   */
  async runBirthdayCheck(): Promise<void> {
    try {
      this.logger.info('Running birthday check');

      // Fetch users with birthdays today, tomorrow, and upcoming (7 days)
      const birthdayData = await this.fetchUpcomingBirthdays(7);

      if (birthdayData.users.length > 0) {
        await this.processBirthdayNotifications(birthdayData);
      } else {
        this.logger.info('No upcoming birthdays found');
      }
    } catch (error) {
      this.logger.error('Birthday check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const birthdayNotificationService = new BirthdayNotificationService();
