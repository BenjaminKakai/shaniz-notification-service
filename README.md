# Wasaa Notification Service

A comprehensive, event-driven notification delivery service built for the WasaaCity platform. Provides reliable, scalable delivery of notifications across multiple channels including push notifications, SMS, email, in-app notifications, and webhooks.

## Features

### Core Capabilities
- **Multi-Channel Support**: SMS, Email, Push Notifications, In-App, Webhooks
- **Event-Driven Architecture**: Kafka-first design for scalability and reliability
- **Idempotent Processing**: Prevents duplicate notifications
- **Retry Mechanism**: Intelligent retry logic with exponential backoff
- **Circuit Breaker**: Protects against provider failures
- **User Preferences**: Respects user notification preferences and quiet hours
- **Template Engine**: Dynamic template rendering with localization support
- **Rate Limiting**: Prevents abuse and manages provider quotas
- **Audit Trail**: Complete notification delivery tracking

### Technical Stack
- **Runtime**: Node.js 18+ with TypeScript (strict mode)
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Caching**: Redis
- **Messaging**: Apache Kafka (KafkaJS)
- **Authentication**: JWT-based with external user service validation

## Architecture

### Layered Architecture
```
routes/ → controllers/ → services/ → repositories/ → database
```

### Core Modules
1. **Event Ingestion Module** - Consumes notification events from Kafka
2. **Notification Orchestrator** - Coordinates notification lifecycle
3. **User Preference Resolver** - Manages user preferences
4. **Template Rendering Engine** - Renders channel-specific messages
5. **Channel Dispatchers** - Handles delivery per channel
6. **Provider Abstraction Layer** - Isolates third-party providers
7. **Retry & Dead-Letter Engine** - Manages retries and failures
8. **Notification State Manager** - Persists notification state
9. **Outcome & Audit Publisher** - Emits delivery outcomes

### Kafka Topics
- `notification.intent.v1` - Incoming notification requests
- `notification.dispatch.v1` - Internal channel dispatch
- `notification.retry.v1` - Retry queue
- `notification.dlq.v1` - Dead letter queue
- `notification.outcome.v1` - Delivery outcomes
- `AUDIT_TRAIL` - Audit events
- `NOTIFICATION_ALERTS` - System alerts

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- PostgreSQL >= 14
- Redis >= 7
- Docker & Docker Compose (for local development)
- Access to Kafka broker

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd wasaa-notification-service
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/wasaa_notification_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Kafka
KAFKA_BROKERS=138.68.190.213:9092
KAFKA_CLIENT_ID=wasaa-notification-service

# Authentication
# Note: API_KEY is not used for request validation (pass-through model)
API_KEY=dev-api-key-12345
JWT_SECRET=your-jwt-secret

# User Service (required for authentication)
USER_SERVICE_URL=http://138.68.190.213:3010
```

**Authentication Model:** This service uses a **pass-through authentication** approach. All requests must include both `Authorization: Bearer <token>` and `x-api-key: <key>` headers. These are forwarded to the user service for validation, allowing for dynamic API key changes without service reconfiguration. See [docs/AUTH_PASSTHROUGH.md](docs/AUTH_PASSTHROUGH.md) for details.

### 3. Database Setup

```bash
# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Optional: Open Prisma Studio
npm run prisma:studio
```

### 4. Start Development Server

```bash
# Development mode with auto-reload
npm run dev

# Production build
npm run build
npm start
```

## Docker Deployment

### Using Docker Compose (Recommended for Local Development)

```bash
# Start all services (PostgreSQL, Redis, Notification Service)
docker-compose up -d

# View logs
docker-compose logs -f notification-service

# Stop all services
docker-compose down
```

### Using Docker Only

```bash
# Build image
docker build -t wasaa-notification-service .

# Run container
docker run -p 4011:4011 --env-file .env wasaa-notification-service
```

## API Endpoints

### Health & Diagnostics

#### GET /api/health/status
Basic health check endpoint.

```bash
curl http://localhost:4011/api/health/status
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-12-12T10:00:00.000Z",
  "service": "wasaa-notification-service",
  "version": "1.0.0"
}
```

#### GET /ready
Readiness probe with dependency checks.

```bash
curl http://localhost:4011/ready
```

Response:
```json
{
  "status": "ready",
  "timestamp": "2024-12-12T10:00:00.000Z",
  "services": {
    "database": {
      "status": "up",
      "latency": 5
    },
    "redis": {
      "status": "up",
      "latency": 2
    }
  },
  "version": "1.0.0",
  "environment": "development"
}
```

#### GET /metrics
System metrics endpoint.

```bash
curl http://localhost:4011/metrics
```

## Project Structure

```
wasaa-notification-service/
├── prisma/
│   └── schema.prisma           # Database schema
├── src/
│   ├── config/                 # Configuration files
│   │   ├── database.ts         # Prisma configuration
│   │   ├── env.ts              # Environment validation
│   │   ├── kafka.ts            # Kafka client
│   │   ├── logger.ts           # Winston logger
│   │   └── redis.ts            # Redis client
│   ├── controllers/            # Request handlers
│   ├── exceptions/             # Custom error classes
│   │   └── index.ts            # All exception types
│   ├── kafka/                  # Kafka consumers/producers
│   │   ├── consumers/          # Event consumers
│   │   └── producers/          # Event producers
│   ├── middleware/             # Express middleware
│   │   ├── auth.ts             # Authentication
│   │   ├── correlation-id.ts   # Request correlation
│   │   ├── error-handler.ts    # Error handling
│   │   └── rate-limiter.ts     # Rate limiting
│   ├── models/                 # TypeScript models
│   ├── modules/                # Core business modules
│   │   ├── dispatcher/         # Channel dispatchers
│   │   ├── ingestion/          # Event ingestion
│   │   ├── orchestrator/       # Notification orchestration
│   │   ├── outcome/            # Outcome publishing
│   │   ├── preference/         # User preferences
│   │   ├── provider/           # Provider abstraction
│   │   ├── retry/              # Retry engine
│   │   ├── state/              # State management
│   │   └── template/           # Template rendering
│   ├── repositories/           # Data access layer
│   ├── routes/                 # API routes
│   │   └── health.ts           # Health endpoints
│   ├── services/               # Business logic
│   ├── types/                  # TypeScript types
│   │   └── index.ts            # Type definitions
│   ├── utils/                  # Utility functions
│   │   ├── circuit-breaker.ts  # Circuit breaker
│   │   └── idempotency.ts      # Idempotency helpers
│   ├── validators/             # Zod schemas
│   ├── app.ts                  # Express app setup
│   ├── index.ts                # Application entry
│   └── server.ts               # Server lifecycle
├── .env.example                # Environment template
├── .eslintrc.json              # ESLint configuration
├── .gitignore                  # Git ignore rules
├── .prettierrc                 # Prettier configuration
├── docker-compose.yml          # Docker Compose setup
├── Dockerfile                  # Docker image definition
├── package.json                # Dependencies
├── README.md                   # This file
└── tsconfig.json               # TypeScript config
```

## Development

### Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

### Database Management

```bash
# Generate Prisma Client after schema changes
npm run prisma:generate

