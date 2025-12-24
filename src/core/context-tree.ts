/**
 * Byterover Context Tree
 * Main class for managing context nodes with CRUD operations,
 * search, and statistics.
 */

import { createHash } from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import type {
  ContextNode,
  ContextMetadata,
  CurateInput,
  SearchQuery,
  SearchResult,
  TreeStats,
} from './types.js';
import { JsonStorage, createStorage } from './storage.js';
import {
  ContextNotFoundError,
  DomainNotFoundError,
  ValidationError,
} from './errors.js';

/**
 * ContextTree manages the hierarchical storage and retrieval of context nodes.
 * Provides CRUD operations, keyword-based search, and usage statistics.
 */
export class ContextTree {
  private storage: JsonStorage;
  private initialized: boolean = false;

  /**
   * Creates a new ContextTree instance.
   * @param storagePath - Optional custom storage path
   */
  constructor(storagePath?: string) {
    this.storage = createStorage(storagePath);
  }

  /**
   * Initializes the context tree storage.
   * Must be called before any other operations.
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    await this.storage.initialize();
    this.initialized = true;
  }

  /**
   * Ensures the tree is initialized before operations.
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        'ContextTree not initialized. Call initialize() first.'
      );
    }
  }

  /**
   * Creates or updates a context node.
   * @param input - The context data to curate
   * @returns The created or updated context node
   */
  async curate(input: CurateInput): Promise<ContextNode> {
    this.ensureInitialized();
    this.validateCurateInput(input);

    const now = new Date().toISOString();
    const contentHash = this.hashContent(input.content);
    const normalizedDomain = this.normalizeName(input.domain);
    const normalizedTopic = this.normalizeName(input.topic);

    // Check for existing context
    const existing = await this.storage.read(normalizedDomain, normalizedTopic);

    if (existing) {
      // Update existing context
      const updated: ContextNode = {
        ...existing,
        content: input.content,
        metadata: {
          ...existing.metadata,
          tags: this.mergeTags(existing.metadata.tags, input.tags || []),
          sourceFile: input.sourceFile ?? existing.metadata.sourceFile,
          language: input.language ?? existing.metadata.language,
          updatedAt: now,
          version: existing.metadata.version + 1,
          contentHash,
        },
      };

      await this.storage.write(updated);
      return updated;
    }

    // Create new context
    const metadata: ContextMetadata = {
      tags: this.normalizeTags(input.tags || []),
      sourceFile: input.sourceFile,
      language: input.language,
      createdAt: now,
      updatedAt: now,
      version: 1,
      contentHash,
      usageCount: 0,
    };

    const context: ContextNode = {
      id: uuidv4(),
      domain: normalizedDomain,
      topic: normalizedTopic,
      content: input.content,
      metadata,
      relatedContexts: [],
    };

    await this.storage.write(context);
    return context;
  }

  /**
   * Retrieves a context node by domain and topic.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns The context node or null if not found
   */
  async get(domain: string, topic: string): Promise<ContextNode | null> {
    this.ensureInitialized();

    const normalizedDomain = this.normalizeName(domain);
    const normalizedTopic = this.normalizeName(topic);

    return this.storage.read(normalizedDomain, normalizedTopic);
  }

  /**
   * Retrieves a context node and throws if not found.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns The context node
   * @throws ContextNotFoundError if not found
   */
  async getOrThrow(domain: string, topic: string): Promise<ContextNode> {
    const context = await this.get(domain, topic);
    if (!context) {
      throw new ContextNotFoundError(domain, topic);
    }
    return context;
  }

  /**
   * Deletes a context node.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns True if deleted, false if not found
   */
  async delete(domain: string, topic: string): Promise<boolean> {
    this.ensureInitialized();

    const normalizedDomain = this.normalizeName(domain);
    const normalizedTopic = this.normalizeName(topic);

    return this.storage.delete(normalizedDomain, normalizedTopic);
  }

