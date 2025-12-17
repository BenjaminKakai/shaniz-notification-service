# Birthday Notification System

## Overview

The birthday notification system automatically sends notifications to users and their contacts on birthdays. It includes:

- Automated daily cron scheduler
- Birthday wishee notifications (to the birthday person)
- Birthday wisher notifications (to their contacts)
- Support for today, tomorrow, and upcoming birthday reminders

## Features

### 1. Automated Scheduler

The system runs automatically daily at 8:00 AM UTC to check for upcoming birthdays.

### 2. Notification Types

- **Today's Birthday**: High priority notifications when it's someone's birthday
- **Tomorrow's Birthday**: Medium priority reminders for birthdays tomorrow
- **Upcoming Birthday**: Low priority notifications for birthdays within 7 days

### 3. Templates

The following templates are available (seeded in the database):

- `Wishee Birthday Wish` - Birthday wish to the birthday person
- `Wisher Birthday Wish` - Reminder to contacts to wish the person
- `Wishee Tomorrow Birthday` - Tomorrow birthday reminder to the person
- `Wisher Tomorrow Birthday` - Tomorrow birthday reminder to contacts
- `Wishee Upcoming Birthday` - Upcoming birthday reminder to the person
- `Wisher Upcoming Birthday` - Upcoming birthday reminder to contacts

## API Endpoints

### Trigger Birthday Check Manually

```http
POST /api/v1/birthday/trigger
```

Manually triggers the birthday notification check (useful for testing).

**Response:**
```json
{
  "success": true,
  "message": "Birthday notification check triggered successfully"
}
```

### Get Scheduler Status

```http
GET /api/v1/birthday/status
```

Returns the status of the birthday scheduler.

**Response:**
```json
{
  "success": true,
  "message": "Birthday notification scheduler is running",
  "schedule": "Daily at 8:00 AM UTC"
}
```

## Kafka Event Integration

The birthday notification system integrates with Kafka events via the `UPCOMING_BIRTHDAYS` event type.

**Event Payload:**
```json
{
  "event": "UPCOMING_BIRTHDAYS",
  "data": {
    "users": [
      {
        "id": "user-id",
        "username": "john_doe",
        "first_name": "John",
        "last_name": "Doe",
        "email": "john@example.com",
        "phone": "+1234567890",
        "dob": "1990-01-15",
        "profile_picture": "https://...",
        "preferences": {
          "default_timezone": "America/New_York"
        },
        "devices": [
          {
            "fcm_token": "device-token"
          }
        ],
        "contacts": [
          {
            "contact_id": "contact-user-id",
            "user_details": {
              "email": "contact@example.com",
              "devices": [
                {
                  "fcm_token": "contact-device-token"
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

## Implementation Details

### Service: `BirthdayNotificationService`

Located at `src/services/birthday-notification.service.ts`

**Methods:**
- `processBirthdayNotifications(data)` - Process birthday notifications for multiple users
- `fetchUpcomingBirthdays(days)` - Fetch users with upcoming birthdays (to be implemented)
- `runBirthdayCheck()` - Main method called by the scheduler

### Scheduler: `BirthdayScheduler`

Located at `src/schedulers/birthday-scheduler.ts`

**Methods:**
- `start()` - Start the cron scheduler
- `stop()` - Stop the cron scheduler
- `runNow()` - Run birthday check immediately

### Helper Functions

In `src/utils/helpers.ts`:

- `getDaysUntilBirthday(dob, timezone)` - Calculate days until next birthday
- `isBirthday(dob, timezone)` - Check if today is the user's birthday

## Configuration

The birthday scheduler runs daily at 8:00 AM UTC by default. To modify the schedule, edit the cron pattern in `src/schedulers/birthday-scheduler.ts`:

```typescript
// Current: Daily at 8:00 AM UTC
this.cronJob = cron.schedule('0 8 * * *', async () => {
  // ...
});
```

Cron pattern format: `minute hour day month weekday`

## Integration with External Services

The birthday notification system expects to receive user birthday data from an external contact service. The `fetchUpcomingBirthdays` method in `BirthdayNotificationService` should be implemented to call your contact service API.

Example implementation:

```typescript
async fetchUpcomingBirthdays(days: number = 7): Promise<BirthdayNotificationData> {
  const response = await fetch(`${CONTACT_SERVICE_URL}/users/birthdays?days=${days}`);
  const users = await response.json();
  return { users };
}
```

## Channels Supported

- **IN_APP**: In-app notifications (always sent)
- **PUSH**: Push notifications (sent if user has FCM tokens)

## Testing

1. **Manual Trigger:**
   ```bash
   curl -X POST http://localhost:3000/api/v1/birthday/trigger
   ```

2. **Check Status:**
   ```bash
   curl http://localhost:3000/api/v1/birthday/status
   ```

3. **Send Test Event via Kafka:**
   Publish an `UPCOMING_BIRTHDAYS` event to the notification intent topic with sample user data.

## Notes

- The system automatically calculates birthday based on user's timezone
- Birthday calculations handle leap years correctly
- Notifications respect user preferences (if DND is enabled, notifications may be queued)
- All birthday notifications are logged in the audit trail