# Create a new migration
npm run prisma:migrate

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

### Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

## Configuration

### Environment Variables

See [`.env.example`](.env.example) for all available configuration options.

#### Critical Configuration

**Database**
- `DATABASE_URL`: PostgreSQL connection string

**Redis**
- `REDIS_HOST`: Redis server host
- `REDIS_PORT`: Redis server port

**Kafka**
- `KAFKA_BROKERS`: Comma-separated Kafka broker addresses
- `KAFKA_CLIENT_ID`: Unique client identifier

**Authentication**
- `API_KEY`: API key for service authentication
- `JWT_SECRET`: Secret for JWT validation
- `USER_SERVICE_URL`: User service endpoint

### Feature Flags

Enable/disable notification channels:
- `ENABLE_SMS_CHANNEL=true`
- `ENABLE_EMAIL_CHANNEL=true`
- `ENABLE_PUSH_CHANNEL=true`
- `ENABLE_IN_APP_CHANNEL=true`
- `ENABLE_WEBHOOK_CHANNEL=true`

## Provider Configuration

### SMS Providers
- Twilio (default)
- AWS SNS
- Custom providers

### Email Providers
- SendGrid (default)
- AWS SES
- Custom providers

### Push Notification Providers
- Firebase Cloud Messaging (FCM)
- Apple Push Notification Service (APNS)
- Custom providers

## Security

### Authentication
All API endpoints require:
1. Valid JWT token in `Authorization: Bearer <token>` header
2. Valid API key in `x-api-key` header

### Rate Limiting
- Default: 100 requests per minute per IP
- Configurable via `RATE_LIMIT_MAX_REQUESTS` and `RATE_LIMIT_WINDOW_MS`

### Data Protection
- Passwords and secrets encrypted at rest
- TLS/SSL for all network communication
- PII masked in logs

## Monitoring & Observability

### Logging
- Structured JSON logs via Winston
- Log rotation with daily file rotation
- Configurable log levels: error, warn, info, debug, verbose

### Metrics
- Application uptime
- Memory and CPU usage
- Request/response metrics
- Custom business metrics

### Health Checks
- `/api/health/status` - Basic liveness probe
- `/ready` - Readiness probe with dependency checks
- `/metrics` - System metrics

## Troubleshooting

### Common Issues

**Database Connection Failed**
```bash
# Check DATABASE_URL in .env
# Ensure PostgreSQL is running
docker-compose ps postgres
```

**Redis Connection Failed**
```bash
# Ensure Redis is running
docker-compose ps redis
# Service will gracefully degrade if Redis is unavailable
```

**Kafka Connection Issues**
```bash
# Verify Kafka broker addresses
# Check network connectivity to Kafka brokers
# Review Kafka logs
```

### Debug Mode

Enable detailed logging:
```env
LOG_LEVEL=debug
LOG_FORMAT=simple
```

## Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Use strong `JWT_SECRET` and `API_KEY`
- [ ] Enable database connection pooling
- [ ] Configure proper rate limits
- [ ] Set up monitoring and alerting
- [ ] Configure log aggregation
- [ ] Enable HTTPS/TLS
- [ ] Review security headers (Helmet)
- [ ] Set appropriate CORS policies
- [ ] Configure backup and disaster recovery

### Scaling

**Horizontal Scaling**
- Increase number of service instances
- Scale Kafka partitions accordingly
- Use Redis for distributed caching

**Database Scaling**
- Enable read replicas
- Use connection pooling
- Implement query optimization

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -am 'Add new feature'`
4. Push to branch: `git push origin feature/my-feature`
5. Submit a pull request

### Code Style
- Follow TypeScript best practices
- Maintain test coverage above 80%
- Write meaningful commit messages
- Update documentation for new features

## License

MIT License - See LICENSE file for details

## Support

For issues and questions:
- Open an issue on GitHub
- Contact: engineering@wasaacity.com
- Documentation: See Wasaa-Notification-Service-BED.md

## Version

Current Version: **1.0.0**

## Acknowledgments

Built for WasaaCity Platform by the Backend Architecture Team.
