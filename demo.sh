#!/usr/bin/env bash
#
# Byterover Demo Script
# =====================
# Demonstrates the full capabilities of the Byterover Context Intelligence system.
#
# Usage: ./demo.sh
#

set -e

# ============================================================================
# Colors and Formatting
# ============================================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
DIM='\033[2m'
NC='\033[0m' # No Color

# ============================================================================
# Helper Functions
# ============================================================================

print_header() {
    echo ""
    echo -e "${BOLD}${CYAN}$1${NC}"
    echo -e "${DIM}$(printf '=%.0s' $(seq 1 ${#1}))${NC}"
    echo ""
}

print_step() {
    echo -e "${GREEN}>>>${NC} $1"
}

print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[OK]${NC} $1"
}

print_command() {
    echo -e "${DIM}\$ $1${NC}"
}

run_command() {
    print_command "$1"
    eval "$1"
    echo ""
}

wait_for_user() {
    echo ""
    echo -e "${DIM}Press Enter to continue...${NC}"
    read -r
}

# ============================================================================
# Prerequisite Checks
# ============================================================================

check_prerequisites() {
    print_header "Checking Prerequisites"

    # Check if Node.js is installed
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 20+ first."
        exit 1
    fi
    print_success "Node.js $(node --version) found"

    # Check if npm is installed
    if ! command -v npm &> /dev/null; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    print_success "npm $(npm --version) found"

    # Check if byterover CLI is available (either globally or locally)
    if command -v byterover &> /dev/null; then
        print_success "Byterover CLI found (global)"
        BYTEROVER_CMD="byterover"
    elif [ -f "./dist/cli/index.js" ]; then
        print_success "Byterover CLI found (local build)"
        BYTEROVER_CMD="node ./dist/cli/index.js"
    else
        print_warn "Byterover CLI not found. Building from source..."
        npm run build
        if [ -f "./dist/cli/index.js" ]; then
            print_success "Build completed"
            BYTEROVER_CMD="node ./dist/cli/index.js"
        else
            print_error "Failed to build Byterover. Run 'npm run build' manually."
            exit 1
        fi
    fi
}

# ============================================================================
# Demo: Initialize Context Tree
# ============================================================================

demo_init() {
    print_header "Step 1: Initialize Context Tree"

    print_info "Initializing the Byterover context tree..."
    print_info "This creates the storage directory at ~/.byterover/contexts/"
    echo ""

    run_command "$BYTEROVER_CMD init"

    print_success "Context tree initialized!"
}

# ============================================================================
# Demo: Populate Sample Contexts
# ============================================================================

demo_populate() {
    print_header "Step 2: Populate Sample Contexts"

    print_info "Adding sample contexts from examples/sample-contexts/..."
    echo ""

    # JWT Validation
    print_step "Adding auth/jwt-validation context..."
    $BYTEROVER_CMD curate auth jwt-validation \
        --tags "security,authentication,jwt,middleware" \
        --language "typescript" \
        --content "$(cat <<'CONTENT'
# JWT Validation Pattern

A robust JWT validation middleware for Express.js applications.

## Implementation

```typescript
import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

interface JWTPayload {
  userId: string;
  email: string;
  roles: string[];
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  user?: JWTPayload;
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export function validateJWT(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  // Extract token from Authorization header
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Authorization header missing or invalid'
    });
    return;
  }

  const token = authHeader.substring(7);

  try {
    // Verify and decode the token
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;

    // Check token expiration (handled by jwt.verify, but explicit check)
    if (decoded.exp && decoded.exp < Date.now() / 1000) {
      res.status(401).json({ error: 'Token expired' });
      return;
    }

    // Attach user to request
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ error: 'Token expired' });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({ error: 'Invalid token' });
    } else {
      res.status(500).json({ error: 'Authentication error' });
    }
  }
}

// Role-based access control middleware
export function requireRoles(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const hasRole = roles.some(role => req.user!.roles.includes(role));

    if (!hasRole) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}
```

## Usage

```typescript
import express from 'express';
import { validateJWT, requireRoles } from './middleware/auth';

const app = express();

// Protected route - requires valid JWT
app.get('/api/profile', validateJWT, (req, res) => {
  res.json({ user: req.user });
});

// Admin-only route
app.get('/api/admin', validateJWT, requireRoles('admin'), (req, res) => {
  res.json({ message: 'Admin access granted' });
});
```

## Token Generation

```typescript
function generateToken(user: { id: string; email: string; roles: string[] }) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      roles: user.roles,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}
```

## Best Practices

1. Always use HTTPS in production
2. Store JWT_SECRET in environment variables
3. Use short expiration times (15min-24h)
4. Implement token refresh mechanism
5. Never store sensitive data in JWT payload
CONTENT
)"
    print_success "Added auth/jwt-validation"
    echo ""

    # OAuth Google
    print_step "Adding auth/oauth-google context..."
    $BYTEROVER_CMD curate auth oauth-google \
        --tags "oauth,google,social-login,authentication" \
        --language "typescript" \
        --content "$(cat <<'CONTENT'
