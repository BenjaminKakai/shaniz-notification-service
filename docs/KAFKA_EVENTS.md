# Kafka Event Types and Processors

## Overview

The notification service processes various Kafka events from different services in the Wasaa ecosystem. All events are consumed from the notification intent topic and processed by the `KafkaEventProcessor`.

## Supported Event Types

### Authentication & Security

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `SMS_OTP` | SMS OTP verification | SMS | CRITICAL |
| `SMS_RESET_PIN` | SMS PIN reset | SMS | HIGH |
| `EMAIL_OTP` | Email OTP verification | EMAIL | CRITICAL |
| `PUSH_OTP` | Push OTP notification | PUSH | CRITICAL |
| `SET_PASSWORD_LINK` | Password reset link | EMAIL | HIGH |
| `ACCOUNT_LOCKED` | Account locked alert | SMS, EMAIL | CRITICAL |

### Social Notifications

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `FRIEND_REQUEST` | New friend request | PUSH, IN_APP | MEDIUM |
| `FRIEND_REQUEST_ACCEPTED` | Friend request accepted | PUSH, IN_APP | MEDIUM |
| `UPCOMING_BIRTHDAYS` | Birthday notifications | PUSH, IN_APP | VARIES |

### Chat

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `CHAT_NOTIFICATION` | New chat message | PUSH | MEDIUM |

### Transactions

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `WALLET_NOTIFICATION` | Wallet transaction | PUSH, IN_APP | HIGH |
| `ESCROW_NOTIFICATION` | Escrow transaction | PUSH, IN_APP | HIGH |
| `DONATION_RECEIVED` | Donation received | PUSH, IN_APP, EMAIL | MEDIUM |
| `DONATION_SENT` | Donation sent confirmation | PUSH, IN_APP | MEDIUM |
| `WITHDRAWAL_VERIFICATION` | Withdrawal verification | EMAIL, SMS | HIGH |

### System & Support

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `SYSTEM_NOTIFICATIONS` | System announcements | EMAIL | MEDIUM |
| `TICKET_ASSIGNMENT_NOTIFICATION` | Support ticket assigned | EMAIL, PUSH | HIGH |

### Campaigns

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `APPROVE_CAMPAIGN` | Campaign approval request | EMAIL | HIGH |
| `CAMPAIGN_APPROVED` | Campaign approved | PUSH, IN_APP, EMAIL | MEDIUM |
| `CAMPAIGN_REJECTED` | Campaign rejected | PUSH, EMAIL | MEDIUM |

### Call Events

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `INCOMING_CALL_ALERT` | Incoming call alert | PUSH | CRITICAL |
| `CALL_MISSED_NOTIFICATION` | Missed call notification | PUSH, IN_APP | MEDIUM |

### Moderation

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `MODERATION_NOTIFICATION` | Content moderation action | EMAIL, PUSH, IN_APP | HIGH |

### Feeds & Events

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `FEEDS_NOTIFICATION` | Feed activity | PUSH, IN_APP | LOW |
| `EVENT_NOTIFICATIONS` | Event updates | PUSH, IN_APP | MEDIUM |
| `PROFILE_NOTIFICATIONS` | Profile activity | PUSH, IN_APP | LOW |

### Other

| Event Type | Description | Channels | Priority |
|------------|-------------|----------|----------|
| `PUSH_NOTIFICATION` | Generic push notification | PUSH | VARIES |
| `INVITE_NOTIFICATION` | User invitation | EMAIL, SMS | MEDIUM |
| `REMINDER` | Generic reminder | PUSH, EMAIL | MEDIUM |

## Event Payload Structure

All Kafka events follow this structure:

```typescript
{
  "event": "EVENT_TYPE",
  "data": {
    "user_id": "string",           // Required
    "user_email": "string",         // Optional
    "user_phone": "string",         // Optional
    "template_code": "string",      // Optional
    "payload": {                    // Required - Template variables
      "name": "John Doe",
      "amount": "100.00",
      // ... other variables
    },
    "priority": "high",             // Optional: "critical" | "high" | "medium" | "low"
    "origin_service": "string",     // Optional - Service that triggered the event
    "type": "string",               // Optional - Additional type classification
    "entity_id": "string",          // Optional
    "entity_type": "string"         // Optional
  },
  "jobId": "string"                 // Optional - For tracking
}
```