  /**
   * Searches for contexts matching the query.
   * Uses keyword-based matching with scoring based on term frequency.
   * @param query - Search query parameters
   * @returns Array of search results sorted by score
   */
  async search(query: SearchQuery): Promise<SearchResult[]> {
    this.ensureInitialized();

    if (!query.query || query.query.trim().length === 0) {
      return [];
    }

    const limit = query.limit ?? 10;
    const searchTerms = this.tokenize(query.query);

    if (searchTerms.length === 0) {
      return [];
    }

    const allContexts = await this.storage.readAll();
    const results: SearchResult[] = [];

    for (const context of allContexts) {
      // Apply domain filter
      if (query.domains && query.domains.length > 0) {
        if (!query.domains.some((d) =>
          this.normalizeName(d) === context.domain
        )) {
          continue;
        }
      }

      // Apply tag filter
      if (query.tags && query.tags.length > 0) {
        const contextTags = context.metadata.tags.map((t) => t.toLowerCase());
        if (!query.tags.some((t) => contextTags.includes(t.toLowerCase()))) {
          continue;
        }
      }

      // Calculate match score
      const { score, matchedTerms } = this.calculateScore(context, searchTerms);

      if (score > 0) {
        results.push({
          context,
          score,
          matchedTerms,
        });
      }
    }

    // Sort by score descending and limit results
    return results
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  /**
   * Lists all domains in the context tree.
   * @returns Array of domain names
   */
  async listDomains(): Promise<string[]> {
    this.ensureInitialized();
    return this.storage.listDomains();
  }

  /**
   * Lists all topics in a domain.
   * @param domain - The domain to list topics from
   * @returns Array of topic names
   * @throws DomainNotFoundError if domain doesn't exist
   */
  async listTopics(domain: string): Promise<string[]> {
    this.ensureInitialized();

    const normalizedDomain = this.normalizeName(domain);
    const domains = await this.storage.listDomains();

    if (!domains.includes(normalizedDomain)) {
      // Check if there are any topics - domain might be empty but valid
      const topics = await this.storage.listTopics(normalizedDomain);
      if (topics.length === 0) {
        throw new DomainNotFoundError(domain);
      }
    }

    return this.storage.listTopics(normalizedDomain);
  }

  /**
   * Lists all context nodes.
   * @returns Array of all context nodes
   */
  async listAll(): Promise<ContextNode[]> {
    this.ensureInitialized();
    return this.storage.readAll();
  }

  /**
   * Gets statistics about the context tree.
   * @returns Tree statistics
   */
  async getStats(): Promise<TreeStats> {
    this.ensureInitialized();

    const allContexts = await this.storage.readAll();
    const domains = await this.storage.listDomains();

    // Count contexts by domain
    const contextsByDomain: Record<string, number> = {};
    for (const domain of domains) {
      contextsByDomain[domain] = 0;
    }

    // Aggregate stats
    let totalRetrievals = 0;
    const tagCounts: Record<string, number> = {};

    for (const context of allContexts) {
      // Count by domain
      if (contextsByDomain[context.domain] !== undefined) {
        contextsByDomain[context.domain]++;
      } else {
        contextsByDomain[context.domain] = 1;
      }

      // Sum retrievals
      totalRetrievals += context.metadata.usageCount;

      // Count tags
      for (const tag of context.metadata.tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    // Get top tags
    const topTags = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalContexts: allContexts.length,
      totalDomains: domains.length,
      totalRetrievals,
      contextsByDomain,
      topTags,
    };
  }

  /**
   * Increments the usage count for a context.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   */
  async incrementUsage(domain: string, topic: string): Promise<void> {
    this.ensureInitialized();

    const normalizedDomain = this.normalizeName(domain);
    const normalizedTopic = this.normalizeName(topic);

    const context = await this.storage.read(normalizedDomain, normalizedTopic);
    if (!context) {
      return; // Silently ignore if context doesn't exist
    }

    const updated: ContextNode = {
      ...context,
      metadata: {
        ...context.metadata,
        usageCount: context.metadata.usageCount + 1,
        updatedAt: new Date().toISOString(),
      },
    };

    await this.storage.write(updated);
  }

  /**
   * Adds related context references.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @param relatedIds - IDs of related contexts to add
   */
  async addRelatedContexts(
    domain: string,
    topic: string,
    relatedIds: string[]
  ): Promise<ContextNode> {
    this.ensureInitialized();

    const context = await this.getOrThrow(domain, topic);

    const existingRelated = new Set(context.relatedContexts || []);
    for (const id of relatedIds) {
      existingRelated.add(id);
    }

    const updated: ContextNode = {
      ...context,
      relatedContexts: Array.from(existingRelated),
      metadata: {
        ...context.metadata,
        updatedAt: new Date().toISOString(),
      },
    };

    await this.storage.write(updated);
    return updated;
  }

  /**
   * Validates curate input.
   */
  private validateCurateInput(input: CurateInput): void {
    if (!input.domain || input.domain.trim().length === 0) {
      throw new ValidationError('Domain is required', 'domain', input.domain);
    }

    if (!input.topic || input.topic.trim().length === 0) {
      throw new ValidationError('Topic is required', 'topic', input.topic);
    }

    if (!input.content || input.content.trim().length === 0) {
      throw new ValidationError('Content is required', 'content', input.content);
    }

    // Validate domain and topic format (alphanumeric, hyphens, underscores)
    const namePattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
    if (!namePattern.test(input.domain.trim())) {
      throw new ValidationError(
        'Domain must start with alphanumeric and contain only alphanumeric, hyphens, or underscores',
        'domain',
        input.domain
      );
    }

    if (!namePattern.test(input.topic.trim())) {
      throw new ValidationError(
        'Topic must start with alphanumeric and contain only alphanumeric, hyphens, or underscores',
        'topic',
        input.topic
      );
    }
  }

  /**
   * Normalizes a name (domain or topic) to lowercase.
   */
  private normalizeName(name: string): string {
    return name.trim().toLowerCase();
  }

  /**
   * Normalizes tags to lowercase and removes duplicates.
   */
  private normalizeTags(tags: string[]): string[] {
    const normalized = new Set(
      tags
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0)
    );
    return Array.from(normalized).sort();
  }

  /**
   * Merges existing tags with new tags.
   */
  private mergeTags(existing: string[], newTags: string[]): string[] {
    return this.normalizeTags([...existing, ...newTags]);
  }

  /**
   * Generates SHA-256 hash of content.
   */
  private hashContent(content: string): string {
    return createHash('sha256').update(content).digest('hex');
  }

  /**
   * Tokenizes a search query into terms.
   */
  private tokenize(query: string): string[] {
    return query
      .toLowerCase()
      .split(/\s+/)
      .map((term) => term.replace(/[^\w-]/g, ''))
      .filter((term) => term.length >= 2);
  }

  /**
   * Calculates search score for a context.
   */
  private calculateScore(
    context: ContextNode,
    searchTerms: string[]
  ): { score: number; matchedTerms: string[] } {
    const matchedTerms: string[] = [];
    let score = 0;

    // Create searchable text from context
    const domainText = context.domain.toLowerCase();
    const topicText = context.topic.toLowerCase();
    const contentText = context.content.toLowerCase();
    const tagText = context.metadata.tags.join(' ').toLowerCase();
    const summaryText = (context.summary || '').toLowerCase();

    for (const term of searchTerms) {
      let termScore = 0;
      let matched = false;

      // Exact match in domain (highest weight)
      if (domainText.includes(term)) {
        termScore += 10;
        matched = true;
      }

      // Exact match in topic (high weight)
      if (topicText.includes(term)) {
        termScore += 8;
        matched = true;
      }

      // Match in tags (medium-high weight)
      if (tagText.includes(term)) {
        termScore += 6;
        matched = true;
      }

      // Match in summary (medium weight)
      if (summaryText.includes(term)) {
        termScore += 4;
        matched = true;
      }

      // Match in content (base weight with frequency bonus)
      const contentMatches = (contentText.match(new RegExp(term, 'g')) || []).length;
      if (contentMatches > 0) {
        // Base score + diminishing returns for frequency
        termScore += 2 + Math.min(contentMatches * 0.5, 3);
        matched = true;
      }

      if (matched) {
        matchedTerms.push(term);
        score += termScore;
      }
    }

    // Bonus for matching multiple terms
    if (matchedTerms.length > 1) {
      score *= 1 + (matchedTerms.length * 0.1);
    }

    // Small boost based on usage count (popularity)
    score += Math.min(context.metadata.usageCount * 0.1, 2);

    return { score, matchedTerms };
  }

  /**
   * Gets the storage path.
   */
  getStoragePath(): string {
    return this.storage.getBasePath();
  }
}

/**
 * Creates a new ContextTree instance.
 * @param storagePath - Optional custom storage path
 */
export function createContextTree(storagePath?: string): ContextTree {
  return new ContextTree(storagePath);
}
