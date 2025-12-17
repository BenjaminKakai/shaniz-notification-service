import { Logger } from '../../config/logger';
import { notificationService } from '../../services/notification-service';
import { birthdayNotificationService } from '../../services/birthday-notification.service';
import { KafkaEventPayload, KafkaEventType } from '../../types/kafka-events';
import { NotificationType, NotificationPriority, ChannelType } from '@prisma/client';

export class KafkaEventProcessor {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'KafkaEventProcessor' });
  }

  async processEvent(payload: KafkaEventPayload): Promise<void> {
    const { event, data } = payload;

    if (!event || !data) {
      this.logger.error('Invalid event payload', { payload });
      return;
    }

    try {
      const processor = this.getEventProcessor(event);
      if (processor) {
        await processor(data);
        this.logger.info('Event processed successfully', { event });
      } else {
        this.logger.warn('No processor found for event', { event });
      }
    } catch (error) {
      this.logger.error('Failed to process event', {
        event,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  private getEventProcessor(event: KafkaEventType): ((data: any) => Promise<void>) | null {
    const processors: Record<KafkaEventType, (data: any) => Promise<void>> = {
      // Authentication & Security
      [KafkaEventType.SMS_OTP]: this.processSmsOtp.bind(this),
      [KafkaEventType.SMS_RESET_PIN]: this.processSmsResetPin.bind(this),
      [KafkaEventType.EMAIL_OTP]: this.processEmailOtp.bind(this),
      [KafkaEventType.PUSH_OTP]: this.processPushOtp.bind(this),
      [KafkaEventType.SET_PASSWORD_LINK]: this.processSetPasswordLink.bind(this),
      [KafkaEventType.ACCOUNT_LOCKED]: this.processAccountLocked.bind(this),

      // Push Notifications
      [KafkaEventType.PUSH_NOTIFICATION]: this.processPushNotification.bind(this),

      // Social
      [KafkaEventType.FRIEND_REQUEST]: this.processFriendRequest.bind(this),
      [KafkaEventType.FRIEND_REQUEST_ACCEPTED]: this.processFriendRequestAccepted.bind(this),
      [KafkaEventType.UPCOMING_BIRTHDAYS]: this.processUpcomingBirthdays.bind(this),

      // Chat
      [KafkaEventType.CHAT_NOTIFICATION]: this.processChatNotification.bind(this),

      // Transactions
      [KafkaEventType.WALLET_NOTIFICATION]: this.processWalletNotification.bind(this),
      [KafkaEventType.ESCROW_NOTIFICATION]: this.processEscrowNotification.bind(this),
      [KafkaEventType.DONATION_RECEIVED]: this.processDonationReceived.bind(this),
      [KafkaEventType.DONATION_SENT]: this.processDonationSent.bind(this),

      // System
      [KafkaEventType.SYSTEM_NOTIFICATIONS]: this.processSystemNotification.bind(this),
      [KafkaEventType.TICKET_ASSIGNMENT_NOTIFICATION]: this.processTicketAssignment.bind(this),

      // Campaigns
      [KafkaEventType.APPROVE_CAMPAIGN]: this.processApproveCampaign.bind(this),
      [KafkaEventType.CAMPAIGN_APPROVED]: this.processCampaignApproved.bind(this),
      [KafkaEventType.CAMPAIGN_REJECTED]: this.processCampaignRejected.bind(this),

      // Call Events
      [KafkaEventType.INCOMING_CALL_ALERT]: this.processIncomingCallAlert.bind(this),
      [KafkaEventType.CALL_MISSED_NOTIFICATION]: this.processCallMissed.bind(this),

      // Moderation
      [KafkaEventType.MODERATION_NOTIFICATION]: this.processModerationNotification.bind(this),

      // Feeds & Events
      [KafkaEventType.FEEDS_NOTIFICATION]: this.processFeedsNotification.bind(this),
      [KafkaEventType.EVENT_NOTIFICATIONS]: this.processEventNotification.bind(this),
      [KafkaEventType.PROFILE_NOTIFICATIONS]: this.processProfileNotification.bind(this),

      // Other
      [KafkaEventType.INVITE_NOTIFICATION]: this.processInviteNotification.bind(this),
      [KafkaEventType.REMINDER]: this.processReminder.bind(this),
      [KafkaEventType.WITHDRAWAL_VERIFICATION]: this.processWithdrawalVerification.bind(this),
    };

    return processors[event] || null;
  }

  // Authentication & Security processors
  private async processSmsOtp(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SECURITY,
      userId: data.user_id,
      priority: NotificationPriority.CRITICAL,
      payload: {
        ...data.payload,
        // Include phone from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.SMS],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  private async processSmsResetPin(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SECURITY,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include phone from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.SMS],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  private async processEmailOtp(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SECURITY,
      userId: data.user_id,
      priority: NotificationPriority.CRITICAL,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  private async processPushOtp(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SECURITY,
      userId: data.user_id,
      priority: NotificationPriority.CRITICAL,
      payload: data.payload,
      channels: [ChannelType.PUSH],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  private async processSetPasswordLink(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SECURITY,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  private async processAccountLocked(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.CRITICAL,
      payload: {
        ...data.payload,
        // Include phone and email from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.SMS, ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'auth-service' },
    });
  }

  // Push Notifications
  private async processPushNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: data.type || NotificationType.ALERT,
      userId: data.user_id,
      priority: this.mapPriority(data.priority),
      payload: data.payload,
      channels: [ChannelType.PUSH],
      metadata: { origin_service: data.origin_service },
    });
  }

  // Social processors
  private async processFriendRequest(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'contact-service' },
    });
  }

  private async processFriendRequestAccepted(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'contact-service' },
    });
  }

  private async processUpcomingBirthdays(data: any): Promise<void> {
    await birthdayNotificationService.processBirthdayNotifications(data);
  }

  // Chat
  private async processChatNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH],
      metadata: { origin_service: data.origin_service || 'chat-service', type: 'chat' },
    });
  }

  // Transaction processors
  private async processWalletNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.TRANSACTION,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'wallet-service' },
    });
  }

  private async processEscrowNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.TRANSACTION,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'escrow-service' },
    });
  }

  private async processDonationReceived(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.TRANSACTION,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.PUSH, ChannelType.IN_APP, ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'donation-service' },
    });
  }

  private async processDonationSent(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.TRANSACTION,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'donation-service' },
    });
  }

  // System processors
  private async processSystemNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ANNOUNCEMENT,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'system', scope: 'system' },
    });
  }

  private async processTicketAssignment(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL, ChannelType.PUSH],
      metadata: { origin_service: data.origin_service || 'support-service' },
    });
  }

  // Campaign processors
  private async processApproveCampaign(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'campaign-service', scope: 'system' },
    });
  }

  private async processCampaignApproved(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.PUSH, ChannelType.IN_APP, ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'campaign-service', type: 'campaign' },
    });
  }

  private async processCampaignRejected(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.PUSH, ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service || 'campaign-service', type: 'campaign' },
    });
  }

  // Call processors
  private async processIncomingCallAlert(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.CRITICAL,
      payload: data.payload,
      channels: [ChannelType.PUSH],
      metadata: { origin_service: data.origin_service || 'call-service', type: 'call_alert' },
    });
  }

  private async processCallMissed(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'call-service', type: 'missed_call' },
    });
  }

  // Moderation processor
  private async processModerationNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include email from data level if not in payload
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL, ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'moderation-service', scope: 'system', type: 'moderation' },
    });
  }

  // Feeds & Events processors
  private async processFeedsNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.LOW,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'feeds-service', type: 'feeds' },
    });
  }

  private async processEventNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'event-service', type: 'event' },
    });
  }

  private async processProfileNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.LOW,
      payload: data.payload,
      channels: [ChannelType.PUSH, ChannelType.IN_APP],
      metadata: { origin_service: data.origin_service || 'profile-service', type: 'profile' },
    });
  }

  // Other processors
  private async processInviteNotification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.SOCIAL,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include phone and email from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL, ChannelType.SMS],
      metadata: { origin_service: data.origin_service },
    });
  }

  private async processReminder(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.ALERT,
      userId: data.user_id,
      priority: NotificationPriority.MEDIUM,
      payload: {
        ...data.payload,
        // Include phone and email from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.PUSH, ChannelType.EMAIL],
      metadata: { origin_service: data.origin_service },
    });
  }

  private async processWithdrawalVerification(data: any): Promise<void> {
    await notificationService.createNotification({
      type: NotificationType.TRANSACTION,
      userId: data.user_id,
      priority: NotificationPriority.HIGH,
      payload: {
        ...data.payload,
        // Include phone and email from data level if not in payload
        phone: data.payload?.phone || data.user_phone,
        email: data.payload?.email || data.user_email,
      },
      channels: [ChannelType.EMAIL, ChannelType.SMS],
      metadata: { origin_service: data.origin_service || 'wallet-service' },
    });
  }

  private mapPriority(priority?: string): NotificationPriority {
    switch (priority?.toLowerCase()) {
      case 'critical':
        return NotificationPriority.CRITICAL;
      case 'high':
        return NotificationPriority.HIGH;
      case 'medium':
        return NotificationPriority.MEDIUM;
      case 'low':
        return NotificationPriority.LOW;
      default:
        return NotificationPriority.MEDIUM;
    }
  }
}

export const kafkaEventProcessor = new KafkaEventProcessor();
