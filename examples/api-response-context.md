# Standardized API Response Format - Consistent JSON API Responses

## Overview

This pattern establishes a consistent structure for all API responses, making it easier for frontend developers to handle responses and for backend developers to maintain uniformity. Every response follows the same shape, whether successful or failed, with proper typing and helper functions.

## Key Implementation Details

- **Generic ApiResponse<T>**: Type-safe wrapper for any data type
- **Consistent structure**: Same response shape for success and error cases
- **Standard error codes**: Predefined error codes for common scenarios
- **Helper functions**: Simple functions to create properly formatted responses
- **HTTP status alignment**: Error codes map to appropriate HTTP status codes

## Complete TypeScript Implementation

```typescript
// src/types/api-response.ts

// Standard error codes used across the application
export const ErrorCodes = {
  // Client errors (4xx)
  INVALID_INPUT: 'INVALID_INPUT',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',

  // Server errors (5xx)
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  DATABASE_ERROR: 'DATABASE_ERROR',
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];

// Map error codes to HTTP status codes
export const ErrorCodeToStatus: Record<ErrorCode, number> = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
  DATABASE_ERROR: 500,
};

// Generic API response interface
export interface ApiResponse<T = null> {
  success: boolean;
  data: T | null;
  error: {
    code: ErrorCode;
    message: string;
    details?: Record<string, unknown>;
  } | null;
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

// Helper function for success responses
export function success<T>(data: T, meta?: ApiResponse<T>['meta']): ApiResponse<T> {
  return {
    success: true,
    data,
    error: null,
    meta: {
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };
}

// Helper function for error responses
export function error(
  code: ErrorCode,
  message: string,
  details?: Record<string, unknown>
): ApiResponse<null> {
  return {
    success: false,
    data: null,
    error: {
      code,
      message,
      details,
    },
    meta: {
      timestamp: new Date().toISOString(),
    },
  };
}

// Helper for paginated responses
export function paginated<T>(
  data: T[],
  page: number,
  limit: number,
  total: number
): ApiResponse<T[]> {
  return success(data, {
    timestamp: new Date().toISOString(),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
}
```

## Usage Examples

```typescript
// src/controllers/user.controller.ts
import { Request, Response } from 'express';
import { success, error, paginated, ErrorCodes, ErrorCodeToStatus } from '../types/api-response';

// Successful response with data
export async function getUser(req: Request, res: Response) {
  const user = await userService.findById(req.params.id);

  if (!user) {
    const response = error(ErrorCodes.NOT_FOUND, 'User not found');
    return res.status(ErrorCodeToStatus.NOT_FOUND).json(response);
  }

  return res.json(success(user));
}

// Paginated list response
export async function listUsers(req: Request, res: Response) {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;

  const { users, total } = await userService.findAll({ page, limit });

  return res.json(paginated(users, page, limit, total));
}

// Error response with validation details
export async function createUser(req: Request, res: Response) {
  const validation = validateUserInput(req.body);

  if (!validation.success) {
    const response = error(
      ErrorCodes.INVALID_INPUT,
      'Validation failed',
      { fields: validation.errors }
    );
    return res.status(400).json(response);
  }

  const user = await userService.create(req.body);
  return res.status(201).json(success(user));
}
```

## Benefits

1. **Consistency**: Frontend always knows the response structure
2. **Type Safety**: Generic typing ensures data matches expected types
3. **Error Handling**: Standardized error codes simplify client-side error handling
4. **Metadata**: Built-in support for pagination, timestamps, and request tracking
5. **Documentation**: Self-documenting API responses
6. **Maintainability**: Single source of truth for response formats

---
**Tags:** api, response, standardization, typescript, express, rest
**Language:** TypeScript
**Created:** 2025-12-28
**Estimated Time Saved:** 25 minutes per implementation
