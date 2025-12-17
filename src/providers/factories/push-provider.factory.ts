import { IPushProvider } from '../interfaces/push-provider.interface';
import { FirebasePushProvider } from '../push/firebase-push.provider';
import config from '../../config/env';
import { logger } from '../../config/logger';

export class PushProviderFactory {
  private static instance: IPushProvider | null = null;

  static getProvider(): IPushProvider {
    if (this.instance) {
      return this.instance;
    }

    const providerName = config.PUSH_PROVIDER?.toLowerCase() || 'firebase';

    logger.info('Initializing push provider', { provider: providerName });

    switch (providerName) {
      case 'firebase':
      case 'fcm':
        this.instance = new FirebasePushProvider({
          serverKey: config.PUSH_PROVIDER_SERVER_KEY || '',
          senderId: config.PUSH_PROVIDER_SENDER_ID,
          timeout: 10000,
          retryAttempts: 2,
        });
        break;

      default:
        throw new Error(`Unsupported push provider: ${providerName}`);
    }

    if (!this.instance.validateConfig()) {
      throw new Error(`Invalid configuration for push provider: ${providerName}`);
    }

    logger.info('Push provider initialized successfully', { provider: providerName });

    return this.instance;
  }

  static resetProvider(): void {
    this.instance = null;
  }
}