# Google OAuth Integration

Complete Google OAuth 2.0 integration with token refresh handling.

## Setup

```bash
npm install googleapis google-auth-library
```

## Implementation

```typescript
import { OAuth2Client, Credentials } from 'google-auth-library';

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID!;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET!;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI!;

// Initialize OAuth2 client
const oauth2Client = new OAuth2Client(
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  REDIRECT_URI
);

// Generate authorization URL
export function getAuthUrl(): string {
  const scopes = [
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
  ];

  return oauth2Client.generateAuthUrl({
    access_type: 'offline', // Get refresh token
    scope: scopes,
    prompt: 'consent', // Force consent screen for refresh token
  });
}

// Exchange authorization code for tokens
export async function exchangeCode(code: string): Promise<Credentials> {
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);
  return tokens;
}

// Get user info from Google
export async function getUserInfo(tokens: Credentials) {
  oauth2Client.setCredentials(tokens);

  const response = await fetch(
    'https://www.googleapis.com/oauth2/v2/userinfo',
    {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to fetch user info');
  }

  return response.json();
}

// Refresh access token
export async function refreshAccessToken(
  refreshToken: string
): Promise<Credentials> {
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const { credentials } = await oauth2Client.refreshAccessToken();
  return credentials;
}

// Token refresh with automatic retry
export async function withTokenRefresh<T>(
  tokens: Credentials,
  operation: (accessToken: string) => Promise<T>,
  onTokenRefresh: (newTokens: Credentials) => Promise<void>
): Promise<T> {
  try {
    return await operation(tokens.access_token!);
  } catch (error: any) {
    if (error.status === 401 && tokens.refresh_token) {
      // Token expired, refresh and retry
      const newTokens = await refreshAccessToken(tokens.refresh_token);
      await onTokenRefresh(newTokens);
      return await operation(newTokens.access_token!);
    }
    throw error;
  }
}
```

## Express Routes

```typescript
import express from 'express';
import { getAuthUrl, exchangeCode, getUserInfo } from './oauth';

const router = express.Router();

// Start OAuth flow
router.get('/auth/google', (req, res) => {
  const url = getAuthUrl();
  res.redirect(url);
});

// OAuth callback
router.get('/auth/google/callback', async (req, res) => {
  try {
    const { code } = req.query;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Missing code' });
    }

    const tokens = await exchangeCode(code);
    const userInfo = await getUserInfo(tokens);

    // Store tokens and user info in session/database
    req.session.tokens = tokens;
    req.session.user = userInfo;

    res.redirect('/dashboard');
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect('/login?error=oauth_failed');
  }
});

export default router;
```

## Database Token Storage

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function storeUserTokens(
  userId: string,
  tokens: Credentials
): Promise<void> {
  await prisma.userOAuthToken.upsert({
    where: { userId },
    create: {
      userId,
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token,
      expiresAt: new Date(tokens.expiry_date!),
    },
    update: {
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token || undefined,
      expiresAt: new Date(tokens.expiry_date!),
    },
  });
}
```

## Security Considerations

1. Always use HTTPS for redirect URIs
2. Store refresh tokens securely (encrypted in database)
3. Implement CSRF protection with state parameter
4. Validate the ID token if using OpenID Connect
5. Handle token revocation when users log out
CONTENT
)"
    print_success "Added auth/oauth-google"
    echo ""

    # Rate Limiting
    print_step "Adding api/rate-limiting context..."
    $BYTEROVER_CMD curate api rate-limiting \
        --tags "api,rate-limiting,redis,middleware,express" \
        --language "typescript" \
        --content "$(cat <<'CONTENT'
# Redis-Based Rate Limiting

Scalable rate limiting middleware for Express.js using Redis.

## Dependencies

```bash
npm install ioredis express-rate-limit rate-limit-redis
```

## Implementation

```typescript
import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import Redis from 'ioredis';
import { Request, Response, NextFunction } from 'express';

