# Rate Limiting Pattern - Production Implementation

## Overview

This document captures our production-ready rate limiting implementation for Node.js/TypeScript APIs. The pattern provides distributed rate limiting using Redis atomic operations, supporting horizontal scaling across multiple server instances.

**Key Benefits:**
- Horizontally scalable via Redis
- Fail-open design for high availability
- Smart identifier selection (user ID vs IP)
- Standard rate limit headers for client compatibility
- Tiered limits for authenticated vs anonymous users

## Key Implementation Details

### 1. Redis Atomic Operations (INCR + PEXPIRE)

The core of our rate limiting uses Redis atomic operations to prevent race conditions:

```typescript
// Atomic increment - thread-safe across all servers
const requests = await this.redis.incr(key);

// Set expiry only on first request (when counter = 1)
if (requests === 1) {
  await this.redis.pexpire(key, config.windowMs);
}
```

**Why this works:**
- `INCR` is atomic - no race conditions even with concurrent requests
- `PEXPIRE` sets millisecond precision expiry for the sliding window
- Only set TTL on first request to avoid resetting the window
- `PTTL` retrieves remaining time for Retry-After header calculation

### 2. Fail-Open Error Handling

When Redis is unavailable, requests proceed rather than blocking traffic:

```typescript
try {
  // Rate limiting logic...
} catch (error) {
  // Log error for monitoring but allow request through
  console.error('Rate limiter error:', error);
  next(); // Fail open - don't block traffic
}
```

**Rationale:**
- Availability trumps rate limiting in most scenarios
- Brief Redis outages shouldn't cause service outages
- Errors are logged for monitoring/alerting
- Alternative: implement in-memory fallback for degraded mode

### 3. User ID vs IP Identification

Smart identifier selection based on authentication state:

```typescript
private getIdentifier(req: Request): string {
  // Authenticated users: use stable user ID
  if (req.user?.id) {
    return `user:${req.user.id}`;
  }

  // Anonymous users: use IP address with proxy support
  const forwarded = req.headers['x-forwarded-for'];
  const ip = forwarded
    ? (forwarded as string).split(',')[0].trim()
    : req.socket.remoteAddress;

  return `ip:${ip}`;
}
```

**Considerations:**
- User ID is more accurate for authenticated endpoints
- IP-based limits apply to all anonymous requests from that IP
- `X-Forwarded-For` handling for load balancer/proxy scenarios
- Take first IP in chain (original client IP)

### 4. Standard Rate Limit Headers

Response headers follow the emerging standard (draft-ietf-httpapi-ratelimit-headers):

```typescript
// Set on all responses (success or rate limited)
res.setHeader('X-RateLimit-Limit', config.maxRequests);
res.setHeader('X-RateLimit-Remaining', Math.max(0, config.maxRequests - requests));
res.setHeader('X-RateLimit-Reset', new Date(Date.now() + ttl).toISOString());

// Set only when rate limited (429)
res.setHeader('Retry-After', Math.ceil(ttl / 1000));
```

**Header meanings:**
- `X-RateLimit-Limit`: Maximum requests allowed in window
- `X-RateLimit-Remaining`: Requests remaining in current window
- `X-RateLimit-Reset`: ISO timestamp when window resets
- `Retry-After`: Seconds until client can retry (HTTP standard)

## Complete TypeScript Implementation

