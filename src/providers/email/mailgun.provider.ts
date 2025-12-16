import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { IEmailProvider, EmailMessage, EmailResponse, EmailProviderConfig } from '../interfaces/email-provider.interface';

interface MailgunConfig extends EmailProviderConfig {
  domain?: string;
  baseUrl?: string;
}

interface MailgunApiResponse {
  id?: string;
  message?: string;
}

export class MailgunEmailProvider implements IEmailProvider {
  readonly name = 'mailgun';
  private config: MailgunConfig;

  constructor(config: MailgunConfig) {
    this.config = {
      timeout: 10000,
      baseUrl: 'https://api.mailgun.net/v3',
      ...config,
    };
  }

  validateConfig(): boolean {
    return !!(this.config.apiKey && this.config.domain && this.config.fromEmail);
  }

  async sendEmail(message: EmailMessage): Promise<EmailResponse> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'Invalid Mailgun configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      logger.info('Sending email via Mailgun', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        provider: this.name,
      });

      const fromAddress = message.from
        ? `${message.from.name ? `${message.from.name} <${message.from.email}>` : message.from.email}`
        : `${this.config.fromName ? `${this.config.fromName} <${this.config.fromEmail}>` : this.config.fromEmail}`;

      const formData = new URLSearchParams();
      formData.append('from', fromAddress);
      formData.append('to', Array.isArray(message.to) ? message.to.join(',') : message.to);
      formData.append('subject', message.subject);

      if (message.text) {
        formData.append('text', message.text);
      }
      if (message.html) {
        formData.append('html', message.html);
      }
      if (message.cc && message.cc.length > 0) {
        formData.append('cc', message.cc.join(','));
      }
      if (message.bcc && message.bcc.length > 0) {
        formData.append('bcc', message.bcc.join(','));
      }
      if (message.replyTo) {
        formData.append('h:Reply-To', message.replyTo);
      }

      const auth = Buffer.from(`api:${this.config.apiKey}`).toString('base64');

      const response = await axios.post<MailgunApiResponse>(
        `${this.config.baseUrl}/${this.config.domain}/messages`,
        formData,
        {
          timeout: this.config.timeout,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`,
          },
        }
      );

      logger.info('Mailgun email sent successfully', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        messageId: response.data.id,
      });

      return {
        success: true,
        messageId: response.data.id,
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('Mailgun email error', {
        to: Array.isArray(message.to) ? message.to.join(', ') : message.to,
        subject: message.subject,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<MailgunApiResponse>;
        const errorData = axiosError.response?.data;

        return {
          success: false,
          error: errorData?.message || axiosError.message,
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
