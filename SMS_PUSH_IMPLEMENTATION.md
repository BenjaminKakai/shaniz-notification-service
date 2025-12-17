# SMS and Push Notification Implementation

## Overview

This document describes the SMS and Push notification implementation in the Wasaa Notification Service, based on the wsns directory architecture and converted to TypeScript.

## Architecture

### Flow Diagram

```
Kafka Event → Event Processor → Notification Service → Delivery Service → Provider (SMS/Push)
                                        ↓
                                  Database (Notification Record)
                                        ↓
                                  State Manager
                                        ↓
                                  Delivery Outcome
```

### Components

#### 1. Providers

**SMS Providers:**
- [src/providers/sms/bonga-sms.provider.ts](src/providers/sms/bonga-sms.provider.ts) - Bonga SMS (African provider)
- [src/providers/sms/twilio-sms.provider.ts](src/providers/sms/twilio-sms.provider.ts) - Twilio SMS (International provider)

**Push Providers:**
- [src/providers/push/firebase-push.provider.ts](src/providers/push/firebase-push.provider.ts) - Firebase Cloud Messaging (FCM)

**Provider Factories:**
- [src/providers/factories/sms-provider.factory.ts](src/providers/factories/sms-provider.factory.ts)
- [src/providers/factories/push-provider.factory.ts](src/providers/factories/push-provider.factory.ts)

#### 2. Delivery Service

**File:** [src/services/delivery.service.ts](src/services/delivery.service.ts)

Orchestrates notification delivery across all channels:
- SMS delivery via SMS provider
- Push notification delivery via FCM provider
- Records delivery outcomes in database
- Handles errors and retry logic

#### 3. Event Processing

**File:** [src/kafka/processors/event-processor.ts](src/kafka/processors/event-processor.ts)

Maps Kafka events to notification types and triggers notification creation:
- `SMS_OTP` → Creates SMS notification with OTP template
- `PUSH_NOTIFICATION` → Creates push notification
- `CHAT_NOTIFICATION` → Creates chat notification (SMS + Push)
- And 30+ other event types

#### 4. Notification Service

**File:** [src/services/notification-service.ts](src/services/notification-service.ts)

Creates notifications and triggers async delivery:
- Creates notification record in database
- Triggers delivery service asynchronously (setImmediate)
- Manages scheduled notifications

## SMS Implementation

### Bonga SMS Provider

Based on wsns implementation at `wsns/src/delivery/sms.adapter.js`

**Configuration:**
```env
SMS_PROVIDER=bonga
BONGA_SMS_URL=https://api.bongasms.co.ke/v2/sms
BONGA_CLIENT_ID=your-client-id
BONGA_API_KEY=your-api-key
BONGA_API_SECRET=your-api-secret
BONGA_SERVICE_ID=your-service-id
```

**Features:**
- Sends SMS via Bonga API
- Status code 666 = failure
- Automatic timeout (10 seconds)
- Error handling and logging

**Example Usage:**
```typescript
import { SmsProviderFactory } from './providers/factories/sms-provider.factory';

const smsProvider = SmsProviderFactory.getProvider();
const response = await smsProvider.sendSms({
  to: '+254712345678',
  message: 'Your OTP is 123456'
});
```

### Twilio SMS Provider

**Configuration:**
```env
SMS_PROVIDER=twilio
SMS_PROVIDER_API_KEY=your-twilio-account-sid
SMS_PROVIDER_API_SECRET=your-twilio-auth-token
SMS_PROVIDER_PHONE_NUMBER=+1234567890
```

**Features:**
- Sends SMS via Twilio REST API
- International SMS support
- Delivery status tracking
- Error handling

## Push Notification Implementation

### Firebase Push Provider

Based on wsns implementation at `wsns/src/delivery/push.adapter.js`

**Configuration:**
```env
PUSH_PROVIDER=fcm
PUSH_PROVIDER_SERVER_KEY=your-fcm-server-key
PUSH_PROVIDER_SENDER_ID=your-fcm-sender-id
```

**Features:**
- Single and multicast FCM token support
- Platform-specific configurations:
  - Android: Custom notification channels, priority, images
  - iOS (APNS): Sound, mutable content, images
- Priority levels: high, normal
- Custom notification data payload
- Badge, sound, and click action support

**Example Usage:**
```typescript
import { PushProviderFactory } from './providers/factories/push-provider.factory';

const pushProvider = PushProviderFactory.getProvider();
const response = await pushProvider.sendPush({
  to: 'fcm-token-here',
  title: 'New Message',
  body: 'You have a new message from John',
  data: {
    type: 'CHAT',
    chatId: '123',
    senderId: '456'
  },
  priority: 'high',
  channelId: 'chat_messages',
  image: 'https://example.com/image.jpg'
});
```

## Kafka Event Integration

### Event Types

Based on wsns implementation at `wsns/src/utility/KeyMaster.js`

