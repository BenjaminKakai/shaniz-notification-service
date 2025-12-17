import * as cron from 'node-cron';
import { Logger } from '../config/logger';
import { birthdayNotificationService } from '../services/birthday-notification.service';

export class BirthdayScheduler {
  private logger: Logger;
  private cronJob: cron.ScheduledTask | null = null;

  constructor() {
    this.logger = new Logger({ module: 'BirthdayScheduler' });
  }

  /**
   * Start the birthday notification scheduler
   * Runs daily at 8:00 AM UTC
   */
  start(): void {
    if (this.cronJob) {
      this.logger.warn('Birthday scheduler already running');
      return;
    }

    // Run daily at 8:00 AM UTC
    // Cron format: minute hour day month weekday
    this.cronJob = cron.schedule('0 8 * * *', async () => {
      this.logger.info('Birthday notification cron job triggered');

      try {
        await birthdayNotificationService.runBirthdayCheck();
        this.logger.info('Birthday notification cron job completed successfully');
      } catch (error) {
        this.logger.error('Birthday notification cron job failed', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    });

    this.logger.info('Birthday scheduler started - runs daily at 8:00 AM UTC');
  }

  /**
   * Stop the birthday notification scheduler
   */
  stop(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
      this.logger.info('Birthday scheduler stopped');
    }
  }

  /**
   * Run the birthday check immediately (for testing)
   */
  async runNow(): Promise<void> {
    this.logger.info('Running birthday check manually');

    try {
      await birthdayNotificationService.runBirthdayCheck();
      this.logger.info('Manual birthday check completed successfully');
    } catch (error) {
      this.logger.error('Manual birthday check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }
}

export const birthdayScheduler = new BirthdayScheduler();
