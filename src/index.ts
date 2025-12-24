/**
 * Byterover - Context Intelligence for AI-Assisted Development
 *
 * This module exports all public APIs for programmatic usage of Byterover.
 *
 * @packageDocumentation
 */

// ============================================================================
// Core Module Exports
// ============================================================================

// Types
export type {
  ContextNode,
  ContextMetadata,
  SearchQuery,
  SearchResult,
  CurateInput,
  TreeStats,
  StorageAdapter,
} from './core/index.js';

// Errors
export {
  ByteroverError,
  ContextNotFoundError,
  DomainNotFoundError,
  StorageError,
  ValidationError,
  DuplicateContextError,
  isByteroverError,
  isContextNotFoundError,
  isStorageError,
  isValidationError,
} from './core/index.js';

// Storage
export {
  JsonStorage,
  createStorage,
  getDefaultStoragePath,
} from './core/index.js';

// Context Tree
export {
  ContextTree,
  createContextTree,
} from './core/index.js';

// ============================================================================
// MCP Module Exports
// ============================================================================

// Tool definitions and schemas
export {
  TOOL_DEFINITIONS,
  QueryContextSchema,
  CurateContextSchema,
  ListContextsSchema,
  GetContextSchema,
  DeleteContextSchema,
} from './mcp/index.js';

// Tool argument types
export type {
  QueryContextArgs,
  CurateContextArgs,
  ListContextsArgs,
  GetContextArgs,
  DeleteContextArgs,
  DomainInfo,
  TopicInfo,
  ListResult,
  DeleteResult,
} from './mcp/index.js';

// Server implementations
export {
  createStdioMcpServer,
  createInProcessMcpTools,
  createInitializedMcpTools,
} from './mcp/index.js';

export type { InProcessMcpTools } from './mcp/index.js';

// ============================================================================
// Agent Module Exports (Future)
// ============================================================================

// Agent functionality will be exported here when available
// export * from './agent/index.js';
