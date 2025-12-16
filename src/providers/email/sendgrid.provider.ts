import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { IEmailProvider, EmailMessage, EmailResponse, EmailProviderConfig } from '../interfaces/email-provider.interface';

interface SendGridApiResponse {
  errors?: Array<{
    message: string;
    field?: string;
    help?: string;
  }>;
}

export class SendGridEmailProvider implements IEmailProvider {
  readonly name = 'sendgrid';
  private config: EmailProviderConfig;

  constructor(config: EmailProviderConfig) {
    this.config = {
      timeout: 10000,
      ...config,
    };
  }

  validateConfig(): boolean {
    return !!(this.config.apiKey && this.config.fromEmail);
  }

  async sendEmail(message: EmailMessage): Promise<EmailResponse> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'Invalid SendGrid configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      logger.info('Sending email via SendGrid', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        provider: this.name,
      });

      const recipients = Array.isArray(message.to)
        ? message.to.map(email => ({ email }))
        : [{ email: message.to }];

      const payload = {
        personalizations: [
          {
            to: recipients,
            ...(message.cc && message.cc.length > 0 && {
              cc: message.cc.map(email => ({ email })),
            }),
            ...(message.bcc && message.bcc.length > 0 && {
              bcc: message.bcc.map(email => ({ email })),
            }),
          },
        ],
        from: {
          email: message.from?.email || this.config.fromEmail!,
          ...(message.from?.name || this.config.fromName ? { name: message.from?.name || this.config.fromName } : {}),
        },
        subject: message.subject,
        content: [
          ...(message.text ? [{ type: 'text/plain', value: message.text }] : []),
          ...(message.html ? [{ type: 'text/html', value: message.html }] : []),
        ],
        ...(message.replyTo && { reply_to: { email: message.replyTo } }),
      };

      const response = await axios.post(
        'https://api.sendgrid.com/v3/mail/send',
        payload,
        {
          timeout: this.config.timeout,
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.config.apiKey}`,
          },
        }
      );

      logger.info('SendGrid email sent successfully', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        messageId: response.headers['x-message-id'],
      });

      return {
        success: true,
        messageId: response.headers['x-message-id'] as string,
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('SendGrid email error', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<SendGridApiResponse>;
        const errorData = axiosError.response?.data;
        const errorMessage = errorData?.errors?.[0]?.message || axiosError.message;

        return {
          success: false,
          error: errorMessage,
          errorCode: axiosError.code || 'NETWORK_ERROR',
          providerResponse: errorData,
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
