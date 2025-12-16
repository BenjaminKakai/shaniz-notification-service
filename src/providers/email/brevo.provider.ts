import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { IEmailProvider, EmailMessage, EmailResponse, EmailProviderConfig } from '../interfaces/email-provider.interface';

interface BrevoApiResponse {
  messageId?: string;
  message?: string;
  code?: string;
}

export class BrevoEmailProvider implements IEmailProvider {
  readonly name = 'brevo';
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
        error: 'Invalid Brevo configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      logger.info('Sending email via Brevo', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        provider: this.name,
      });

      const recipients = Array.isArray(message.to)
        ? message.to.map(email => ({ email }))
        : [{ email: message.to }];

      const payload = {
        sender: {
          email: message.from?.email || this.config.fromEmail!,
          ...(message.from?.name || this.config.fromName ? { name: message.from?.name || this.config.fromName } : {}),
        },
        to: recipients,
        ...(message.cc && message.cc.length > 0 && {
          cc: message.cc.map(email => ({ email })),
        }),
        ...(message.bcc && message.bcc.length > 0 && {
          bcc: message.bcc.map(email => ({ email })),
        }),
        subject: message.subject,
        ...(message.html && { htmlContent: message.html }),
        ...(message.text && { textContent: message.text }),
        ...(message.replyTo && { replyTo: { email: message.replyTo } }),
      };

      const response = await axios.post<BrevoApiResponse>(
        'https://api.brevo.com/v3/smtp/email',
        payload,
        {
          timeout: this.config.timeout,
          headers: {
            'Content-Type': 'application/json',
            'api-key': this.config.apiKey!,
          },
        }
      );

      logger.info('Brevo email sent successfully', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        messageId: response.data.messageId,
      });

      return {
        success: true,
        messageId: response.data.messageId,
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('Brevo email error', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<BrevoApiResponse>;
        const errorData = axiosError.response?.data;

        return {
          success: false,
          error: errorData?.message || axiosError.message,
          errorCode: errorData?.code || axiosError.code || 'NETWORK_ERROR',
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