// Redis client configuration
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 3,
  retryDelayOnFailover: 100,
});

// Standard rate limiter (100 requests per 15 minutes)
export const standardLimiter = rateLimit({
  store: new RedisStore({
    sendCommand: (...args: string[]) => redis.call(...args),
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per window
  message: {
    error: 'Too many requests',
    message: 'Please try again later',
    retryAfter: 15 * 60,
  },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
});

// Strict rate limiter for auth endpoints (5 requests per 15 minutes)
export const authLimiter = rateLimit({
  store: new RedisStore({
    sendCommand: (...args: string[]) => redis.call(...args),
    prefix: 'rl:auth:',
  }),
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    error: 'Too many login attempts',
    message: 'Account temporarily locked. Try again in 15 minutes.',
  },
  skipSuccessfulRequests: true, // Don't count successful logins
});

// API rate limiter with user-based tracking
export const apiLimiter = rateLimit({
  store: new RedisStore({
    sendCommand: (...args: string[]) => redis.call(...args),
    prefix: 'rl:api:',
  }),
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 requests per minute
  keyGenerator: (req: Request) => {
    // Use user ID if authenticated, otherwise IP
    return (req as any).user?.id || req.ip || 'anonymous';
  },
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Rate limit exceeded',
      limit: 60,
      window: '1 minute',
      retryAfter: res.getHeader('Retry-After'),
    });
  },
});

// Dynamic rate limiter based on user tier
export function tierBasedLimiter(
  tierLimits: Record<string, number>
) {
  return rateLimit({
    store: new RedisStore({
      sendCommand: (...args: string[]) => redis.call(...args),
      prefix: 'rl:tier:',
    }),
    windowMs: 60 * 1000,
    max: (req: Request) => {
      const tier = (req as any).user?.tier || 'free';
      return tierLimits[tier] || tierLimits.free || 10;
    },
    keyGenerator: (req: Request) => {
      return (req as any).user?.id || req.ip || 'anonymous';
    },
  });
}

// Sliding window rate limiter using Redis directly
export async function slidingWindowLimiter(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const now = Date.now();
  const windowStart = now - (windowSeconds * 1000);
  const redisKey = `sliding:${key}`;

  const multi = redis.multi();

  // Remove old entries outside the window
  multi.zremrangebyscore(redisKey, 0, windowStart);

  // Count current entries
  multi.zcard(redisKey);

  // Add current request
  multi.zadd(redisKey, now, `${now}-${Math.random()}`);

  // Set expiry
  multi.expire(redisKey, windowSeconds);

  const results = await multi.exec();
  const count = (results?.[1]?.[1] as number) || 0;

  return {
    allowed: count < limit,
    remaining: Math.max(0, limit - count - 1),
    resetAt: now + (windowSeconds * 1000),
  };
}
```

## Usage

```typescript
import express from 'express';
import {
  standardLimiter,
  authLimiter,
  apiLimiter,
  tierBasedLimiter,
} from './middleware/rate-limit';

const app = express();

// Apply standard limiter to all routes
app.use(standardLimiter);

// Apply strict limiter to auth routes
app.use('/auth/login', authLimiter);
app.use('/auth/register', authLimiter);

// Apply API limiter to API routes
app.use('/api', apiLimiter);

