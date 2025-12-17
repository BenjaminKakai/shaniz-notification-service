import { ChannelType, DeliveryStatus } from '@prisma/client';
import { SmsProviderFactory } from '../providers/factories/sms-provider.factory';
import { PushProviderFactory } from '../providers/factories/push-provider.factory';
import { stateManager } from '../modules/state/state-manager';
import { notificationRepository } from '../repositories/notification-repository';
import { templateEngine } from '../modules/template/template-engine';
import { Logger } from '../config/logger';
import { SmsMessage } from '../providers/interfaces/sms-provider.interface';
import { PushMessage } from '../providers/interfaces/push-provider.interface';
import config from '../config/env';
import axios from 'axios';

export class DeliveryService {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ service: 'DeliveryService' });
  }

  async deliverNotification(notificationId: string): Promise<void> {
    try {
      const notification = await notificationRepository.findByNotificationId(notificationId);
      if (!notification) {
        throw new Error(`Notification not found: ${notificationId}`);
      }

      this.logger.info('Starting notification delivery', {
        notificationId,
        channels: notification.channels,
      });

      const deliveryPromises = notification.channels.map((channel) =>
        this.deliverToChannel(notificationId, channel, notification.payload as Record<string, unknown>)
      );

      await Promise.allSettled(deliveryPromises);

      this.logger.info('Notification delivery completed', { notificationId });
    } catch (error) {
      this.logger.error('Failed to deliver notification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
      });
      throw error;
    }
  }

  private async deliverToChannel(
    notificationId: string,
    channel: ChannelType,
    payload: Record<string, unknown>
  ): Promise<void> {
    try {
      switch (channel) {
        case ChannelType.SMS:
          await this.sendSms(notificationId, payload);
          break;
        case ChannelType.PUSH:
          await this.sendPush(notificationId, payload);
          break;
        case ChannelType.EMAIL:
          this.logger.warn('Email delivery not yet implemented', { notificationId });
          break;
        case ChannelType.IN_APP:
          this.logger.warn('In-app delivery not yet implemented', { notificationId });
          break;
        case ChannelType.WEBHOOK:
          this.logger.warn('Webhook delivery not yet implemented', { notificationId });
          break;
        default:
          this.logger.warn('Unknown channel type', { notificationId, channel });
      }
    } catch (error) {
      this.logger.error('Failed to deliver to channel', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
        channel,
      });
      throw error;
    }
  }

  private async sendSms(notificationId: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const smsProvider = SmsProviderFactory.getProvider();

      // Get notification from database to get userId and type
      const notification = await notificationRepository.findByNotificationId(notificationId);
      if (!notification) {
        throw new Error('Notification not found');
      }

      // Check if phone number and message are already in payload (direct SMS)
      let phoneNumber = payload.phone || payload.phoneNumber || payload.to;
      let message = payload.message || payload.body || payload.smsBody;

      // If no phone number, fetch from user service
      if (!phoneNumber) {
        if (!notification.userId) {
          throw new Error('Cannot send SMS: no userId and no phone number in payload');
        }

        try {
          const userResponse = await axios.get(`${config.USER_SERVICE_URL}/users/${notification.userId}`, {
            headers: {
              'Content-Type': 'application/json',
              ...(config.API_KEY && { 'X-API-Key': config.API_KEY }),
            },
            timeout: 5000,
          });

          phoneNumber = userResponse.data.phone || userResponse.data.phoneNumber;

          if (!phoneNumber) {
            throw new Error('User has no phone number');
          }
        } catch (error) {
          this.logger.error('Failed to fetch user phone number', {
            userId: notification.userId,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw new Error('Failed to fetch user phone number');
        }
      }

      // If no message, render from template
      if (!message) {
        try {
          const messages = await templateEngine.renderForChannels(
            notification.type,
            [ChannelType.SMS],
            notification.payload as Record<string, unknown>
          );

          const smsMessage = messages.find((m) => m.channel === ChannelType.SMS);
          if (!smsMessage || !smsMessage.content.sms?.body) {
            throw new Error('No SMS template found or template has no body');
          }

          message = smsMessage.content.sms.body;
        } catch (error) {
          this.logger.error('Failed to render SMS template', {
            notificationId,
            type: notification.type,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
          throw new Error('Failed to render SMS template');
        }
      }

      if (!phoneNumber || !message) {
        throw new Error('Missing required SMS fields: phoneNumber and message');
      }

      this.logger.info('Sending SMS', {
        notificationId,
        provider: smsProvider.name,
        to: phoneNumber,
      });

      const smsMessage: SmsMessage = {
        to: String(phoneNumber),
        message: String(message),
      };

      const response = await smsProvider.sendSms(smsMessage);

      await stateManager.recordDeliveryOutcome({
        notificationId,
        channel: ChannelType.SMS,
        provider: smsProvider.name,
        status: response.success ? DeliveryStatus.DELIVERED : DeliveryStatus.FAILED,
        messageId: response.messageId,
        failureReason: response.error,
        errorCode: response.errorCode,
        attemptCount: 1,
        timestamp: new Date(),
      });

      if (response.success) {
        this.logger.info('SMS sent successfully', {
          notificationId,
          messageId: response.messageId,
        });
      } else {
        this.logger.error('SMS sending failed', {
          notificationId,
          error: response.error,
          errorCode: response.errorCode,
        });
      }
    } catch (error) {
      this.logger.error('SMS delivery error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
      });

      await stateManager.recordDeliveryOutcome({
        notificationId,
        channel: ChannelType.SMS,
        provider: 'unknown',
        status: DeliveryStatus.FAILED,
        failureReason: error instanceof Error ? error.message : 'Unknown error',
        errorCode: 'DELIVERY_ERROR',
        attemptCount: 1,
        timestamp: new Date(),
      });

      throw error;
    }
  }

  private async sendPush(notificationId: string, payload: Record<string, unknown>): Promise<void> {
    try {
      const pushProvider = PushProviderFactory.getProvider();

      const fcmToken = payload.fcmToken || payload.token || payload.to;
      const title = payload.title || payload.pushTitle;
      const body = payload.body || payload.pushBody || payload.message;

      if (!fcmToken || !title || !body) {
        throw new Error('Missing required push fields: fcmToken, title, and body');
      }

      this.logger.info('Sending push notification', {
        notificationId,
        provider: pushProvider.name,
      });

      const pushMessage: PushMessage = {
        to: Array.isArray(fcmToken) ? fcmToken : String(fcmToken),
        title: String(title),
        body: String(body),
        data: payload.data as Record<string, string>,
        image: payload.image as string | undefined,
        priority: (payload.priority as 'high' | 'normal') || 'high',
        sound: payload.sound as string | undefined,
        badge: payload.badge as number | undefined,
        clickAction: payload.clickAction as string | undefined,
        channelId: payload.channelId as string | undefined,
      };

      const response = await pushProvider.sendPush(pushMessage);

      await stateManager.recordDeliveryOutcome({
        notificationId,
        channel: ChannelType.PUSH,
        provider: pushProvider.name,
        status: response.success ? DeliveryStatus.DELIVERED : DeliveryStatus.FAILED,
        messageId: response.messageId,
        failureReason: response.error,
        errorCode: response.errorCode,
        attemptCount: 1,
        timestamp: new Date(),
      });

      if (response.success) {
        this.logger.info('Push notification sent successfully', {
          notificationId,
          messageId: response.messageId,
          successCount: response.successCount,
          failureCount: response.failureCount,
        });
      } else {
        this.logger.error('Push notification sending failed', {
          notificationId,
          error: response.error,
          errorCode: response.errorCode,
        });
      }
    } catch (error) {
      this.logger.error('Push notification delivery error', {
        error: error instanceof Error ? error.message : 'Unknown error',
        notificationId,
      });

      await stateManager.recordDeliveryOutcome({
        notificationId,
        channel: ChannelType.PUSH,
        provider: 'unknown',
        status: DeliveryStatus.FAILED,
        failureReason: error instanceof Error ? error.message : 'Unknown error',
        errorCode: 'DELIVERY_ERROR',
        attemptCount: 1,
        timestamp: new Date(),
      });

      throw error;
    }
  }
}

export const deliveryService = new DeliveryService();
