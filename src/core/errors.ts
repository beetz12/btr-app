/**
 * Byterover Custom Error Classes
 * Provides specific error types for better error handling and debugging.
 */

/**
 * Base error class for all Byterover errors.
 * Provides consistent error structure and code identification.
 */
export class ByteroverError extends Error {
  /** Error code for programmatic handling */
  public readonly code: string;
  /** Original error that caused this error, if any */
  public readonly cause?: Error;

  constructor(message: string, code: string, cause?: Error) {
    super(message);
    this.name = 'ByteroverError';
    this.code = code;
    this.cause = cause;

    // Maintains proper stack trace for where error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Returns a JSON representation of the error.
   */
  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      cause: this.cause?.message,
      stack: this.stack,
    };
  }
}

/**
 * Thrown when a requested context node is not found.
 */
export class ContextNotFoundError extends ByteroverError {
  /** The domain that was searched */
  public readonly domain: string;
  /** The topic that was searched */
  public readonly topic: string;

  constructor(domain: string, topic: string) {
    super(
      `Context not found: ${domain}/${topic}`,
      'CONTEXT_NOT_FOUND'
    );
    this.name = 'ContextNotFoundError';
    this.domain = domain;
    this.topic = topic;
  }
}

/**
 * Thrown when a requested domain does not exist.
 */
export class DomainNotFoundError extends ByteroverError {
  /** The domain that was not found */
  public readonly domain: string;

  constructor(domain: string) {
    super(
      `Domain not found: ${domain}`,
      'DOMAIN_NOT_FOUND'
    );
    this.name = 'DomainNotFoundError';
    this.domain = domain;
  }
}

/**
 * Thrown when a storage operation fails.
 */
export class StorageError extends ByteroverError {
  /** The operation that failed */
  public readonly operation: 'read' | 'write' | 'delete' | 'list' | 'init';
  /** The path involved in the operation */
  public readonly path?: string;

  constructor(
    operation: 'read' | 'write' | 'delete' | 'list' | 'init',
    message: string,
    path?: string,
    cause?: Error
  ) {
    super(
      `Storage ${operation} failed: ${message}`,
      'STORAGE_ERROR',
      cause
    );
    this.name = 'StorageError';
    this.operation = operation;
    this.path = path;
  }
}

/**
 * Thrown when input validation fails.
 */
export class ValidationError extends ByteroverError {
  /** The field that failed validation */
  public readonly field?: string;
  /** The value that failed validation */
  public readonly value?: unknown;

  constructor(message: string, field?: string, value?: unknown) {
    super(
      field ? `Validation failed for '${field}': ${message}` : `Validation failed: ${message}`,
      'VALIDATION_ERROR'
    );
    this.name = 'ValidationError';
    this.field = field;
    this.value = value;
  }
}

/**
 * Thrown when there's a duplicate context (same domain/topic combination).
 */
export class DuplicateContextError extends ByteroverError {
  /** The domain of the duplicate */
  public readonly domain: string;
  /** The topic of the duplicate */
  public readonly topic: string;

  constructor(domain: string, topic: string) {
    super(
      `Context already exists: ${domain}/${topic}. Use update to modify existing contexts.`,
      'DUPLICATE_CONTEXT'
    );
    this.name = 'DuplicateContextError';
    this.domain = domain;
    this.topic = topic;
  }
}

/**
 * Type guard to check if an error is a ByteroverError.
 */
export function isByteroverError(error: unknown): error is ByteroverError {
  return error instanceof ByteroverError;
}

/**
 * Type guard to check if an error is a ContextNotFoundError.
 */
export function isContextNotFoundError(error: unknown): error is ContextNotFoundError {
  return error instanceof ContextNotFoundError;
}

/**
 * Type guard to check if an error is a StorageError.
 */
export function isStorageError(error: unknown): error is StorageError {
  return error instanceof StorageError;
}

/**
 * Type guard to check if an error is a ValidationError.
 */
export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}
