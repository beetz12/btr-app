# Custom Error Classes Pattern - Structured Error Handling for Node.js

## Overview

This pattern provides a hierarchy of custom error classes that enable structured, consistent error handling throughout your application. By extending a base `AppError` class, each error type carries its own HTTP status code, error code, and contextual information, making error handling predictable and debugging straightforward.

## Key Implementation Details

- **Base AppError class**: Foundation for all custom errors with code, message, and statusCode
- **Specific error subclasses**: Purpose-built errors for common scenarios
- **Operational vs Programming errors**: Distinguish between expected and unexpected errors
- **Error serialization**: Consistent JSON representation for API responses
- **Express middleware integration**: Centralized error handling

## Complete TypeScript Implementation

```typescript
// src/errors/app-error.ts

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  constructor(
    code: string,
    message: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    details?: Record<string, unknown>
  ) {
    super(message);

    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.details = details;
    this.timestamp = new Date();

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor);

    // Set the prototype explicitly for instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }

  toJSON() {
    return {
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      timestamp: this.timestamp.toISOString(),
    };
  }
}

// Validation errors (400)
export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('VALIDATION_ERROR', message, 400, true, details);
  }
}

// Resource not found (404)
export class NotFoundError extends AppError {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier
      ? `${resource} with identifier '${identifier}' not found`
      : `${resource} not found`;
    super('NOT_FOUND', message, 404, true, { resource, identifier });
  }
}

// Authentication required (401)
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Authentication required') {
    super('UNAUTHORIZED', message, 401, true);
  }
}

// Permission denied (403)
export class ForbiddenError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action') {
    super('FORBIDDEN', message, 403, true);
  }
}

// Conflict error (409)
export class ConflictError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super('CONFLICT', message, 409, true, details);
  }
}

// Rate limit exceeded (429)
export class RateLimitError extends AppError {
  constructor(retryAfter?: number) {
    super('RATE_LIMITED', 'Too many requests, please try again later', 429, true, {
      retryAfter,
    });
  }
}

// Internal server error (500)
export class InternalError extends AppError {
  constructor(message: string = 'An unexpected error occurred') {
    super('INTERNAL_ERROR', message, 500, false);
  }
}

// Database error (500)
export class DatabaseError extends AppError {
  constructor(operation: string, originalError?: Error) {
    super('DATABASE_ERROR', `Database operation failed: ${operation}`, 500, false, {
      operation,
      originalMessage: originalError?.message,
    });
  }
}
```

```typescript
// src/middleware/error-handler.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app-error';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  // Log error details
  console.error({
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Handle known operational errors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.toJSON(),
    });
  }

  // Handle unknown errors (programming errors)
  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : err.message,
    },
  });
}
```

## Usage Examples

```typescript
// In service layer
import { NotFoundError, ValidationError, ConflictError } from '../errors/app-error';

async function getUserById(id: string) {
  const user = await db.users.findById(id);

  if (!user) {
    throw new NotFoundError('User', id);
  }

  return user;
}

async function createUser(data: CreateUserDto) {
  // Validation error with field details
  if (!data.email || !isValidEmail(data.email)) {
    throw new ValidationError('Invalid email format', {
      field: 'email',
      received: data.email,
    });
  }

  // Conflict error for duplicates
  const existing = await db.users.findByEmail(data.email);
  if (existing) {
    throw new ConflictError('A user with this email already exists', {
      field: 'email',
    });
  }

  return db.users.create(data);
}

// In controller layer
async function handleGetUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await getUserById(req.params.id);
    res.json({ success: true, data: user });
  } catch (error) {
    next(error); // Pass to error handler middleware
  }
}

// In Express app setup
import { errorHandler } from './middleware/error-handler';

app.use('/api/users', userRoutes);
app.use(errorHandler); // Must be last middleware
```

## Benefits

1. **Structured Errors**: Each error type has consistent properties and behavior
2. **HTTP Status Mapping**: Errors automatically map to appropriate HTTP status codes
3. **Operational Awareness**: Distinguish between bugs and expected error conditions
4. **Rich Context**: Include relevant details for debugging without exposing internals
5. **Type Safety**: Full TypeScript support with instanceof checks
6. **Centralized Handling**: Single middleware handles all error formatting
7. **Stack Traces**: Proper stack traces maintained for debugging
8. **JSON Serialization**: Clean JSON output for API responses

---
**Tags:** errors, error-handling, typescript, express, middleware, exceptions
**Language:** TypeScript
**Created:** 2025-12-28
**Estimated Time Saved:** 35 minutes per implementation
