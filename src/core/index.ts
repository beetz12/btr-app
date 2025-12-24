/**
 * Byterover Core Module
 * Exports all core functionality for the Context Intelligence system.
 */

// Types
export type {
  ContextNode,
  ContextMetadata,
  SearchQuery,
  SearchResult,
  CurateInput,
  TreeStats,
  StorageAdapter,
} from './types.js';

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
} from './errors.js';

// Storage
export {
  JsonStorage,
  createStorage,
  getDefaultStoragePath,
} from './storage.js';

// Context Tree
export {
  ContextTree,
  createContextTree,
} from './context-tree.js';
