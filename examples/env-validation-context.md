# Environment Validation Pattern - Type-Safe Configuration with Zod

## Overview

This pattern provides a robust approach to validating environment variables at application startup using Zod. Instead of discovering missing or malformed configuration at runtime, this pattern fails fast with clear error messages, ensuring your application only runs with valid configuration.

## Key Implementation Details

- **Schema-based validation**: Define your expected environment structure with Zod schemas
- **Type transformation**: Automatically convert string env vars to proper types (numbers, booleans)
- **Default values**: Provide sensible defaults where appropriate
- **Fail-fast behavior**: Application crashes immediately with helpful errors if validation fails
- **Type inference**: Get full TypeScript types from your schema

## Complete TypeScript Implementation

```typescript
// src/config/env.ts
import { z } from 'zod';

// Define the environment schema
const envSchema = z.object({
  // Server configuration
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().transform(Number).pipe(z.number().min(1).max(65535)).default('3000'),
  HOST: z.string().default('0.0.0.0'),

  // Database configuration
  DATABASE_URL: z.string().url(),
  DATABASE_POOL_SIZE: z.string().transform(Number).pipe(z.number().min(1).max(100)).default('10'),

  // Authentication
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().default('24h'),

  // External services (optional)
  REDIS_URL: z.string().url().optional(),
  SENTRY_DSN: z.string().url().optional(),

  // Feature flags
  ENABLE_SWAGGER: z.string().transform((val) => val === 'true').default('false'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

// Type inference from schema
export type Env = z.infer<typeof envSchema>;

// Validation function
function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    console.error('Environment validation failed:');
    console.error(result.error.format());
    process.exit(1);
  }

  return result.data;
}

// Export validated environment
export const env = validateEnv();

// Type-safe accessor functions
export const isDevelopment = () => env.NODE_ENV === 'development';
export const isProduction = () => env.NODE_ENV === 'production';
export const isStaging = () => env.NODE_ENV === 'staging';
```

## Usage Examples

```typescript
// In your application entry point (e.g., src/index.ts)
import { env, isDevelopment } from './config/env';

// Access validated, typed configuration
const server = app.listen(env.PORT, env.HOST, () => {
  console.log(`Server running on ${env.HOST}:${env.PORT}`);
});

// Use helper functions for environment checks
if (isDevelopment()) {
  app.use(morgan('dev'));
}

// Database connection with validated URL
const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_SIZE,
});

// Optional services are properly typed
if (env.REDIS_URL) {
  const redis = new Redis(env.REDIS_URL);
}
```

## Benefits

1. **Type Safety**: Full TypeScript inference from your schema - no more `process.env.PORT!` assertions
2. **Early Failure**: Catches configuration errors at startup, not during runtime
3. **Clear Errors**: Zod provides detailed error messages showing exactly what's wrong
4. **Documentation**: The schema serves as living documentation of required configuration
5. **Default Values**: Centralized default management with type-safe fallbacks
6. **Transformation**: Automatic string-to-type conversion for numbers, booleans, etc.
7. **Validation**: Built-in validators for URLs, minimum lengths, enums, and custom rules

---
**Tags:** environment, configuration, validation, zod, typescript, startup
**Language:** TypeScript
**Created:** 2025-12-28
**Estimated Time Saved:** 30 minutes per implementation
