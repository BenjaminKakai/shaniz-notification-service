import moment from 'moment-timezone';
import crypto from 'crypto';
import { Request } from 'express';

export class Helpers {
  /**
   * Extract IP address from request
   */
  static extractIPAddress(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string) ||
      (req.headers['x-real-ip'] as string) ||
      req.socket.remoteAddress ||
      '127.0.0.1'
    );
  }

  /**
   * Extract user agent from request
   */
  static extractUserAgent(req: Request): string {
    return req.headers['user-agent'] || 'Unknown';
  }

  /**
   * Sanitize email address
   */
  static sanitizeEmail(email: string): string {
    return email.toLowerCase().trim();
  }

  /**
   * Mask email for privacy
   */
  static maskEmail(email: string): string {
    const parts = email.split('@');
    if (parts.length !== 2) {
      return email;
    }

    const [localPart, domain] = parts;
    if (!localPart || !domain) {
      return email;
    }

    if (localPart.length <= 2) {
      return `${localPart[0]}***@${domain}`;
    }
    return `${localPart.substring(0, 2)}***@${domain}`;
  }

  /**
   * Parse user agent string
   */
  static parseUserAgent(userAgent: string): {
    device_browser?: string;
    device_os?: string;
    device_type?: string;
  } {
    const result: any = {};

    // Browser detection
    if (userAgent.includes('Chrome')) result.device_browser = 'Chrome';
    else if (userAgent.includes('Firefox')) result.device_browser = 'Firefox';
    else if (userAgent.includes('Safari')) result.device_browser = 'Safari';
    else if (userAgent.includes('Edge')) result.device_browser = 'Edge';

    // OS detection
    if (userAgent.includes('Windows')) result.device_os = 'Windows';
    else if (userAgent.includes('Mac')) result.device_os = 'macOS';
    else if (userAgent.includes('Linux')) result.device_os = 'Linux';
    else if (userAgent.includes('Android')) result.device_os = 'Android';
    else if (userAgent.includes('iOS')) result.device_os = 'iOS';

    // Device detection
    if (userAgent.includes('Mobile')) result.device_type = 'Mobile';
    else if (userAgent.includes('Tablet')) result.device_type = 'Tablet';
    else result.device_type = 'Desktop';

    return result;
  }

  /**
   * Generate device ID from user agent and IP
   */
  static generateDeviceId(userAgent: string, ip: string): string {
    return crypto.createHash('sha256').update(`${userAgent}:${ip}`).digest('hex');
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Format duration from milliseconds
   */
  static formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  }

  /**
   * Sleep for specified milliseconds
   */
  static sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Calculate days until birthday
   * @param dob - Date of birth
   * @param timezone - User's timezone
   * @returns Number of days until next birthday
   */
  static getDaysUntilBirthday(dob: Date | string, timezone: string = 'UTC'): number {
    const today = moment().tz(timezone).startOf('day');

    // Extract MM-DD in UTC to avoid shifting due to time component
    const birthMonthDay = moment.utc(dob).format('MM-DD');
    const birthday = moment
      .tz(`${today.year()}-${birthMonthDay}`, 'YYYY-MM-DD', timezone)
      .startOf('day');

    // If birthday already passed this year, calculate for next year
    let daysUntil = birthday.diff(today, 'days');
    if (daysUntil < 0) {
      const nextBirthday = birthday.add(1, 'year');
      daysUntil = nextBirthday.diff(today, 'days');
    }

    return daysUntil;
  }

  /**
   * Check if today is user's birthday
   */
  static isBirthday(dob: Date | string, timezone: string = 'UTC'): boolean {
    return this.getDaysUntilBirthday(dob, timezone) === 0;
  }

  /**
   * Truncate text to specified length
   */
  static truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) {
      return text;
    }
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Format phone number
   */
  static formatPhoneNumber(phone: string): string {
    // Remove all non-numeric characters
    const cleaned = phone.replace(/\D/g, '');
    return cleaned;
  }

  /**
   * Generate random string
   */
  static generateRandomString(length: number = 32): string {
    return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length);
  }

  /**
   * Deep clone object
   */
  static deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Check if object is empty
   */
  static isEmpty(obj: any): boolean {
    if (obj == null) return true;
    if (Array.isArray(obj) || typeof obj === 'string') return obj.length === 0;
    return Object.keys(obj).length === 0;
  }

  /**
   * Retry function with exponential backoff
   */
  static async retry<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    delayMs: number = 1000
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        if (attempt < maxAttempts) {
          await this.sleep(delayMs * Math.pow(2, attempt - 1));
        }
      }
    }

    throw lastError;
  }
}