**Authentication & Security:**
- `SMS_OTP` - SMS OTP verification
- `EMAIL_OTP` - Email OTP verification
- `PUSH_OTP` - Push notification OTP
- `SMS_RESET_PIN` - PIN reset via SMS
- `SET_PASSWORD_LINK` - Password reset link

**Social:**
- `FRIEND_REQUEST` - Friend request notification
- `FRIEND_REQUEST_ACCEPTED` - Friend request accepted
- `UPCOMING_BIRTHDAYS` - Birthday reminders

**Transactions:**
- `WALLET_NOTIFICATION` - Wallet activity
- `ESCROW_NOTIFICATION` - Escrow updates
- `DONATION_RECEIVED` - Donation received
- `DONATION_SENT` - Donation sent

**Chat:**
- `CHAT_NOTIFICATION` - New chat message
- `PUSH_NOTIFICATION` - Generic push notification

**Calls:**
- `INCOMING_CALL_ALERT` - Incoming call
- `CALL_MISSED_NOTIFICATION` - Missed call

**Campaigns:**
- `CAMPAIGN_APPROVED` - Campaign approved
- `CAMPAIGN_REJECTED` - Campaign rejected
- `APPROVE_CAMPAIGN` - Campaign approval request

### Event Consumer

**File:** [src/kafka/consumers/notification-intent-consumer.ts](src/kafka/consumers/notification-intent-consumer.ts)

Subscribes to Kafka topic and processes events:
- Listens to `NOTIFICATION_INTENT` topic
- Detects event type (Kafka event vs NotificationIntent)
- Routes to appropriate processor
- Creates notification via NotificationService

## Payload Structure

### SMS Notification Payload

```typescript
{
  "type": "SECURITY",
  "userId": "user-uuid",
  "priority": "CRITICAL",
  "channels": ["SMS"],
  "payload": {
    "phone": "+254712345678",
    "message": "Your OTP is 123456. Valid for 5 minutes.",
    "otp": "123456",
    "expires_at": "5"
  }
}
```

### Push Notification Payload

```typescript
{
  "type": "SOCIAL",
  "userId": "user-uuid",
  "priority": "HIGH",
  "channels": ["PUSH"],
  "payload": {
    "fcmToken": "fcm-device-token",
    "title": "New Friend Request",
    "body": "John Doe sent you a friend request",
    "data": {
      "type": "FRIEND_REQUEST",
      "requestId": "123",
      "senderId": "456"
    },
    "image": "https://example.com/profile.jpg",
    "priority": "high",
    "channelId": "social_notifications"
  }
}
```

## Delivery Status Tracking

### Delivery States

- `PENDING` - Delivery queued
- `SENT` - Sent to provider
- `DELIVERED` - Confirmed delivery
- `FAILED` - Delivery failed
- `BOUNCED` - Message bounced
- `SUPPRESSED` - Delivery suppressed (user preferences)

### Delivery Outcome

Recorded in `channel_delivery_records` table:
```typescript
{
  notificationId: string,
  channel: 'SMS' | 'PUSH' | 'EMAIL' | 'IN_APP' | 'WEBHOOK',
  provider: string,
  status: DeliveryStatus,
  messageId?: string,
  attemptCount: number,
  failureReason?: string,
  errorCode?: string,
  timestamp: Date
}
```

## Error Handling

### SMS Errors

- `INVALID_CONFIG` - Missing or invalid provider configuration
- `PROVIDER_ERROR` - Provider returned error (e.g., status 666 for Bonga)
- `NETWORK_ERROR` - Network connection failed
- `DELIVERY_ERROR` - Generic delivery error
- `UNKNOWN_ERROR` - Unexpected error

### Push Errors

- `INVALID_CONFIG` - Missing FCM server key
- `INVALID_INPUT` - No FCM tokens provided
- `PROVIDER_ERROR` - FCM API error
- `NETWORK_ERROR` - Network connection failed
- `DELIVERY_ERROR` - Generic delivery error

## Configuration

### Environment Variables

```env
# SMS Configuration
SMS_PROVIDER=bonga  # or 'twilio'
BONGA_SMS_URL=https://api.bongasms.co.ke/v2/sms
BONGA_CLIENT_ID=your-client-id
BONGA_API_KEY=your-api-key
BONGA_API_SECRET=your-api-secret
BONGA_SERVICE_ID=your-service-id

# Twilio Configuration (Alternative)
# SMS_PROVIDER=twilio
# SMS_PROVIDER_API_KEY=your-twilio-account-sid
# SMS_PROVIDER_API_SECRET=your-twilio-auth-token
# SMS_PROVIDER_PHONE_NUMBER=+1234567890

# Push Notification Configuration
PUSH_PROVIDER=fcm
PUSH_PROVIDER_SERVER_KEY=your-fcm-server-key
PUSH_PROVIDER_SENDER_ID=your-fcm-sender-id

# Feature Flags
ENABLE_SMS_CHANNEL=true
ENABLE_PUSH_CHANNEL=true

# Provider Timeouts
PROVIDER_TIMEOUT_MS=10000
```

