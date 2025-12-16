import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { ISmsProvider, SmsMessage, SmsResponse, SmsProviderConfig } from '../interfaces/sms-provider.interface';

interface BongaSmsConfig extends SmsProviderConfig {
  apiUrl: string;
  clientId: string;
  serviceId?: string;
}

interface BongaApiResponse {
  status: number;
  message?: string;
  data?: unknown;
}

export class BongaSmsProvider implements ISmsProvider {
  readonly name = 'bonga';
  private config: BongaSmsConfig;

  constructor(config: BongaSmsConfig) {
    this.config = {
      timeout: 10000,
      ...config,
    };
  }

  validateConfig(): boolean {
    return !!(
      this.config.apiUrl &&
      this.config.clientId &&
      this.config.apiKey &&
      this.config.apiSecret
    );
  }

  async sendSms(message: SmsMessage): Promise<SmsResponse> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'Invalid Bonga SMS configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      logger.info('Sending SMS via Bonga', {
        to: message.to,
        provider: this.name,
      });

      const response = await axios.post<BongaApiResponse>(
        this.config.apiUrl,
        {
          apiClientID: this.config.clientId,
          key: this.config.apiKey,
          secret: this.config.apiSecret,
          txtMessage: message.message,
          MSISDN: message.to,
          ...(this.config.serviceId && { serviceID: this.config.serviceId }),
        },
        {
          timeout: this.config.timeout,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      // Bonga API returns status 666 for failures
      if (response.data.status === 666) {
        logger.error('Bonga SMS failed', {
          to: message.to,
          error: response.data.message || 'Unknown error',
          status: response.data.status,
        });

        return {
          success: false,
          error: response.data.message || 'SMS failed to send',
          errorCode: 'PROVIDER_ERROR',
          providerResponse: response.data,
        };
      }

      logger.info('Bonga SMS sent successfully', {
        to: message.to,
        status: response.data.status,
      });

      return {
        success: true,
        messageId: String(response.data.status),
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('Bonga SMS error', {
        to: message.to,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<BongaApiResponse>;
        return {
          success: false,
          error: axiosError.response?.data?.message || axiosError.message,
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
