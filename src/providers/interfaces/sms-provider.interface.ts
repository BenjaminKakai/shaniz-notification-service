export interface SmsProviderConfig {
  apiKey?: string;
  apiSecret?: string;
  senderId?: string;
  timeout?: number;
}

export interface SmsMessage {
  to: string;
  message: string;
  senderId?: string;
  metadata?: Record<string, unknown>;
}

export interface SmsResponse {
  success: boolean;
  messageId?: string;
  providerResponse?: unknown;
  error?: string;
  errorCode?: string;
}

export interface ISmsProvider {
  readonly name: string;
  sendSms(message: SmsMessage): Promise<SmsResponse>;
  validateConfig(): boolean;
}
