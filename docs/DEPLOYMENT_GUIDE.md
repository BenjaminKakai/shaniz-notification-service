# Deployment Guide - Birthday Notifications & Kafka Events

## Prerequisites

- Docker and Docker Compose installed
- PostgreSQL database running
- Redis running
- Kafka broker accessible (optional, can be disabled)
- Contact service accessible at configured URL

## Environment Configuration

Ensure your `.env` file has the following variables configured:

### Required Variables

```bash
# Database
DATABASE_URL=postgresql://wasaa:wasaa_dev_password@postgres:5432/wasaa_notification_db

# External Services
CONTACT_SERVICE_URL=http://138.68.190.213:3019
PROFILE_SERVICE_URL=http://138.68.190.213:3021

# Authentication
API_KEY=dev-api-key-12345

# Kafka (can be disabled)
KAFKA_ENABLED=false  # Set to true when Kafka is available
KAFKA_BROKERS=138.68.190.213:9092
```

## Step-by-Step Deployment

### 1. Install Dependencies

```bash
npm install
```

### 2. Generate Prisma Client

```bash
npx prisma generate
```

### 3. Run Database Migration

**Important:** The database must be running for this step.

```bash
# Start your database (if using Docker Compose)
docker-compose up -d postgres redis

# Wait for database to be ready, then run migration
npx prisma migrate dev --name add_notification_types_and_medium_priority
```

This migration adds:
- New notification types: `SECURITY`, `ACCOUNT`, `TRANSACTION`, `SOCIAL`, `ALERT`, `ANNOUNCEMENT`
- New priority level: `MEDIUM`

### 4. Seed Templates

```bash
npx ts-node prisma/seed.ts
```

This will seed all notification templates including:
- 6 birthday notification templates
- Security templates (OTP, password reset)
- Transaction templates (donations, withdrawals)
- Campaign templates
- Social templates
- System templates

### 5. Build the Project

```bash
npm run build
```

### 6. Start the Service

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

## Verification Steps

### 1. Check Service Health

```bash
curl http://localhost:4011/api/health/status
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "services": {
    "database": { "status": "up" },
    "redis": { "status": "up" },
    "kafka": { "status": "up" }
  }
}
```

### 2. Verify Birthday Scheduler

```bash
curl http://localhost:4011/api/v1/birthday/status
```

Expected response:
```json
{
  "success": true,
  "message": "Birthday notification scheduler is running",
  "schedule": "Daily at 8:00 AM UTC"
}
```

### 3. Test Birthday Notification Trigger

```bash
curl -X POST http://localhost:4011/api/v1/birthday/trigger
```

Expected response:
```json
{
  "success": true,
  "message": "Birthday notification check triggered successfully"
}
```

**Note:** This will attempt to fetch birthdays from the contact service. Check logs for results.

### 4. Verify Available Endpoints

```bash
curl http://localhost:4011/
```

Should show all available endpoints including the new `/api/v1/birthday` endpoint.

## Contact Service Integration

The birthday notification system expects the contact service to expose an endpoint:

### Expected Endpoint

```
GET {CONTACT_SERVICE_URL}/api/birthdays/upcoming?days=7
```

### Expected Response Format

```json
{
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
          "fcm_token": "device-fcm-token"
        }
      ],
      "contacts": [
        {
          "contact_id": "contact-user-id",
          "user_details": {
            "email": "contact@example.com",
            "devices": [
              {
                "fcm_token": "contact-fcm-token"
              }
            ]
          }
        }
      ]
    }
  ]
}
```

### Alternative Response Formats Supported

The service also accepts:
- `{ "data": [...] }`
- `[...]` (array directly)

## Kafka Integration

### Enable Kafka

Update `.env`:
```bash
KAFKA_ENABLED=true
```

Restart the service.

### Test Kafka Event Processing

Send a test birthday event to the notification intent topic:

```bash
kafka-console-producer --bootstrap-server 138.68.190.213:9092 \
  --topic notification.intent.v1

# Then paste:
{"event":"UPCOMING_BIRTHDAYS","data":{"users":[{"id":"user-123","username":"john_doe","first_name":"John","last_name":"Doe","dob":"1990-01-15","preferences":{"default_timezone":"UTC"},"devices":[{"fcm_token":"test-token"}],"contacts":[]}]}}
```

Check logs for processing confirmation.

## Monitoring

### Log Files

Logs are written to:
- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only
- Console output (development mode)

### Monitor Birthday Scheduler

```bash
# Watch for birthday scheduler activity
tail -f logs/combined.log | grep "BirthdayScheduler"
```

### Monitor Kafka Event Processing

```bash
# Watch for Kafka event processing
tail -f logs/combined.log | grep "KafkaEventProcessor"
```

