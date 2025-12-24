/**
 * Byterover Core Types
 * Defines all TypeScript interfaces for the Context Intelligence system
 */

/**
 * Context Node - The fundamental unit of knowledge in the Byterover system.
 * Represents a single piece of context about code, architecture, or domain knowledge.
 */
export interface ContextNode {
  /** Unique identifier (UUID v4) */
  id: string;
  /** Domain category (e.g., "auth", "api", "database") */
  domain: string;
  /** Specific topic within the domain (e.g., "jwt-flow", "rate-limiting") */
  topic: string;
  /** Main content in Markdown format */
  content: string;
  /** AI-generated summary of the content */
  summary?: string;
  /** Metadata about this context */
  metadata: ContextMetadata;
  /** IDs of related context nodes */
  relatedContexts?: string[];
}

/**
 * Metadata associated with a ContextNode.
 * Contains tracking, versioning, and classification information.
 */
export interface ContextMetadata {
  /** User and auto-generated classification tags */
  tags: string[];
  /** Original source file path if extracted from code */
  sourceFile?: string;
  /** Programming language if applicable */
  language?: string;
  /** ISO 8601 timestamp of creation */
  createdAt: string;
  /** ISO 8601 timestamp of last update */
  updatedAt: string;
  /** Version number for conflict resolution */
  version: number;
  /** SHA-256 hash of content for deduplication */
  contentHash: string;
  /** Number of times this context has been retrieved */
  usageCount: number;
}

/**
 * Query parameters for searching the context tree.
 */
export interface SearchQuery {
  /** Search query string (keywords or phrases) */
  query: string;
  /** Optional: Filter by specific domains */
  domains?: string[];
  /** Optional: Filter by specific tags */
  tags?: string[];
  /** Optional: Maximum number of results to return (default: 10) */
  limit?: number;
}

/**
 * Result of a search operation.
 * Contains the matched context and relevance information.
 */
export interface SearchResult {
  /** The matched context node */
  context: ContextNode;
  /** Relevance score (higher is better) */
  score: number;
  /** Terms from the query that matched */
  matchedTerms: string[];
}

/**
 * Input for creating or updating a context node.
 */
export interface CurateInput {
  /** Domain category for the context */
  domain: string;
  /** Specific topic within the domain */
  topic: string;
  /** Main content in Markdown format */
  content: string;
  /** Optional classification tags */
  tags?: string[];
  /** Optional source file path */
  sourceFile?: string;
  /** Optional programming language */
  language?: string;
}

/**
 * Statistics about the context tree.
 */
export interface TreeStats {
  /** Total number of context nodes */
  totalContexts: number;
  /** Total number of unique domains */
  totalDomains: number;
  /** Total number of context retrievals across all nodes */
  totalRetrievals: number;
  /** Count of contexts per domain */
  contextsByDomain: Record<string, number>;
  /** Most frequently used tags */
  topTags: Array<{ tag: string; count: number }>;
}

/**
 * Storage layer interface for persistence operations.
 */
export interface StorageAdapter {
  /** Read a context from storage */
  read(domain: string, topic: string): Promise<ContextNode | null>;
  /** Write a context to storage */
  write(context: ContextNode): Promise<void>;
  /** Delete a context from storage */
  delete(domain: string, topic: string): Promise<boolean>;
  /** List all domains */
  listDomains(): Promise<string[]>;
  /** List all topics in a domain */
  listTopics(domain: string): Promise<string[]>;
  /** Check if a context exists */
  exists(domain: string, topic: string): Promise<boolean>;
  /** Ensure storage directory exists */
  ensureDir(path: string): Promise<void>;
}
