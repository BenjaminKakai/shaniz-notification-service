import { prisma } from '../config/database';
import { Template, NotificationType, Prisma } from '@prisma/client';
import { logger } from '../config/logger';

export class TemplateRepository {
  async create(data: Prisma.TemplateCreateInput): Promise<Template> {
    try {
      return await prisma.template.create({ data });
    } catch (error) {
      logger.error('Failed to create template', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findById(id: string): Promise<Template | null> {
    try {
      return await prisma.template.findUnique({
        where: { id },
      });
    } catch (error) {
      logger.error('Failed to find template by ID', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findByTypeAndLanguage(
    type: NotificationType,
    language: string = 'en'
  ): Promise<Template | null> {
    try {
      return await prisma.template.findFirst({
        where: {
          type,
          language,
          isActive: true,
        },
        orderBy: { version: 'desc' },
      });
    } catch (error) {
      logger.error('Failed to find template by type and language', {
        type,
        language,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async findAll(options: {
    type?: NotificationType;
    language?: string;
    isActive?: boolean;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ templates: Template[]; total: number }> {
    const { type, language, isActive, limit = 20, offset = 0 } = options;

    try {
      const where: Prisma.TemplateWhereInput = {
        ...(type && { type }),
        ...(language && { language }),
        ...(isActive !== undefined && { isActive }),
      };

      const [templates, total] = await Promise.all([
        prisma.template.findMany({
          where,
          orderBy: [{ type: 'asc' }, { version: 'desc' }],
          take: limit,
          skip: offset,
        }),
        prisma.template.count({ where }),
      ]);

      return { templates, total };
    } catch (error) {
      logger.error('Failed to find templates', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async update(id: string, data: Prisma.TemplateUpdateInput): Promise<Template> {
    try {
      return await prisma.template.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error('Failed to update template', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await prisma.template.delete({
        where: { id },
      });
    } catch (error) {
      logger.error('Failed to delete template', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  async deactivate(id: string): Promise<Template> {
    try {
      return await prisma.template.update({
        where: { id },
        data: { isActive: false },
      });
    } catch (error) {
      logger.error('Failed to deactivate template', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const templateRepository = new TemplateRepository();
