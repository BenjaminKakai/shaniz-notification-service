import { IEmailProvider } from '../interfaces/email-provider.interface';
import { SendGridEmailProvider } from '../email/sendgrid.provider';
import { BrevoEmailProvider } from '../email/brevo.provider';
import { MailgunEmailProvider } from '../email/mailgun.provider';
import { config } from '../../config/env';
import { logger } from '../../config/logger';

export class EmailProviderFactory {
  private static instance: IEmailProvider | null = null;

  static getProvider(): IEmailProvider {
    if (this.instance) {
      return this.instance;
    }

    const providerName = config.EMAIL_PROVIDER.toLowerCase();

    switch (providerName) {
      case 'sendgrid':
        this.instance = new SendGridEmailProvider({
          apiKey: config.EMAIL_PROVIDER_API_KEY,
          fromEmail: config.EMAIL_FROM,
          fromName: config.EMAIL_FROM_NAME,
          timeout: config.PROVIDER_TIMEOUT_MS,
        });
        break;

      case 'brevo':
        this.instance = new BrevoEmailProvider({
          apiKey: config.BREVO_API_KEY,
          fromEmail: config.BREVO_FROM_EMAIL || config.EMAIL_FROM,
          fromName: config.EMAIL_FROM_NAME,
          timeout: config.PROVIDER_TIMEOUT_MS,
        });
        break;

      case 'mailgun':
        this.instance = new MailgunEmailProvider({
          apiKey: config.MAILGUN_API_KEY,
          domain: config.MAILGUN_DOMAIN,
          fromEmail: config.MAILGUN_FROM_EMAIL || config.EMAIL_FROM,
          fromName: config.EMAIL_FROM_NAME,
          baseUrl: config.MAILGUN_BASE_URL,
          timeout: config.PROVIDER_TIMEOUT_MS,
        });
        break;

      default:
        logger.error('Unknown email provider', { provider: providerName });
        throw new Error(`Unsupported email provider: ${providerName}`);
    }

    if (!this.instance.validateConfig()) {
      logger.error('Invalid email provider configuration', { provider: providerName });
      throw new Error(`Invalid configuration for email provider: ${providerName}`);
    }

    logger.info('Email provider initialized', { provider: this.instance.name });
    return this.instance;
  }

  static resetInstance(): void {
    this.instance = null;
  }
}