// Tier-based limiting for premium features
const premiumLimiter = tierBasedLimiter({
  free: 10,
  basic: 100,
  premium: 1000,
  enterprise: 10000,
});
app.use('/api/premium', premiumLimiter);
```

## Response Headers

When rate limiting is applied, these headers are sent:

```
RateLimit-Limit: 100
RateLimit-Remaining: 95
RateLimit-Reset: 1640000000
Retry-After: 900
```

## Best Practices

1. Use Redis for distributed rate limiting across multiple instances
2. Implement different limits for different endpoints
3. Consider user tier for dynamic limits
4. Always return appropriate 429 responses with retry information
5. Monitor rate limit hits for abuse detection
6. Implement gradual backoff for repeated violations
CONTENT
)"
    print_success "Added api/rate-limiting"
    echo ""

    # Connection Pooling
    print_step "Adding database/connection-pooling context..."
    $BYTEROVER_CMD curate database connection-pooling \
        --tags "database,prisma,postgresql,pooling,performance" \
        --language "typescript" \
        --content "$(cat <<'CONTENT'
# Prisma Connection Pooling

Optimal connection pooling configuration for Prisma with PostgreSQL.

## Singleton Pattern

```typescript
import { PrismaClient } from '@prisma/client';

// Declare global type for PrismaClient singleton
declare global {
  var prisma: PrismaClient | undefined;
}

// Connection pool configuration
const prismaClientSingleton = () => {
  return new PrismaClient({
    log: process.env.NODE_ENV === 'development'
      ? ['query', 'error', 'warn']
      : ['error'],
    datasources: {
      db: {
        url: process.env.DATABASE_URL,
      },
    },
  });
};

// Use global variable in development to prevent hot-reload issues
export const prisma = globalThis.prisma ?? prismaClientSingleton();

if (process.env.NODE_ENV !== 'production') {
  globalThis.prisma = prisma;
}

export default prisma;
```

## Connection URL Configuration

```bash
# PostgreSQL connection string with pool settings
DATABASE_URL="postgresql://user:password@localhost:5432/mydb?connection_limit=10&pool_timeout=10"
```

### Connection String Parameters

| Parameter | Description | Recommended |
|-----------|-------------|-------------|
| `connection_limit` | Max connections in pool | 10-20 per instance |
| `pool_timeout` | Seconds to wait for connection | 10-30 |
| `connect_timeout` | Seconds for initial connection | 10 |
| `sslmode` | SSL mode | `require` in production |

## Advanced Pool Configuration

```typescript
import { PrismaClient } from '@prisma/client';

// Calculate pool size based on environment
function calculatePoolSize(): number {
  // Formula: (2 * number_of_physical_cores) + effective_spindle_count
  // For cloud: Start with 10, adjust based on monitoring
  const basePoolSize = parseInt(process.env.DB_POOL_SIZE || '10');
  const maxConnections = parseInt(process.env.DB_MAX_CONNECTIONS || '100');
  const instanceCount = parseInt(process.env.INSTANCE_COUNT || '1');

  // Divide max connections among instances
  return Math.min(basePoolSize, Math.floor(maxConnections / instanceCount));
}

const poolSize = calculatePoolSize();

// Build connection string with calculated pool size
const connectionString = new URL(process.env.DATABASE_URL!);
connectionString.searchParams.set('connection_limit', poolSize.toString());
connectionString.searchParams.set('pool_timeout', '20');

export const prisma = new PrismaClient({
  datasources: {
    db: {
      url: connectionString.toString(),
    },
  },
});
```

## Connection Lifecycle Management

```typescript
import prisma from './prisma';

// Graceful shutdown
async function gracefulShutdown(signal: string) {
  console.log(`Received ${signal}. Closing database connections...`);
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Health check endpoint
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    console.error('Database health check failed:', error);
    return false;
  }
}
```

## Transaction Management

```typescript
import prisma from './prisma';

// Interactive transaction with timeout
async function complexOperation() {
  return await prisma.$transaction(
    async (tx) => {
      const user = await tx.user.create({
        data: { email: 'user@example.com', name: 'User' },
      });

      const account = await tx.account.create({
        data: { userId: user.id, balance: 0 },
      });

      return { user, account };
    },
    {
      maxWait: 5000, // Max time to wait for transaction slot
      timeout: 10000, // Max transaction duration
      isolationLevel: 'Serializable', // For critical operations
    }
  );
}
```

## Monitoring Pool Usage

```typescript
import prisma from './prisma';

