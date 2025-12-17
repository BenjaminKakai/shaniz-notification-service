import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';
import { ValidationError } from '../exceptions';

export class TemplateController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { search } = req.query;

      const where: any = {
        isActive: true,
        ...(search && {
          OR: [
            { name: { contains: search as string, mode: 'insensitive' } },
            { smsTemplate: { contains: search as string, mode: 'insensitive' } },
            { emailTemplate: { contains: search as string, mode: 'insensitive' } },
          ],
        }),
      };

      const templates = await prisma.template.findMany({
        where,
        orderBy: { createdAt: 'desc' },
      });

      res.status(200).json({
        success: true,
        data: templates,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      const template = await prisma.template.findUnique({
        where: { id },
      });

      if (!template) {
        res.status(404).json({
          success: false,
          error: 'Template not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: template,
      });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const {
        name,
        type,
        smsTemplate,
        emailSubject,
        emailTemplate,
        pushTitle,
        pushBody,
        inAppTitle,
        inAppBody,
        webhookPayload,
        language = 'en',
        variables,
      } = req.body;

      if (!name || !type) {
        throw new ValidationError('Name and type are required');
      }

      const template = await prisma.template.create({
        data: {
          name,
          type,
          smsTemplate,
          emailSubject,
          emailTemplate,
          pushTitle,
          pushBody,
          inAppTitle,
          inAppBody,
          webhookPayload,
          language,
          variables,
        },
      });

      res.status(201).json({
        success: true,
        data: template,
        message: 'Template created successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const template = await prisma.template.update({
        where: { id },
        data: updateData,
      });

      res.status(200).json({
        success: true,
        data: template,
        message: 'Template updated successfully',
      });
    } catch (error) {
      if ((error as any).code === 'P2025') {
        res.status(404).json({
          success: false,
          error: 'Template not found',
        });
        return;
      }
      next(error);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;

      // Soft delete by setting isActive to false
      await prisma.template.update({
        where: { id },
        data: { isActive: false },
      });

      res.status(200).json({
        success: true,
        message: 'Template deleted successfully',
      });
    } catch (error) {
      if ((error as any).code === 'P2025') {
        res.status(404).json({
          success: false,
          error: 'Template not found',
        });
        return;
      }
      next(error);
    }
  }
}

export const templateController = new TemplateController();