## Examples

### SMS OTP Event

```json
{
  "event": "SMS_OTP",
  "data": {
    "user_id": "user-123",
    "user_phone": "+1234567890",
    "payload": {
      "otp": "123456",
      "expires_at": "5"
    },
    "priority": "critical",
    "origin_service": "auth-service"
  }
}
```

### Friend Request Event

```json
{
  "event": "FRIEND_REQUEST",
  "data": {
    "user_id": "user-456",
    "payload": {
      "name": "John Doe"
    },
    "priority": "medium",
    "origin_service": "contact-service"
  }
}
```

### Donation Received Event

```json
{
  "event": "DONATION_RECEIVED",
  "data": {
    "user_id": "user-789",
    "user_email": "user@example.com",
    "payload": {
      "amount": "50.00",
      "currency": "USD",
      "donor_name": "Jane Smith",
      "message": "Keep up the great work!"
    },
    "priority": "medium",
    "origin_service": "donation-service",
    "entity_id": "donation-123",
    "entity_type": "DONATION"
  }
}
```

## Processing Flow

1. **Event Reception**: Kafka consumer receives event from notification intent topic
2. **Event Detection**: Consumer checks if payload has `event` field
3. **Routing**: Event is routed to appropriate processor based on event type
4. **Processing**: Processor creates notification with appropriate:
   - Notification type (SECURITY, TRANSACTION, SOCIAL, etc.)
   - Priority level
   - Target channels
   - Payload data
5. **Delivery**: Notification service handles multi-channel delivery

## Adding New Event Types

To add a new event type:

1. **Add enum value** in `src/types/kafka-events.ts`:
   ```typescript
   export enum KafkaEventType {
     // ... existing types
     NEW_EVENT_TYPE = 'NEW_EVENT_TYPE',
   }
   ```

2. **Add processor method** in `src/kafka/processors/event-processor.ts`:
   ```typescript
   private async processNewEventType(data: any): Promise<void> {
     await notificationService.createNotification({
       type: NotificationType.ALERT,
       userId: data.user_id,
       priority: NotificationPriority.MEDIUM,
       payload: data.payload,
       channels: [ChannelType.PUSH],
       metadata: { origin_service: data.origin_service },
     });
   }
   ```

3. **Register processor** in the `getEventProcessor` method:
   ```typescript
   [KafkaEventType.NEW_EVENT_TYPE]: this.processNewEventType.bind(this),
   ```

4. **Create template** in `prisma/seed.ts` if needed

## Migration from Old Implementation

The old implementation used the `wsns/src/ingestion/streamManager.js` file with function mapping. All event types from the old implementation have been migrated to the new TypeScript-based processor system with improved type safety and error handling.

### Key Improvements

- **Type Safety**: Full TypeScript support with enum-based event types
- **Error Handling**: Comprehensive error logging and handling
- **Modularity**: Separate processor methods for each event type
- **Consistency**: Standardized notification creation across all event types
- **Extensibility**: Easy to add new event types and processors

## Testing

### Send Test Event

```bash
# Using Kafka CLI
kafka-console-producer --bootstrap-server localhost:9092 \
  --topic notification-intent \
  --property "parse.key=true" \
  --property "key.separator=:"

# Then enter:
test:{"event":"FRIEND_REQUEST","data":{"user_id":"user-123","payload":{"name":"John Doe"}}}
```

### Monitor Processing

Check logs for event processing:

```bash
tail -f logs/combined.log | grep "KafkaEventProcessor"
```

## Error Handling

- Invalid events are logged but don't crash the consumer
- Unknown event types are logged with a warning
- Failed processors log errors with full context
- Dead letter queue (DLQ) captures failed events after max retries

## Performance Considerations

- Processors run asynchronously
- Bulk operations are batched where possible
- Circuit breakers prevent cascade failures
- Rate limiting prevents overwhelming downstream services
