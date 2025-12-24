/**
 * Byterover Storage Layer
 * Provides JSON file-based persistence for context nodes.
 * Storage path: ~/.byterover/tree/
 * File structure: domain/topic.json
 */

import { promises as fs } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import type { ContextNode, StorageAdapter } from './types.js';
import { StorageError } from './errors.js';

/** Default storage base path */
const DEFAULT_STORAGE_PATH = join(homedir(), '.byterover', 'tree');

/**
 * JSON file-based storage adapter for context nodes.
 * Stores each context as a separate JSON file organized by domain.
 */
export class JsonStorage implements StorageAdapter {
  private readonly basePath: string;
  private initialized: boolean = false;

  /**
   * Creates a new JsonStorage instance.
   * @param basePath - Base path for storage (defaults to ~/.byterover/tree/)
   */
  constructor(basePath: string = DEFAULT_STORAGE_PATH) {
    this.basePath = basePath;
  }

  /**
   * Gets the full file path for a context.
   */
  private getFilePath(domain: string, topic: string): string {
    // Sanitize domain and topic to prevent directory traversal
    const safeDomain = this.sanitizeName(domain);
    const safeTopic = this.sanitizeName(topic);
    return join(this.basePath, safeDomain, `${safeTopic}.json`);
  }

  /**
   * Gets the directory path for a domain.
   */
  private getDomainPath(domain: string): string {
    const safeDomain = this.sanitizeName(domain);
    return join(this.basePath, safeDomain);
  }

  /**
   * Sanitizes a name to prevent directory traversal and invalid characters.
   */
  private sanitizeName(name: string): string {
    return name
      .replace(/\.\./g, '') // Remove parent directory references
      .replace(/[/\\:*?"<>|]/g, '-') // Replace invalid characters
      .trim()
      .toLowerCase();
  }

  /**
   * Ensures the storage base directory exists.
   * Must be called before any other operations.
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      await this.ensureDir(this.basePath);
      this.initialized = true;
    } catch (error) {
      throw new StorageError(
        'init',
        'Failed to initialize storage directory',
        this.basePath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Ensures a directory exists, creating it if necessary.
   * @param path - Directory path to ensure exists
   */
  async ensureDir(path: string): Promise<void> {
    try {
      await fs.mkdir(path, { recursive: true });
    } catch (error) {
      throw new StorageError(
        'init',
        `Failed to create directory: ${path}`,
        path,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Reads a context node from storage.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns The context node or null if not found
   */
  async read(domain: string, topic: string): Promise<ContextNode | null> {
    const filePath = this.getFilePath(domain, topic);

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      const context = JSON.parse(data) as ContextNode;
      return context;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return null;
      }

      throw new StorageError(
        'read',
        `Failed to read context: ${domain}/${topic}`,
        filePath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Writes a context node to storage.
   * @param context - The context node to write
   */
  async write(context: ContextNode): Promise<void> {
    const filePath = this.getFilePath(context.domain, context.topic);
    const dirPath = dirname(filePath);

    try {
      // Ensure domain directory exists
      await this.ensureDir(dirPath);

      // Write context as formatted JSON
      const data = JSON.stringify(context, null, 2);
      await fs.writeFile(filePath, data, 'utf-8');
    } catch (error) {
      throw new StorageError(
        'write',
        `Failed to write context: ${context.domain}/${context.topic}`,
        filePath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Deletes a context node from storage.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns True if deleted, false if not found
   */
  async delete(domain: string, topic: string): Promise<boolean> {
    const filePath = this.getFilePath(domain, topic);

    try {
      await fs.unlink(filePath);

      // Try to clean up empty domain directory
      const domainPath = this.getDomainPath(domain);
      try {
        const files = await fs.readdir(domainPath);
        if (files.length === 0) {
          await fs.rmdir(domainPath);
        }
      } catch {
        // Ignore cleanup errors
      }

      return true;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return false;
      }

      throw new StorageError(
        'delete',
        `Failed to delete context: ${domain}/${topic}`,
        filePath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Lists all domains in storage.
   * @returns Array of domain names
   */
  async listDomains(): Promise<string[]> {
    try {
      const entries = await fs.readdir(this.basePath, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .sort();
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return [];
      }

      throw new StorageError(
        'list',
        'Failed to list domains',
        this.basePath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Lists all topics in a domain.
   * @param domain - The domain to list topics from
   * @returns Array of topic names (without .json extension)
   */
  async listTopics(domain: string): Promise<string[]> {
    const domainPath = this.getDomainPath(domain);

    try {
      const entries = await fs.readdir(domainPath, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
        .map((entry) => entry.name.replace(/\.json$/, ''))
        .sort();
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return [];
      }

      throw new StorageError(
        'list',
        `Failed to list topics for domain: ${domain}`,
        domainPath,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Checks if a context exists in storage.
   * @param domain - The domain of the context
   * @param topic - The topic of the context
   * @returns True if the context exists
   */
  async exists(domain: string, topic: string): Promise<boolean> {
    const filePath = this.getFilePath(domain, topic);

    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Reads all contexts from storage.
   * @returns Array of all context nodes
   */
  async readAll(): Promise<ContextNode[]> {
    const contexts: ContextNode[] = [];
    const domains = await this.listDomains();

    for (const domain of domains) {
      const topics = await this.listTopics(domain);
      for (const topic of topics) {
        const context = await this.read(domain, topic);
        if (context) {
          contexts.push(context);
        }
      }
    }

    return contexts;
  }

  /**
   * Gets storage statistics.
   * @returns Object with storage stats
   */
  async getStorageStats(): Promise<{
    totalFiles: number;
    totalDomains: number;
    totalSize: number;
  }> {
    let totalFiles = 0;
    let totalSize = 0;

    const domains = await this.listDomains();

    for (const domain of domains) {
      const domainPath = this.getDomainPath(domain);
      const topics = await this.listTopics(domain);

      for (const topic of topics) {
        totalFiles++;
        try {
          const filePath = join(domainPath, `${topic}.json`);
          const stats = await fs.stat(filePath);
          totalSize += stats.size;
        } catch {
          // Ignore stat errors
        }
      }
    }

    return {
      totalFiles,
      totalDomains: domains.length,
      totalSize,
    };
  }

  /**
   * Checks if an error is a file not found error.
   */
  private isNotFoundError(error: unknown): boolean {
    return (
      error instanceof Error &&
      'code' in error &&
      (error as NodeJS.ErrnoException).code === 'ENOENT'
    );
  }

  /**
   * Gets the base storage path.
   */
  getBasePath(): string {
    return this.basePath;
  }
}

/**
 * Creates a new storage instance with the default path.
 */
export function createStorage(basePath?: string): JsonStorage {
  return new JsonStorage(basePath);
}

/**
 * Gets the default storage path.
 */
export function getDefaultStoragePath(): string {
  return DEFAULT_STORAGE_PATH;
}