// Log pool metrics periodically
async function logPoolMetrics() {
  const metrics = await prisma.$metrics.json();

  console.log('Prisma Pool Metrics:', {
    activeConnections: metrics.gauges.find(
      g => g.key === 'prisma_pool_connections_open'
    )?.value,
    idleConnections: metrics.gauges.find(
      g => g.key === 'prisma_pool_connections_idle'
    )?.value,
    waitingRequests: metrics.gauges.find(
      g => g.key === 'prisma_pool_connections_busy'
    )?.value,
  });
}

// Run every 30 seconds
setInterval(logPoolMetrics, 30000);
```

## Serverless Considerations

```typescript
// For serverless (Vercel, AWS Lambda), use connection string options
const DATABASE_URL = process.env.DATABASE_URL +
  '?connection_limit=1&pool_timeout=10';

// Or use Prisma Accelerate for connection pooling
// https://www.prisma.io/data-platform/accelerate
```

## Best Practices

1. **Never exceed database max_connections**: Total pool size across all instances < max_connections
2. **Use singleton pattern**: Prevent connection leaks in hot-reload environments
3. **Set appropriate timeouts**: Prevent hung connections
4. **Monitor pool metrics**: Watch for connection exhaustion
5. **Handle disconnections gracefully**: Implement retry logic
6. **Use transactions wisely**: Keep transactions short to release connections
7. **Consider read replicas**: Route read queries to replicas
CONTENT
)"
    print_success "Added database/connection-pooling"
    echo ""

    print_success "All sample contexts populated!"
}

# ============================================================================
# Demo: CLI Commands
# ============================================================================

demo_cli() {
    print_header "Step 3: CLI Command Demonstrations"

    # List all domains
    print_step "Listing all domains..."
    run_command "$BYTEROVER_CMD list"

    # List topics in auth domain
    print_step "Listing topics in 'auth' domain..."
    run_command "$BYTEROVER_CMD list auth"

    # Query for authentication
    print_step "Querying for 'JWT authentication'..."
    run_command "$BYTEROVER_CMD query 'JWT authentication'"

    # Query with domain filter
    print_step "Querying for 'middleware' in 'api' domain..."
    run_command "$BYTEROVER_CMD query 'middleware' --domain api"

    # Get statistics
    print_step "Getting usage statistics..."
    run_command "$BYTEROVER_CMD stats"
}

# ============================================================================
# Demo: Claude Code Skills
# ============================================================================

demo_skills() {
    print_header "Step 4: Claude Code Skills Integration"

    print_info "Byterover includes Claude Code skills for AI-assisted context management."
    echo ""

    echo -e "${BOLD}Available Skills:${NC}"
    echo ""
    echo -e "  ${CYAN}byterover-capture${NC}  - Capture code patterns and context from conversations"
    echo -e "  ${CYAN}byterover-query${NC}    - Search and retrieve relevant contexts"
    echo -e "  ${CYAN}byterover-list${NC}     - Browse the context tree structure"
    echo -e "  ${CYAN}byterover-curate${NC}   - Add/update context with AI metadata extraction"
    echo -e "  ${CYAN}byterover-stats${NC}    - Display usage statistics and ROI metrics"
    echo ""

    echo -e "${BOLD}Usage in Claude Code:${NC}"
    echo ""
    echo "  When working with Claude Code, you can ask it to:"
    echo ""
    echo -e "  ${DIM}\"Save this JWT validation pattern to context\"${NC}"
    echo -e "  ${DIM}\"How did we implement rate limiting?\"${NC}"
    echo -e "  ${DIM}\"Show me all auth-related contexts\"${NC}"
    echo -e "  ${DIM}\"What contexts do we have?\"${NC}"
    echo ""

    echo -e "${BOLD}Skill Files Location:${NC}"
    echo ""
    echo "  .claude/skills/byterover-capture/SKILL.md"
    echo "  .claude/skills/byterover-query/SKILL.md"
    echo "  .claude/skills/byterover-list/SKILL.md"
    echo "  .claude/skills/byterover-curate/SKILL.md"
    echo "  .claude/skills/byterover-stats/SKILL.md"
    echo ""
}

# ============================================================================
# Demo: Cursor MCP Integration
# ============================================================================

demo_cursor() {
    print_header "Step 5: Cursor MCP Integration"

    print_info "Byterover can run as an MCP server for Cursor IDE integration."
    echo ""

    echo -e "${BOLD}Setup Instructions:${NC}"
    echo ""
    echo "1. Add Byterover to your Cursor MCP configuration:"
    echo ""
    echo -e "${DIM}   Edit: ~/.cursor/mcp_settings.json${NC}"
    echo ""
    cat <<'EOF'
   {
     "mcpServers": {
       "byterover": {
         "command": "npx",
         "args": ["byterover", "serve"]
       }
     }
   }
EOF
    echo ""

    echo "2. Or if using global installation:"
    echo ""
    cat <<'EOF'
   {
     "mcpServers": {
       "byterover": {
         "command": "byterover",
         "args": ["serve"]
       }
     }
   }
EOF
    echo ""

    echo "3. Restart Cursor to activate the MCP server"
    echo ""

    echo -e "${BOLD}Available MCP Tools:${NC}"
    echo ""
    echo -e "  ${CYAN}query_context${NC}   - Search for relevant project knowledge"
    echo -e "  ${CYAN}curate_context${NC}  - Add or update context"
    echo -e "  ${CYAN}list_contexts${NC}   - Browse the context tree"
    echo -e "  ${CYAN}get_context${NC}     - Retrieve a specific context"
    echo -e "  ${CYAN}delete_context${NC}  - Remove a context"
    echo -e "  ${CYAN}get_stats${NC}       - Get usage statistics"
    echo ""

    echo -e "${BOLD}Test the MCP Server:${NC}"
    echo ""
    echo "  Run manually to verify:"
    echo -e "  ${DIM}\$ byterover serve${NC}"
    echo ""
}

# ============================================================================
# Demo Summary
# ============================================================================

demo_summary() {
    print_header "Demo Complete!"

    echo -e "${GREEN}Byterover is now set up and ready to use.${NC}"
    echo ""

    echo -e "${BOLD}Quick Reference:${NC}"
    echo ""
    echo "  # Add new context"
    echo -e "  ${DIM}byterover curate <domain> <topic> --content \"...\"${NC}"
    echo ""
    echo "  # Search contexts"
    echo -e "  ${DIM}byterover query \"your search query\"${NC}"
    echo ""
    echo "  # List all contexts"
    echo -e "  ${DIM}byterover list${NC}"
    echo ""
    echo "  # Get specific context"
    echo -e "  ${DIM}byterover get <domain> <topic>${NC}"
    echo ""
    echo "  # View statistics"
    echo -e "  ${DIM}byterover stats${NC}"
    echo ""
    echo "  # Start MCP server"
    echo -e "  ${DIM}byterover serve${NC}"
    echo ""

    echo -e "${BOLD}Next Steps:${NC}"
    echo ""
    echo "  1. Add your own project-specific contexts"
    echo "  2. Configure Claude Code skills or Cursor MCP"
    echo "  3. Start querying your knowledge base"
    echo ""

    echo -e "${BOLD}Documentation:${NC}"
    echo ""
    echo "  README.md       - Full documentation"
    echo "  .claude/skills/ - Claude Code skill definitions"
    echo ""

    echo -e "${CYAN}Happy coding with Byterover!${NC}"
    echo ""
}

# ============================================================================
# Main Execution
# ============================================================================

main() {
    echo ""
    echo -e "${BOLD}${CYAN}"
    cat <<'BANNER'
  ____        _
 | __ ) _   _| |_ ___ _ __ _____   _____ _ __
 |  _ \| | | | __/ _ \ '__/ _ \ \ / / _ \ '__|
 | |_) | |_| | ||  __/ | | (_) \ V /  __/ |
 |____/ \__, |\__\___|_|  \___/ \_/ \___|_|
        |___/
BANNER
    echo -e "${NC}"
    echo -e "${DIM}Context Intelligence for AI-Assisted Development${NC}"
    echo ""

    check_prerequisites
    demo_init
    demo_populate
    demo_cli
    demo_skills
    demo_cursor
    demo_summary
}

# Run the demo
main "$@"
