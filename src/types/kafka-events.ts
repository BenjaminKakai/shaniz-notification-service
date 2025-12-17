export enum KafkaEventType {
  // Authentication & Security
  SMS_OTP = 'SMS_OTP',
  SMS_RESET_PIN = 'SMS_RESET_PIN',
  EMAIL_OTP = 'EMAIL_OTP',
  PUSH_OTP = 'PUSH_OTP',
  SET_PASSWORD_LINK = 'SET_PASSWORD_LINK',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',

  // Push Notifications
  PUSH_NOTIFICATION = 'PUSH_NOTIFICATION',

  // Social
  FRIEND_REQUEST = 'FRIEND_REQUEST',
  FRIEND_REQUEST_ACCEPTED = 'FRIEND_REQUEST_ACCEPTED',
  UPCOMING_BIRTHDAYS = 'UPCOMING_BIRTHDAYS',

  // Chat
  CHAT_NOTIFICATION = 'CHAT_NOTIFICATION',

  // Transactions
  WALLET_NOTIFICATION = 'WALLET_NOTIFICATION',
  ESCROW_NOTIFICATION = 'ESCROW_NOTIFICATION',
  DONATION_RECEIVED = 'DONATION_RECEIVED',
  DONATION_SENT = 'DONATION_SENT',

  // System
  SYSTEM_NOTIFICATIONS = 'SYSTEM_NOTIFICATIONS',
  TICKET_ASSIGNMENT_NOTIFICATION = 'TICKET_ASSIGNMENT_NOTIFICATION',

  // Campaigns
  APPROVE_CAMPAIGN = 'APPROVE_CAMPAIGN',
  CAMPAIGN_APPROVED = 'CAMPAIGN_APPROVED',
  CAMPAIGN_REJECTED = 'CAMPAIGN_REJECTED',

  // Call Events
  INCOMING_CALL_ALERT = 'INCOMING_CALL_ALERT',
  CALL_MISSED_NOTIFICATION = 'CALL_MISSED_NOTIFICATION',

  // Moderation
  MODERATION_NOTIFICATION = 'MODERATION_NOTIFICATION',

  // Feeds & Events
  FEEDS_NOTIFICATION = 'FEEDS_NOTIFICATION',
  EVENT_NOTIFICATIONS = 'EVENT_NOTIFICATIONS',
  PROFILE_NOTIFICATIONS = 'PROFILE_NOTIFICATIONS',

  // Other
  INVITE_NOTIFICATION = 'INVITE_NOTIFICATION',
  REMINDER = 'REMINDER',
  WITHDRAWAL_VERIFICATION = 'WITHDRAWAL_VERIFICATION',
}

export interface KafkaEventPayload {
  event: KafkaEventType;
  data: {
    user_id?: string;
    user_email?: string;
    user_phone?: string;
    template_code?: string;
    payload: Record<string, any>;
    priority?: 'critical' | 'high' | 'medium' | 'low';
    origin_service?: string;
    type?: string;
    entity_id?: string;
    entity_type?: string;
    [key: string]: any;
  };
  jobId?: string;
}

export interface BirthdayNotificationData {
  users: Array<{
    id: string;
    username?: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    dob: Date | string;
    profile_picture?: string;
    avatar?: {
      url?: string;
    };
    preferences?: {
      default_timezone?: string;
    };
    devices?: Array<{
      fcm_token?: string;
    }>;
    contacts?: Array<{
      contact_id: string;
      user_details?: {
        email?: string;
        phone?: string;
        devices: Array<{
          fcm_token?: string;
        }>;
      };
    }>;
  }>;
}
