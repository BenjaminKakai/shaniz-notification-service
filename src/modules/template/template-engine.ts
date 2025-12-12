import { templateRepository } from '../../repositories/template-repository';
import { Logger } from '../../config/logger';
import { NotificationType, ChannelType } from '@prisma/client';
import { RenderedMessage, ChannelContent } from '../../types';
import { interpolateTemplate, validateVariables } from '../../utils/template-helpers';
import { TemplateError } from '../../exceptions';

export class TemplateEngine {
  private logger: Logger;

  constructor() {
    this.logger = new Logger({ module: 'TemplateEngine' });
  }

  async renderForChannels(
    type: NotificationType,
    channels: ChannelType[],
    variables: Record<string, unknown>,
    language: string = 'en'
  ): Promise<RenderedMessage[]> {
    try {
      const template = await templateRepository.findByTypeAndLanguage(type, language);

      if (!template) {
        throw new TemplateError(`Template not found for type: ${type}, language: ${language}`);
      }

      const messages: RenderedMessage[] = [];

      for (const channel of channels) {
        const content = await this.renderChannel(template, channel, variables);
        if (content) {
          messages.push({ channel, content });
        }
      }

      return messages;
    } catch (error) {
      this.logger.error('Failed to render templates', {
        error: error instanceof Error ? error.message : 'Unknown error',
        type,
        channels,
      });
      throw error;
    }
  }

  private async renderChannel(
    template: {
      smsTemplate: string | null;
      emailSubject: string | null;
      emailTemplate: string | null;
      pushTitle: string | null;
      pushBody: string | null;
      inAppTitle: string | null;
      inAppBody: string | null;
      webhookPayload: unknown;
      variables: unknown;
    },
    channel: ChannelType,
    variables: Record<string, unknown>
  ): Promise<ChannelContent | null> {
    switch (channel) {
      case ChannelType.SMS:
        return this.renderSMS(template, variables);
      case ChannelType.EMAIL:
        return this.renderEmail(template, variables);
      case ChannelType.PUSH:
        return this.renderPush(template, variables);
      case ChannelType.IN_APP:
        return this.renderInApp(template, variables);
      case ChannelType.WEBHOOK:
        return this.renderWebhook(template, variables);
      default:
        this.logger.warn('Unknown channel type', { channel });
        return null;
    }
  }

  private renderSMS(
    template: { smsTemplate: string | null; variables: unknown },
    variables: Record<string, unknown>
  ): ChannelContent | null {
    if (!template.smsTemplate) {
      return null;
    }

    const validation = validateVariables(template.smsTemplate, variables);
    if (!validation.valid) {
      throw new TemplateError(`Missing SMS template variables: ${validation.missing.join(', ')}`);
    }

    return {
      sms: {
        body: interpolateTemplate(template.smsTemplate, variables),
      },
    };
  }

  private renderEmail(
    template: { emailSubject: string | null; emailTemplate: string | null },
    variables: Record<string, unknown>
  ): ChannelContent | null {
    if (!template.emailSubject || !template.emailTemplate) {
      return null;
    }

    const subjectValidation = validateVariables(template.emailSubject, variables);
    const bodyValidation = validateVariables(template.emailTemplate, variables);

    if (!subjectValidation.valid || !bodyValidation.valid) {
      const missing = [...subjectValidation.missing, ...bodyValidation.missing];
      throw new TemplateError(`Missing email template variables: ${missing.join(', ')}`);
    }

    return {
      email: {
        subject: interpolateTemplate(template.emailSubject, variables),
        body: interpolateTemplate(template.emailTemplate, variables),
        from: 'notifications@wasaacity.com',
        html: interpolateTemplate(template.emailTemplate, variables),
      },
    };
  }

  private renderPush(
    template: { pushTitle: string | null; pushBody: string | null },
    variables: Record<string, unknown>
  ): ChannelContent | null {
    if (!template.pushTitle || !template.pushBody) {
      return null;
    }

    const titleValidation = validateVariables(template.pushTitle, variables);
    const bodyValidation = validateVariables(template.pushBody, variables);

    if (!titleValidation.valid || !bodyValidation.valid) {
      const missing = [...titleValidation.missing, ...bodyValidation.missing];
      throw new TemplateError(`Missing push template variables: ${missing.join(', ')}`);
    }

    return {
      push: {
        title: interpolateTemplate(template.pushTitle, variables),
        body: interpolateTemplate(template.pushBody, variables),
        data: variables,
      },
    };
  }

  private renderInApp(
    template: { inAppTitle: string | null; inAppBody: string | null },
    variables: Record<string, unknown>
  ): ChannelContent | null {
    if (!template.inAppTitle || !template.inAppBody) {
      return null;
    }

    const titleValidation = validateVariables(template.inAppTitle, variables);
    const bodyValidation = validateVariables(template.inAppBody, variables);

    if (!titleValidation.valid || !bodyValidation.valid) {
      const missing = [...titleValidation.missing, ...bodyValidation.missing];
      throw new TemplateError(`Missing in-app template variables: ${missing.join(', ')}`);
    }

    return {
      inApp: {
        title: interpolateTemplate(template.inAppTitle, variables),
        body: interpolateTemplate(template.inAppBody, variables),
        data: variables,
      },
    };
  }

  private renderWebhook(
    template: { webhookPayload: unknown },
    variables: Record<string, unknown>
  ): ChannelContent | null {
    if (!template.webhookPayload) {
      return null;
    }

    const payload = JSON.parse(JSON.stringify(template.webhookPayload));
    const interpolated = this.interpolateObject(payload, variables);

    return {
      webhook: {
        url: String(variables.webhookUrl || ''),
        method: 'POST',
        body: interpolated as Record<string, unknown>,
      },
    };
  }

  private interpolateObject(obj: unknown, variables: Record<string, unknown>): unknown {
    if (typeof obj === 'string') {
      return interpolateTemplate(obj, variables);
    }

    if (Array.isArray(obj)) {
      return obj.map((item) => this.interpolateObject(item, variables));
    }

    if (obj !== null && typeof obj === 'object') {
      const result: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.interpolateObject(value, variables);
      }
      return result;
    }

    return obj;
  }
}

export const templateEngine = new TemplateEngine();
