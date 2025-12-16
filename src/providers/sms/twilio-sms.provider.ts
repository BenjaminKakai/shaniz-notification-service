import axios, { AxiosError } from 'axios';
import { logger } from '../../config/logger';
import { ISmsProvider, SmsMessage, SmsResponse, SmsProviderConfig } from '../interfaces/sms-provider.interface';

interface TwilioSmsConfig extends SmsProviderConfig {
  accountSid?: string;
  authToken?: string;
  phoneNumber?: string;
}

interface TwilioApiResponse {
  sid?: string;
  status?: string;
  error_code?: string;
  error_message?: string;
  message?: string;
}

export class TwilioSmsProvider implements ISmsProvider {
  readonly name = 'twilio';
  private config: TwilioSmsConfig;

  constructor(config: TwilioSmsConfig) {
    this.config = {
      timeout: 10000,
      ...config,
    };
  }

  validateConfig(): boolean {
    return !!(
      this.config.accountSid &&
      this.config.authToken &&
      this.config.phoneNumber
    );
  }

  async sendSms(message: SmsMessage): Promise<SmsResponse> {
    if (!this.validateConfig()) {
      return {
        success: false,
        error: 'Invalid Twilio configuration',
        errorCode: 'INVALID_CONFIG',
      };
    }

    try {
      logger.info('Sending SMS via Twilio', {
        to: message.to,
        provider: this.name,
      });

      const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString('base64');

      const response = await axios.post<TwilioApiResponse>(
        `https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}/Messages.json`,
        new URLSearchParams({
          To: message.to,
          From: message.senderId || this.config.phoneNumber || '',
          Body: message.message,
        }),
        {
          timeout: this.config.timeout,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`,
          },
        }
      );

      logger.info('Twilio SMS sent successfully', {
        to: message.to,
        messageId: response.data.sid,
        status: response.data.status,
      });

      return {
        success: true,
        messageId: response.data.sid,
        providerResponse: response.data,
      };
    } catch (error) {
      logger.error('Twilio SMS error', {
        to: message.to,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<TwilioApiResponse>;
        const errorData = axiosError.response?.data;

        return {
          success: false,
          error: errorData?.error_message || errorData?.message || axiosError.message,
          errorCode: errorData?.error_code || axiosError.code || 'NETWORK_ERROR',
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
