# ============================================
# Stage 1: Dependencies
# ============================================
FROM node:18-alpine3.19 AS deps

WORKDIR /app

# Install OpenSSL 3.x for Prisma
RUN apk add --no-cache openssl

# Copy package files for dependency installation
COPY package.json package-lock.json ./

# Install all dependencies (needed for build)
RUN npm ci --prefer-offline --no-audit

# ============================================
# Stage 2: Build
# ============================================
FROM node:18-alpine3.19 AS builder

WORKDIR /app

# Install OpenSSL 3.x for Prisma
RUN apk add --no-cache openssl

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy application files
COPY package.json package-lock.json tsconfig.json ./
COPY prisma ./prisma
COPY src ./src

# Set Prisma to use OpenSSL 3.x binary
ENV PRISMA_CLI_BINARY_TARGETS="linux-musl-openssl-3.0.x"

# Generate Prisma Client for OpenSSL 3.x
RUN npx prisma generate

# Build TypeScript application
RUN npm run build

# Remove development dependencies
RUN npm prune --omit=dev

# ============================================
# Stage 3: Production
# ============================================
FROM node:18-alpine3.19

# Set NODE_ENV to production
ENV NODE_ENV=production

# Force Prisma to use OpenSSL 3.x engine
ENV PRISMA_QUERY_ENGINE_LIBRARY=/app/node_modules/.prisma/client/libquery_engine-linux-musl-arm64-openssl-3.0.x.so.node

WORKDIR /app

# Install runtime dependencies
# - dumb-init: proper signal handling
# - openssl: Prisma requires OpenSSL for database connections
RUN apk add --no-cache dumb-init openssl

# Copy package files
COPY package.json package-lock.json ./

# Copy Prisma schema and generated client
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules ./node_modules

# Copy built application
COPY --from=builder /app/dist ./dist

# Copy entrypoint script and make it executable and readable by all
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh

# Create non-root user and logs directory
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001 && \
    mkdir -p /app/logs && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose application port
EXPOSE 4011

# Health check on port 4011
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:4011/api/health/status', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Use dumb-init to handle signals properly and run entrypoint script
ENTRYPOINT ["dumb-init", "--", "/usr/local/bin/docker-entrypoint.sh"]

# Start application (passed to entrypoint script)
CMD ["node", "dist/index.js"]