### Monitor Birthday Notifications

```bash
# Watch for birthday notification processing
tail -f logs/combined.log | grep "BirthdayNotificationService"
```

## Troubleshooting

### Database Connection Issues

```bash
# Check if database is running
docker ps | grep postgres

# Check database logs
docker logs wasaa-notification-service-postgres-1

# Test connection
psql postgresql://wasaa:wasaa_dev_password@localhost:5432/wasaa_notification_db
```

### Contact Service Not Responding

```bash
# Test contact service connectivity
curl -v http://138.68.190.213:3019/api/birthdays/upcoming?days=7 \
  -H "X-API-Key: dev-api-key-12345"
```

If the endpoint doesn't exist, the service will log a warning and continue without errors.

### Birthday Scheduler Not Running

Check logs for:
```
Birthday notification scheduler started
```

If not present, verify:
1. Service started successfully
2. No errors during initialization
3. Check `src/server.ts` integration

### Kafka Consumer Not Processing Events

1. Verify `KAFKA_ENABLED=true` in `.env`
2. Check Kafka broker connectivity:
   ```bash
   nc -zv 138.68.190.213 9092
   ```
3. Verify topic exists:
   ```bash
   kafka-topics --bootstrap-server 138.68.190.213:9092 --list | grep notification.intent
   ```

## Scaling Considerations

### Birthday Scheduler

- Only ONE instance should run the birthday scheduler
- Use environment variable to disable scheduler on additional instances:
  ```bash
  ENABLE_BIRTHDAY_SCHEDULER=false  # Add this to env schema if needed
  ```

### Kafka Consumers

- Each instance can run Kafka consumers
- Kafka consumer groups ensure each message is processed only once
- Scale horizontally by adding more service instances

### Database Connection Pool

Configured in `.env`:
```bash
DB_POOL_MIN=2
DB_POOL_MAX=10
```

Adjust based on load and available database connections.

## Performance Optimization

### 1. Birthday Check Optimization

The birthday check runs daily at 8:00 AM UTC. To change the schedule:

Edit `src/schedulers/birthday-scheduler.ts`:
```typescript
// Current: Daily at 8:00 AM UTC
this.cronJob = cron.schedule('0 8 * * *', async () => {
  // ...
});

// Example: Daily at 2:00 AM UTC
this.cronJob = cron.schedule('0 2 * * *', async () => {
  // ...
});
```

### 2. Reduce Contact Service Load

Implement caching for birthday data:

```typescript
// In birthday-notification.service.ts
// Cache birthday data for 1 hour
const cacheKey = `birthdays:upcoming:${days}`;
const cached = await redis.get(cacheKey);
if (cached) return JSON.parse(cached);

const data = await fetch(/* ... */);
await redis.set(cacheKey, JSON.stringify(data), 'EX', 3600);
```

### 3. Batch Notification Processing

The service already processes multiple users in a single run. For very large user bases, consider:
- Pagination from contact service
- Batch processing with delays
- Queue-based processing for rate limiting

## Security Considerations

### 1. API Keys

Ensure `API_KEY` in `.env` matches the contact service expectations.

### 2. HTTPS in Production

Update contact service URL to use HTTPS:
```bash
CONTACT_SERVICE_URL=https://contact-service.wasaacity.com
```

### 3. Environment Variables

Never commit `.env` file to version control. Use:
- Environment-specific `.env` files
- Secret management systems (AWS Secrets Manager, etc.)
- Kubernetes secrets

## Backup and Recovery

### Database Backup

```bash
# Backup notifications database
pg_dump postgresql://wasaa:wasaa_dev_password@localhost:5432/wasaa_notification_db > backup.sql

# Restore
psql postgresql://wasaa:wasaa_dev_password@localhost:5432/wasaa_notification_db < backup.sql
```

### Template Backup

Templates are in the database. To back them up separately:

```bash
# Export templates
psql postgresql://wasaa:wasaa_dev_password@localhost:5432/wasaa_notification_db \
  -c "COPY templates TO STDOUT CSV HEADER" > templates_backup.csv
```

## Next Steps After Deployment

1. **Monitor Logs** - Watch for any errors or warnings in the first 24 hours
2. **Verify Birthday Notifications** - Wait for the 8:00 AM UTC cron job and verify notifications are sent
3. **Test Kafka Events** - Send test events for each event type to verify processing
4. **Performance Monitoring** - Monitor CPU, memory, and database connection usage
5. **Alert Setup** - Configure alerts for service health, database connectivity, and Kafka consumer lag

## Support

For issues or questions:
- Check logs first: `tail -f logs/combined.log`
- Review documentation: `docs/` folder
- Check implementation summary: `IMPLEMENTATION_SUMMARY.md`
