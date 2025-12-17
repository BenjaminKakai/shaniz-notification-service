# Testing Guide - Birthday Notifications & Kafka Events

## Prerequisites

- Service running on `http://localhost:4011`
- Database migrated and seeded
- Contact service accessible (optional for some tests)

## Quick Test Commands

### 1. Health Check

```bash
curl http://localhost:4011/api/health/status
```

**Expected:** `200 OK` with service health status

### 2. List All Endpoints

```bash
curl http://localhost:4011/
```

**Expected:** JSON with all available endpoints including `/api/v1/birthday`

## Birthday Notification Tests

### Test 1: Check Scheduler Status

```bash
curl http://localhost:4011/api/v1/birthday/status
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Birthday notification scheduler is running",
  "schedule": "Daily at 8:00 AM UTC"
}
```

### Test 2: Manual Birthday Trigger (Without Contact Service)

```bash
curl -X POST http://localhost:4011/api/v1/birthday/trigger \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Birthday notification check triggered successfully"
}
```

**Check Logs:**
```bash
tail -f logs/combined.log | grep "BirthdayNotificationService"
```

You should see:
- "Running birthday check"
- "Fetching users with birthdays in the next 7 days from contact service"
- Either successful fetch or "CONTACT_SERVICE_URL not configured" warning

### Test 3: Test with Mock Kafka Event

If you have Kafka enabled, send a test birthday event:

**Create test file `birthday-event.json`:**
```json
{
  "event": "UPCOMING_BIRTHDAYS",
  "data": {
    "users": [
      {
        "id": "test-user-123",
        "username": "john_test",
        "first_name": "John",
        "last_name": "Test",
        "email": "john.test@example.com",
        "phone": "+1234567890",
        "dob": "1990-12-17",
        "profile_picture": "https://example.com/photo.jpg",
        "preferences": {
          "default_timezone": "UTC"
        },
        "devices": [
          {
            "fcm_token": "test-fcm-token-123"
          }
        ],
        "contacts": [
          {
            "contact_id": "contact-user-456",
            "user_details": {
              "email": "contact@example.com",
              "devices": [
                {
                  "fcm_token": "contact-fcm-token-456"
                }
              ]
            }
          }
        ]
      }
    ]
  }
}
```

**Send via Kafka:**
```bash
cat birthday-event.json | kafka-console-producer \
  --bootstrap-server 138.68.190.213:9092 \
  --topic notification.intent.v1
```

**Check Logs:**
```bash
tail -f logs/combined.log | grep "birthday"
```

## Kafka Event Processor Tests

### Test All Event Types

Create a test script `test-kafka-events.sh`:

```bash
#!/bin/bash

KAFKA_BROKER="138.68.190.213:9092"
TOPIC="notification.intent.v1"

# Test SMS OTP
echo '{"event":"SMS_OTP","data":{"user_id":"user-123","user_phone":"+1234567890","payload":{"otp":"123456","expires_at":"5"},"priority":"critical"}}' | \
  kafka-console-producer --bootstrap-server $KAFKA_BROKER --topic $TOPIC

# Test Friend Request
echo '{"event":"FRIEND_REQUEST","data":{"user_id":"user-456","payload":{"name":"John Doe"},"priority":"medium"}}' | \
  kafka-console-producer --bootstrap-server $KAFKA_BROKER --topic $TOPIC

# Test Donation Received
echo '{"event":"DONATION_RECEIVED","data":{"user_id":"user-789","user_email":"user@example.com","payload":{"amount":"50.00","currency":"USD","donor_name":"Jane Smith","message":"Great work!"},"priority":"medium"}}' | \
  kafka-console-producer --bootstrap-server $KAFKA_BROKER --topic $TOPIC

# Test Campaign Approved
echo '{"event":"CAMPAIGN_APPROVED","data":{"user_id":"user-101","payload":{"campaign_name":"My Campaign"},"priority":"medium"}}' | \
  kafka-console-producer --bootstrap-server $KAFKA_BROKER --topic $TOPIC

echo "Test events sent. Check logs for processing confirmation."
```

**Run the script:**
```bash
chmod +x test-kafka-events.sh
./test-kafka-events.sh
```

**Monitor Processing:**
```bash
tail -f logs/combined.log | grep "KafkaEventProcessor"
```

### Verify Event Processing

Check that each event:
1. Is detected as a Kafka event
2. Routes to the correct processor
3. Creates a notification in the database
4. Logs successful processing