```typescript
// src/middleware/rate-limiter.ts
import { Request, Response, NextFunction } from 'express';
import { Redis } from 'ioredis';

/**
 * Configuration for a rate limiter instance.
 */
interface RateLimitConfig {
  /** Window duration in milliseconds */
  windowMs: number;
  /** Maximum requests allowed per window */
  maxRequests: number;
  /** Redis key prefix for this limiter */
  keyPrefix: string;
}

/**
 * Rate limiter error response body.
 */
interface RateLimitErrorResponse {
  error: string;
  message: string;
  retryAfter: number;
}

/**
 * Redis-based rate limiter supporting horizontal scaling.
 * 
 * Uses atomic Redis operations (INCR + PEXPIRE) to ensure
 * accurate rate limiting across multiple server instances.
 * 
 * @example
 * ```typescript
 * const redis = new Redis(process.env.REDIS_URL);
 * const limiter = new RateLimiter(redis);
 * 
 * const apiLimiter = limiter.createLimiter({
 *   windowMs: 15 * 60 * 1000, // 15 minutes
 *   maxRequests: 100,
 *   keyPrefix: 'ratelimit:api'
 * });
 * 
 * app.use('/api', apiLimiter);
 * ```
 */
class RateLimiter {
  private redis: Redis;

  constructor(redisClient: Redis) {
    this.redis = redisClient;
  }

  /**
   * Creates an Express middleware with the specified rate limit configuration.
   */
  createLimiter(config: RateLimitConfig) {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      const identifier = this.getIdentifier(req);
      const key = `${config.keyPrefix}:${identifier}`;

      try {
        // Atomic increment - safe for concurrent requests
        const requests = await this.redis.incr(key);

        // Set expiry on first request in window
        if (requests === 1) {
          await this.redis.pexpire(key, config.windowMs);
        }

        // Get TTL for header calculation
        const ttl = await this.redis.pttl(key);
        const resetTime = new Date(Date.now() + Math.max(ttl, 0));

        // Set rate limit headers on all responses
        res.setHeader('X-RateLimit-Limit', config.maxRequests);
        res.setHeader('X-RateLimit-Remaining', 
          Math.max(0, config.maxRequests - requests));
        res.setHeader('X-RateLimit-Reset', resetTime.toISOString());

        // Check if over limit
        if (requests > config.maxRequests) {
          const retryAfter = Math.ceil(Math.max(ttl, 0) / 1000);
          res.setHeader('Retry-After', retryAfter);
          
          const errorResponse: RateLimitErrorResponse = {
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please try again later.',
            retryAfter
          };
          
          res.status(429).json(errorResponse);
          return;
        }

        next();
      } catch (error) {
        // Fail open - log error but allow request through
        // This ensures rate limiter failures don't cause outages
        console.error('Rate limiter error:', error);
        next();
      }
    };
  }

  /**
   * Determines the rate limit identifier for a request.
   * Uses user ID for authenticated requests, IP for anonymous.
   */
  private getIdentifier(req: Request): string {
    // Use stable user ID for authenticated users
    if (req.user?.id) {
      return `user:${req.user.id}`;
    }

    // Handle proxy/load balancer scenarios
    const forwarded = req.headers['x-forwarded-for'];
    const ip = forwarded
      ? (forwarded as string).split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';

    return `ip:${ip}`;
  }
}

export { RateLimiter, RateLimitConfig, RateLimitErrorResponse };
```

## Configuration Examples

### Different Tier Configurations

```typescript
import { Redis } from 'ioredis';
import { RateLimiter } from './rate-limiter';

const redis = new Redis(process.env.REDIS_URL);
const limiter = new RateLimiter(redis);

// Public API - strict limits (unauthenticated)
export const publicApiLimiter = limiter.createLimiter({
  windowMs: 15 * 60 * 1000,    // 15 minutes
  maxRequests: 100,             // 100 requests per window
  keyPrefix: 'ratelimit:public'
});

// Authenticated API - generous limits
export const authenticatedApiLimiter = limiter.createLimiter({
  windowMs: 15 * 60 * 1000,    // 15 minutes
  maxRequests: 1000,            // 1000 requests per window
  keyPrefix: 'ratelimit:authenticated'
});

// Sensitive endpoints (login, registration) - very strict
export const authEndpointLimiter = limiter.createLimiter({
  windowMs: 60 * 60 * 1000,    // 1 hour
  maxRequests: 5,               // 5 attempts per hour
  keyPrefix: 'ratelimit:auth'
});

// Webhook endpoints - high throughput
export const webhookLimiter = limiter.createLimiter({
  windowMs: 1 * 60 * 1000,     // 1 minute
  maxRequests: 10000,           // 10k per minute
  keyPrefix: 'ratelimit:webhook'
});

// Premium tier users
export const premiumApiLimiter = limiter.createLimiter({
  windowMs: 15 * 60 * 1000,    // 15 minutes
  maxRequests: 5000,            // 5000 requests per window
  keyPrefix: 'ratelimit:premium'
});
```

### Environment-Based Configuration

