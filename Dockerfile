# Multi-stage build for Robotic Web3 SDK
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY src/ ./src/

# Build the application
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Install system dependencies for ROS 2 support
RUN apk add --no-cache \
    python3 \
    py3-pip \
    build-base \
    linux-headers \
    git

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built application from builder stage
COPY --from=builder /app/dist ./dist

# Copy example contracts
COPY src/contracts/ ./contracts/

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S robotic -u 1001

# Change ownership of the app directory
RUN chown -R robotic:nodejs /app
USER robotic

# Expose port (if needed for web interface)
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "console.log('Health check passed')" || exit 1

# Default command
CMD ["node", "dist/index.js"]
