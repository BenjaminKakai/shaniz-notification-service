export interface EmailProviderConfig {
  apiKey?: string;
  fromEmail?: string;
  fromName?: string;
  timeout?: number;
}

export interface EmailMessage {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: {
    email: string;
    name?: string;
  };
  replyTo?: string;
  cc?: string[];
  bcc?: string[];
  metadata?: Record<string, unknown>;
}

export interface EmailResponse {
  success: boolean;
  messageId?: string;
  providerResponse?: unknown;
  error?: string;
  errorCode?: string;
}

export interface IEmailProvider {
  readonly name: string;
  sendEmail(message: EmailMessage): Promise<EmailResponse>;
  validateConfig(): boolean;
}