```typescript
// config/rate-limits.ts
interface RateLimitTier {
  windowMs: number;
  maxRequests: number;
}

interface RateLimitConfig {
  public: RateLimitTier;
  authenticated: RateLimitTier;
  premium: RateLimitTier;
  auth: RateLimitTier;
}

const configs: Record<string, RateLimitConfig> = {
  development: {
    public: { windowMs: 60000, maxRequests: 1000 },       // Relaxed for dev
    authenticated: { windowMs: 60000, maxRequests: 10000 },
    premium: { windowMs: 60000, maxRequests: 50000 },
    auth: { windowMs: 60000, maxRequests: 100 }
  },
  production: {
    public: { windowMs: 900000, maxRequests: 100 },       // Strict for prod
    authenticated: { windowMs: 900000, maxRequests: 1000 },
    premium: { windowMs: 900000, maxRequests: 5000 },
    auth: { windowMs: 3600000, maxRequests: 5 }
  },
  test: {
    public: { windowMs: 1000, maxRequests: 999999 },      // Effectively disabled
    authenticated: { windowMs: 1000, maxRequests: 999999 },
    premium: { windowMs: 1000, maxRequests: 999999 },
    auth: { windowMs: 1000, maxRequests: 999999 }
  }
};

export const rateLimitConfig = configs[process.env.NODE_ENV || 'development'];
```

## Usage Examples

### Basic Express Integration

```typescript
// src/routes/api.ts
import express from 'express';
import { publicApiLimiter, authenticatedApiLimiter } from '../middleware/rate-limiter';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

// Public endpoints - strict rate limiting
router.get('/public/data', 
  publicApiLimiter, 
  (req, res) => {
    res.json({ data: 'public data' });
  }
);

// Authenticated endpoints - generous limits
router.get('/user/profile',
  authMiddleware,
  authenticatedApiLimiter,
  (req, res) => {
    res.json({ profile: req.user });
  }
);

export default router;
```

### Per-Route Limits

```typescript
// Different limits for different endpoint sensitivity
router.post('/auth/login',
  authEndpointLimiter,  // Very strict: 5/hour
  loginHandler
);

router.post('/auth/register',
  authEndpointLimiter,  // Very strict: 5/hour
  registerHandler
);

router.post('/api/data',
  authenticatedApiLimiter,  // Generous: 1000/15min
  dataHandler
);
```

### Dynamic Tier Selection

```typescript
// middleware/dynamic-rate-limit.ts
import { Request, Response, NextFunction } from 'express';

export function dynamicRateLimiter(
  req: Request, 
  res: Response, 
  next: NextFunction
): void {
  // Select limiter based on user tier
  const tier = req.user?.subscriptionTier || 'free';
  
  const limiters: Record<string, typeof publicApiLimiter> = {
    free: publicApiLimiter,
    pro: authenticatedApiLimiter,
    enterprise: premiumApiLimiter
  };
  
  const limiter = limiters[tier] || publicApiLimiter;
  limiter(req, res, next);
}
```

## Dependencies

```json
{
  "dependencies": {
    "express": "^4.18.2",
    "ioredis": "^5.3.2"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "typescript": "^5.3.3"
  }
}
```

## Testing Considerations

```typescript
// tests/rate-limiter.test.ts
import { RateLimiter } from '../src/middleware/rate-limiter';
import Redis from 'ioredis-mock';

describe('RateLimiter', () => {
  let limiter: RateLimiter;
  let redis: Redis;

  beforeEach(() => {
    redis = new Redis();
    limiter = new RateLimiter(redis);
  });

  it('should allow requests under limit', async () => {
    const middleware = limiter.createLimiter({
      windowMs: 60000,
      maxRequests: 10,
      keyPrefix: 'test'
    });
    
    // Test implementation...
  });

  it('should block requests over limit with 429', async () => {
    // Test implementation...
  });

  it('should fail open when Redis is unavailable', async () => {
    // Test implementation...
  });
});
```

## Related Patterns

- **api/error-handling**: Standard error response format used by rate limiter
- **api/middleware-patterns**: General middleware patterns and ordering
- **infrastructure/redis-configuration**: Redis connection pooling and failover

---

**Tags:** redis, express, middleware, rate-limiting, distributed-systems, typescript, security  
**Language:** TypeScript  
**Framework:** Express.js  
**Created:** 2025-12-27  
**Estimated Time Saved:** 2-3 hours per implementation