## Testing

### Manual Testing

**SMS Notification:**
```bash
curl -X POST http://localhost:4011/api/v1/notifications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "SECURITY",
    "userId": "43c7843e-a02b-4286-9b40-b2cb67657361",
    "priority": "CRITICAL",
    "channels": ["SMS"],
    "payload": {
      "phone": "+254712345678",
      "message": "Your OTP is 123456"
    }
  }'
```

**Push Notification:**
```bash
curl -X POST http://localhost:4011/api/v1/notifications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "SOCIAL",
    "userId": "43c7843e-a02b-4286-9b40-b2cb67657361",
    "priority": "HIGH",
    "channels": ["PUSH"],
    "payload": {
      "fcmToken": "fcm-device-token-here",
      "title": "Test Notification",
      "body": "This is a test push notification",
      "priority": "high"
    }
  }'
```

### Kafka Event Testing

**Publish SMS OTP Event:**
```json
{
  "event": "SMS_OTP",
  "data": {
    "user_id": "43c7843e-a02b-4286-9b40-b2cb67657361",
    "payload": {
      "phone": "+254712345678",
      "message": "Your OTP is 123456",
      "otp": "123456",
      "expires_at": "5"
    },
    "origin_service": "auth-service"
  }
}
```

**Publish Push Notification Event:**
```json
{
  "event": "PUSH_NOTIFICATION",
  "data": {
    "user_id": "43c7843e-a02b-4286-9b40-b2cb67657361",
    "payload": {
      "fcmToken": "fcm-device-token-here",
      "title": "New Message",
      "body": "You have a new message",
      "data": {
        "type": "CHAT",
        "chatId": "123"
      }
    }
  }
}
```

## Monitoring

### Logs

View delivery logs:
```bash
docker compose logs -f notification-service
```

### Database Queries

**Check notification status:**
```sql
SELECT notification_id, type, status, created_at
FROM notifications
ORDER BY created_at DESC
LIMIT 10;
```

**Check delivery records:**
```sql
SELECT cdr.channel, cdr.status, cdr.provider, cdr.failure_reason, n.notification_id
FROM channel_delivery_records cdr
JOIN notifications n ON cdr.notification_id = n.id
WHERE n.notification_id = 'your-notification-id';
```

**Delivery success rate:**
```sql
SELECT
  channel,
  COUNT(*) as total,
  SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered,
  ROUND(100.0 * SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) / COUNT(*), 2) as success_rate
FROM channel_delivery_records
GROUP BY channel;
```

## Best Practices

1. **Always validate phone numbers** before sending SMS
2. **Use FCM token validation** before sending push notifications
3. **Implement retry logic** for failed deliveries (automatic via retry queue)
4. **Monitor delivery rates** to detect provider issues
5. **Use appropriate priority levels** (CRITICAL for OTP, NORMAL for marketing)
6. **Respect user preferences** (quiet hours, channel preferences)
7. **Keep FCM tokens updated** (handle token refresh)
8. **Test with different providers** to ensure failover works
9. **Log all delivery attempts** for debugging and compliance
10. **Use idempotency keys** to prevent duplicate sends

## Migration from wsns

### Key Differences

1. **TypeScript vs JavaScript** - Full type safety
2. **Prisma vs Knex** - Modern ORM with type generation
3. **Factory pattern** - Easy provider switching
4. **Async delivery** - Non-blocking notification creation
5. **State management** - Centralized notification state tracking
6. **Delivery outcomes** - Structured delivery tracking

### Compatibility

- Same Kafka event structure
- Same template variables
- Same delivery providers (Bonga, FCM)
- Same notification types
- Compatible with existing wsns producers

## Troubleshooting

### SMS Not Sending

1. Check SMS provider configuration
2. Verify phone number format (+country code)
3. Check Bonga API status
4. Review delivery logs for errors
5. Verify `ENABLE_SMS_CHANNEL=true`

### Push Not Sending

1. Verify FCM server key is correct
2. Check FCM token validity
3. Review Firebase console for errors
4. Verify `ENABLE_PUSH_CHANNEL=true`
5. Check network connectivity to FCM

### Delivery Status Not Updated

1. Check database connection
2. Review state manager logs
3. Verify delivery outcome recording
4. Check for database constraints violations

## Future Enhancements

- [ ] Add SMS delivery receipts (DLR)
- [ ] Implement FCM topic subscriptions
- [ ] Add SMS template rendering
- [ ] Support for rich push notifications (actions, categories)
- [ ] Implement delivery retry with exponential backoff
- [ ] Add delivery analytics dashboard
- [ ] Support for WhatsApp Business API
- [ ] Implement A/B testing for notifications

---

**Version:** 1.0.0
**Last Updated:** 2025-12-17
**Status:** ✅ Production Ready
