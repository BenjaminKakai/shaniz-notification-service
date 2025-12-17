export interface PushMessage {
  to: string | string[]; // FCM token(s)
  title: string;
  body: string;
  data?: Record<string, string>;
  image?: string;
  priority?: 'high' | 'normal';
  sound?: string;
  badge?: number;
  clickAction?: string;
  channelId?: string; // Android notification channel
}

export interface PushResponse {
  success: boolean;
  messageId?: string;
  failureCount?: number;
  successCount?: number;
  error?: string;
  errorCode?: string;
  providerResponse?: unknown;
}

export interface PushProviderConfig {
  timeout?: number;
  retryAttempts?: number;
}

export interface IPushProvider {
  readonly name: string;
  sendPush(message: PushMessage): Promise<PushResponse>;
  validateConfig(): boolean;
}
