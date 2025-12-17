import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { IPushProvider, PushMessage, PushResponse, PushProviderConfig } from '../interfaces/push-provider.interface';

interface FirebaseConfig extends PushProviderConfig {
  serverKey: string;
  senderId?: string;
}

interface FirebasePayload {
  notification?: {
    title: string;
    body: string;
    image?: string;
    sound?: string;
    badge?: number;
    click_action?: string;
  };
  data?: Record<string, string>;
  priority?: string;
  android?: {
    notification?: {
      channel_id?: string;
      priority?: string;
      sound?: string;
      image?: string;
    };
  };
  apns?: {
    payload?: {
      aps?: {
        sound?: string;
        badge?: number;
        'mutable-content'?: number;
      };
    };
    fcm_options?: {
      image?: string;
    };
  };
}

interface FirebaseSingleMessage extends FirebasePayload {
  to: string;
}

interface FirebaseMulticastMessage extends FirebasePayload {
  registration_ids: string[];
}

interface FirebaseApiResponse {
  multicast_id?: number;
  success: number;
  failure: number;
  canonical_ids?: number;
  results?: Array<{
    message_id?: string;
    registration_id?: string;
    error?: string;
  }>;
  message_id?: string;
  error?: string;
}

export class FirebasePushProvider implements IPushProvider {
  readonly name = 'firebase';
  private config: FirebaseConfig;
  private readonly fcmUrl = 'https://fcm.googleapis.com/fcm/send';

  constructor(config: FirebaseConfig) {
    this.config = {
      timeout: 10000,
      retryAttempts: 2,
      ...config,
    };
  }

  validateConfig(): boolean {
    return !!(this.config.serverKey && this.config.serverKey.trim() !== '');
  }

  async sendPush(message: PushMessage): Promise<PushResponse> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'Invalid Firebase configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      const tokens = Array.isArray(message.to) ? message.to : [message.to];

      if (tokens.length === 0) {
        return {
          success: false,
          error: 'No FCM tokens provided',
          errorCode: 'INVALID_INPUT',
        };
      }

      logger.info('Sending push notification via Firebase', {
        tokenCount: tokens.length,
        provider: this.name,
      });

      // Build the FCM payload
      const payload: FirebasePayload = {
        notification: {
          title: message.title,
          body: message.body,
          ...(message.image && { image: message.image }),
          ...(message.sound && { sound: message.sound }),
          ...(message.badge && { badge: message.badge }),
          ...(message.clickAction && { click_action: message.clickAction }),
        },
        ...(message.data && { data: message.data }),
        priority: message.priority === 'high' ? 'high' : 'normal',
      };

      // Add Android-specific configuration
      if (message.channelId || message.priority === 'high' || message.image) {
        payload.android = {
          notification: {
            ...(message.channelId && { channel_id: message.channelId }),
            ...(message.priority === 'high' && { priority: 'high' }),
            ...(message.sound && { sound: message.sound }),
            ...(message.image && { image: message.image }),
          },
        };
      }

      // Add iOS-specific configuration (APNS)
      if (message.sound || message.badge || message.image) {
        payload.apns = {
          payload: {
            aps: {
              ...(message.sound && { sound: message.sound }),
              ...(message.badge && { badge: message.badge }),
              ...(message.image && { 'mutable-content': 1 }),
            },
          },
          ...(message.image && {
            fcm_options: { image: message.image },
          }),
        };
      }

      let fcmMessage: FirebaseSingleMessage | FirebaseMulticastMessage;
      if (tokens.length === 1) {
        fcmMessage = { ...payload, to: tokens[0]! }; // Safe because we checked length
      } else {
        fcmMessage = { ...payload, registration_ids: tokens };
      }

      const response = await axios.post<FirebaseApiResponse>(this.fcmUrl, fcmMessage, {
        timeout: this.config.timeout,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${this.config.serverKey}`,
        },
      });

      // Handle response
      if (response.data.failure > 0 && response.data.success === 0) {
        const firstError = response.data.results?.[0]?.error || 'Unknown error';
        logger.error('Firebase push notification failed', {
          error: firstError,
          failureCount: response.data.failure,
        });

        return {
          success: false,
          error: firstError,
          errorCode: 'PROVIDER_ERROR',
          failureCount: response.data.failure,
          successCount: response.data.success,
          providerResponse: response.data,
        };
      }

      logger.info('Firebase push notification sent successfully', {
        success: response.data.success,
        failure: response.data.failure,
        messageId: response.data.message_id || response.data.multicast_id,
      });

      return {
        success: true,
        messageId: String(response.data.message_id || response.data.multicast_id),
        successCount: response.data.success,
        failureCount: response.data.failure,
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('Firebase push notification error', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<FirebaseApiResponse>;
        return {
          success: false,
          error: axiosError.response?.data?.error || axiosError.message,
          errorCode: axiosError.code || 'NETWORK_ERROR',
          providerResponse: axiosError.response?.data,
        };
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        errorCode: 'UNKNOWN_ERROR',
      };
    }
  }
}
