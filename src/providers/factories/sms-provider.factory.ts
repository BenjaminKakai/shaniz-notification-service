import { ISmsProvider } from '../interfaces/sms-provider.interface';
import { TwilioSmsProvider } from '../sms/twilio-sms.provider';
import { BongaSmsProvider } from '../sms/bonga-sms.provider';
import { config } from '../../config/env';
import { logger } from '../../config/logger';

export class SmsProviderFactory {
  private static instance: ISmsProvider | null = null;

  static getProvider(): ISmsProvider {
    if (this.instance) {
      return this.instance;
    }

    const providerName = config.SMS_PROVIDER.toLowerCase();

    switch (providerName) {
      case 'twilio':
        this.instance = new TwilioSmsProvider({
          accountSid: config.SMS_PROVIDER_API_KEY,
          authToken: config.SMS_PROVIDER_API_SECRET,
          phoneNumber: config.SMS_PROVIDER_PHONE_NUMBER,
          timeout: config.PROVIDER_TIMEOUT_MS,
        });
        break;

      case 'bonga':
        this.instance = new BongaSmsProvider({
          apiUrl: config.BONGA_SMS_URL || '',
          clientId: config.BONGA_CLIENT_ID || '',
          apiKey: config.BONGA_API_KEY,
          apiSecret: config.BONGA_API_SECRET,
          serviceId: config.BONGA_SERVICE_ID,
          timeout: config.PROVIDER_TIMEOUT_MS,
        });
        break;

      default:
        logger.error('Unknown SMS provider', { provider: providerName });
        throw new Error(`Unsupported SMS provider: ${providerName}`);
    }

    if (!this.instance.validateConfig()) {
      logger.error('Invalid SMS provider configuration', { provider: providerName });
      throw new Error(`Invalid configuration for SMS provider: ${providerName}`);
    }

    logger.info('SMS provider initialized', { provider: this.instance.name });
    return this.instance;
  }

  static resetInstance(): void {
    this.instance = null;
  }
}