**Query Database:**
```sql
SELECT
  id,
  type,
  priority,
  status,
  "userId",
  created_at
FROM notifications
ORDER BY created_at DESC
LIMIT 10;
```

## Unit Tests (To Be Implemented)

### Birthday Service Tests

Create `src/services/__tests__/birthday-notification.service.test.ts`:

```typescript
import { birthdayNotificationService } from '../birthday-notification.service';
import { BirthdayNotificationData } from '../../types/kafka-events';

describe('BirthdayNotificationService', () => {
  describe('processBirthdayNotifications', () => {
    it('should process birthday notifications for multiple users', async () => {
      const data: BirthdayNotificationData = {
        users: [
          {
            id: 'user-123',
            username: 'john_test',
            first_name: 'John',
            last_name: 'Test',
            dob: new Date('1990-01-15'),
            devices: [],
            contacts: [],
          },
        ],
      };

      await expect(
        birthdayNotificationService.processBirthdayNotifications(data)
      ).resolves.not.toThrow();
    });

    it('should handle empty user list', async () => {
      const data: BirthdayNotificationData = { users: [] };

      await expect(
        birthdayNotificationService.processBirthdayNotifications(data)
      ).resolves.not.toThrow();
    });
  });

  describe('fetchUpcomingBirthdays', () => {
    it('should fetch birthdays from contact service', async () => {
      const result = await birthdayNotificationService.fetchUpcomingBirthdays(7);

      expect(result).toHaveProperty('users');
      expect(Array.isArray(result.users)).toBe(true);
    });
  });
});
```

**Run Tests:**
```bash
npm test
```

### Kafka Event Processor Tests

Create `src/kafka/processors/__tests__/event-processor.test.ts`:

```typescript
import { kafkaEventProcessor } from '../event-processor';
import { KafkaEventType } from '../../../types/kafka-events';

describe('KafkaEventProcessor', () => {
  it('should process SMS_OTP event', async () => {
    const payload = {
      event: KafkaEventType.SMS_OTP,
      data: {
        user_id: 'user-123',
        user_phone: '+1234567890',
        payload: {
          otp: '123456',
          expires_at: '5',
        },
        priority: 'critical',
      },
    };

    await expect(
      kafkaEventProcessor.processEvent(payload)
    ).resolves.not.toThrow();
  });

  it('should handle unknown event type gracefully', async () => {
    const payload = {
      event: 'UNKNOWN_EVENT' as any,
      data: {
        user_id: 'user-123',
        payload: {},
      },
    };

    await expect(
      kafkaEventProcessor.processEvent(payload)
    ).resolves.not.toThrow();
  });
});
```

## Integration Tests

### Test Complete Birthday Flow

```bash
# 1. Verify database is clean
psql $DATABASE_URL -c "SELECT COUNT(*) FROM notifications WHERE type = 'SOCIAL';"

# 2. Send birthday event via Kafka or HTTP
curl -X POST http://localhost:4011/api/v1/birthday/trigger

# 3. Check notifications were created
psql $DATABASE_URL -c "SELECT COUNT(*) FROM notifications WHERE type = 'SOCIAL';"

# 4. Check notification details
psql $DATABASE_URL -c "SELECT id, type, priority, payload FROM notifications WHERE type = 'SOCIAL' LIMIT 5;"
```

### Test Kafka Consumer Integration

```bash
# 1. Send test event
echo '{"event":"FRIEND_REQUEST","data":{"user_id":"test-user","payload":{"name":"Test User"}}}' | \
  kafka-console-producer --bootstrap-server 138.68.190.213:9092 --topic notification.intent.v1

# 2. Wait 2 seconds
sleep 2

# 3. Verify notification created
psql $DATABASE_URL -c "SELECT * FROM notifications WHERE \"userId\" = 'test-user' ORDER BY created_at DESC LIMIT 1;"
```

## Load Testing

### Test Birthday Processing Performance

Create `load-test-birthdays.sh`:

```bash
#!/bin/bash

# Generate 100 test users
users="["
for i in {1..100}; do
  users+='{"id":"user-'$i'","username":"user'$i'","first_name":"User","last_name":"'$i'","dob":"1990-01-15","devices":[],"contacts":[]}'
  if [ $i -lt 100 ]; then
    users+=","
  fi
done
users+="]"

# Send event
echo "{\"event\":\"UPCOMING_BIRTHDAYS\",\"data\":{\"users\":$users}}" | \
  kafka-console-producer --bootstrap-server 138.68.190.213:9092 --topic notification.intent.v1

echo "Sent 100 birthday notifications"
```

