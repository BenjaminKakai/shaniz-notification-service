import crypto from 'crypto';
import { logger } from '../config/logger';

class CryptoUtil {
  private readonly IV_LENGTH = 16;
  private readonly ALGORITHM = 'aes-256-cbc';
  private keys: { [version: string]: Buffer | null };
  private activeVersion: string;

  constructor() {
    this.keys = {
      v1: process.env.ENCRYPTION_KEY_V1
        ? Buffer.from(process.env.ENCRYPTION_KEY_V1, 'base64')
        : null,
      v2: process.env.ENCRYPTION_KEY_V2
        ? Buffer.from(process.env.ENCRYPTION_KEY_V2, 'base64')
        : null,
    };
    this.activeVersion = process.env.ACTIVE_KEY_VERSION || 'v1';
  }

  /**
   * Encrypts text using AES-256-CBC encryption
   * @param text - Plain text to encrypt
   * @returns Encrypted text in format: iv:encryptedData
   */
  encrypt(text: string): string {
    if (!text) {
      return text;
    }

    const key = this.keys[this.activeVersion];

    if (!key) {
      logger.error(`Active key version ${this.activeVersion} is not defined`);
      throw new Error(`Active key version ${this.activeVersion} is not defined`);
    }

    try {
      const iv = crypto.randomBytes(this.IV_LENGTH);
      const cipher = crypto.createCipheriv(this.ALGORITHM, key, iv);
      let encrypted = cipher.update(text, 'utf8', 'base64');
      encrypted += cipher.final('base64');
      return iv.toString('base64') + ':' + encrypted;
    } catch (error) {
      logger.error('Encryption failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Decrypts text that was encrypted with AES-256-CBC
   * @param encryptedText - Encrypted text in format: iv:encryptedData
   * @returns Decrypted plain text or null if decryption fails
   */
  decrypt(encryptedText: string): string | null {
    if (!encryptedText || !encryptedText.includes(':')) {
      return encryptedText;
    }

    try {
      const parts = encryptedText.split(':');
      if (parts.length !== 2) {
        return encryptedText;
      }

      const [ivStr, data] = parts;
      if (!ivStr || !data) {
        return encryptedText;
      }

      const key = this.keys[this.activeVersion];

      if (!key) {
        logger.error(`Decryption failed: Active key version ${this.activeVersion} is not defined`);
        return null;
      }

      const iv = Buffer.from(ivStr, 'base64');
      const decipher = crypto.createDecipheriv(this.ALGORITHM, key, iv);
      let decrypted = decipher.update(data, 'base64', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (error) {
      logger.error('Decryption failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    }
  }

  /**
   * Encrypts an object by converting it to JSON first
   * @param obj - Object to encrypt
   * @returns Encrypted string
   */
  encryptObject(obj: any): string {
    return this.encrypt(JSON.stringify(obj));
  }

  /**
   * Decrypts and parses JSON object
   * @param encryptedText - Encrypted JSON string
   * @returns Decrypted object or null
   */
  decryptObject<T = any>(encryptedText: string): T | null {
    const decrypted = this.decrypt(encryptedText);
    if (!decrypted) {
      return null;
    }

    try {
      return JSON.parse(decrypted) as T;
    } catch (error) {
      logger.error('Failed to parse decrypted JSON', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return null;
    }
  }

  /**
   * Generates a random encryption key
   * @returns Base64 encoded 32-byte key suitable for AES-256
   */
  static generateKey(): string {
    return crypto.randomBytes(32).toString('base64');
  }

  /**
   * Hashes text using SHA-256
   * @param text - Text to hash
   * @returns Hex encoded hash
   */
  hash(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  /**
   * Creates HMAC signature
   * @param text - Text to sign
   * @param secret - Secret key
   * @returns Hex encoded signature
   */
  sign(text: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(text).digest('hex');
  }

  /**
   * Verifies HMAC signature
   * @param text - Original text
   * @param signature - Signature to verify
   * @param secret - Secret key
   * @returns True if signature is valid
   */
  verify(text: string, signature: string, secret: string): boolean {
    const expectedSignature = this.sign(text, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }
}

export const cryptoUtil = new CryptoUtil();
