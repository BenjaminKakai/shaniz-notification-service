-- Manual Migration: Add New Notification Types and Medium Priority
-- Run this if Prisma migration fails or you need to run manually
--
-- Usage: psql $DATABASE_URL -f migrations/manual/001_add_notification_types.sql

-- Step 1: Add new notification types
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'SECURITY';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'ACCOUNT';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'TRANSACTION';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'SOCIAL';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'ALERT';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'ANNOUNCEMENT';

-- Step 2: Add MEDIUM priority (if not exists)
ALTER TYPE "NotificationPriority" ADD VALUE IF NOT EXISTS 'MEDIUM';

-- Note: PostgreSQL doesn't allow adding enum values in a transaction,
-- so these commands might need to be run separately if wrapped in BEGIN/COMMIT

-- Verification queries:
-- SELECT unnest(enum_range(NULL::\"NotificationType\"));
-- SELECT unnest(enum_range(NULL::\"NotificationPriority\"));