**Monitor Performance:**
```bash
# Watch processing time
time ./load-test-birthdays.sh

# Monitor server metrics
top -p $(pgrep -f "node.*index.js")
```

## Error Scenarios

### Test Contact Service Failure

```bash
# Temporarily set invalid contact service URL
export CONTACT_SERVICE_URL="http://invalid-url:9999"

# Trigger birthday check
curl -X POST http://localhost:4011/api/v1/birthday/trigger

# Check logs for graceful handling
tail -f logs/combined.log | grep "Contact service"
```

**Expected:** Service logs error but doesn't crash

### Test Invalid Kafka Event

```bash
# Send malformed event
echo '{"invalid":"data"}' | \
  kafka-console-producer --bootstrap-server 138.68.190.213:9092 --topic notification.intent.v1

# Check logs
tail -f logs/combined.log | grep "Failed to process"
```

**Expected:** Error logged, consumer continues processing

### Test Database Connection Loss

```bash
# Stop database
docker-compose stop postgres

# Try to send notification
curl -X POST http://localhost:4011/api/v1/notifications \
  -H "Content-Type: application/json" \
  -d '{"type":"ALERT","userId":"user-123","payload":{}}'

# Check health endpoint
curl http://localhost:4011/api/health/status

# Restart database
docker-compose start postgres
```

**Expected:** Service reports unhealthy, recovers when database returns

## Performance Benchmarks

### Expected Performance Metrics

- **Birthday Check**: < 5 seconds for 1000 users
- **Kafka Event Processing**: < 100ms per event
- **Notification Creation**: < 50ms per notification
- **Database Queries**: < 10ms average

### Monitor Performance

```bash
# Check notification creation time
psql $DATABASE_URL -c "
  SELECT
    type,
    AVG(EXTRACT(EPOCH FROM (updated_at - created_at))) as avg_processing_time
  FROM notifications
  WHERE created_at > NOW() - INTERVAL '1 hour'
  GROUP BY type;
"
```

## Continuous Testing

### Automated Daily Tests

Create a cron job to verify birthday system:

```bash
# Add to crontab (runs at 8:30 AM UTC, 30 mins after scheduler)
30 8 * * * curl -X POST http://localhost:4011/api/v1/birthday/trigger && echo "Birthday check completed" >> /var/log/birthday-tests.log
```

### Monitoring Alerts

Set up alerts for:
- Birthday scheduler failures
- Kafka consumer lag > 1000 messages
- Failed notification delivery > 5%
- Database connection pool exhaustion

## Test Checklist

Before deploying to production:

- [ ] Health endpoint returns 200
- [ ] Birthday scheduler status returns success
- [ ] Manual birthday trigger completes successfully
- [ ] Kafka events are processed correctly
- [ ] All 33 event types create notifications
- [ ] Database migrations applied successfully
- [ ] Templates seeded correctly
- [ ] Contact service integration works
- [ ] Error scenarios handled gracefully
- [ ] Performance meets benchmarks
- [ ] Logs are clear and informative
- [ ] No memory leaks (run for 24 hours)
- [ ] Graceful shutdown works correctly

## Debugging Tips

### Enable Debug Logging

Update `.env`:
```bash
LOG_LEVEL=debug
```

Restart service and check detailed logs.

### Inspect Kafka Messages

```bash
# Consume messages from topic
kafka-console-consumer --bootstrap-server 138.68.190.213:9092 \
  --topic notification.intent.v1 \
  --from-beginning \
  --max-messages 10
```

### Database Query Examples

```sql
-- Check recent notifications
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10;

-- Count by type
SELECT type, COUNT(*) FROM notifications GROUP BY type;

-- Find failed deliveries
SELECT n.*, d.*
FROM notifications n
JOIN channel_delivery_records d ON n.id = d."notificationId"
WHERE d.status = 'FAILED';

-- Check birthday templates
SELECT * FROM templates WHERE name LIKE '%Birthday%';
```

## Support

If tests fail:
1. Check logs: `tail -f logs/combined.log`
2. Verify database: `psql $DATABASE_URL -c "\dt"`
3. Test connectivity: `curl http://localhost:4011/api/health/status`
4. Review documentation: `docs/` folder
5. Check environment: `env | grep -E "(DATABASE|KAFKA|CONTACT)"`
