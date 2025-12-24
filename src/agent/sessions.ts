/**
 * Byterover Agent Sessions
 * Provides session persistence for multi-turn agent conversations.
 */

import { promises as fs } from 'node:fs';
import { join, dirname } from 'node:path';
import { homedir } from 'node:os';
import { v4 as uuidv4 } from 'uuid';

/**
 * A single message in a session conversation.
 */
export interface SessionMessage {
  /** The role of the message sender */
  role: 'user' | 'assistant';
  /** The message content */
  content: string;
  /** ISO 8601 timestamp of when the message was added */
  timestamp: string;
}

/**
 * Session data structure representing a conversation with the agent.
 */
export interface AgentSession {
  /** Unique session identifier (UUID) */
  id: string;
  /** ISO 8601 timestamp of session creation */
  createdAt: string;
  /** ISO 8601 timestamp of last update */
  updatedAt: string;
  /** Conversation messages */
  messages: SessionMessage[];
  /** IDs of contexts retrieved during this session */
  contextUsed: string[];
  /** Optional metadata for session */
  metadata?: Record<string, unknown>;
}

/**
 * Options for listing sessions.
 */
export interface ListSessionsOptions {
  /** Maximum number of sessions to return */
  limit?: number;
  /** Sort order by creation date */
  sortOrder?: 'asc' | 'desc';
}

/** Default storage path for sessions */
const DEFAULT_SESSIONS_PATH = join(homedir(), '.byterover', 'sessions');

/**
 * Session manager for persisting agent conversations.
 * Stores sessions as JSON files in the file system.
 */
export class SessionManager {
  private readonly basePath: string;
  private initialized: boolean = false;

  /**
   * Creates a new SessionManager instance.
   *
   * @param basePath - Base path for session storage (defaults to ~/.byterover/sessions)
   */
  constructor(basePath: string = DEFAULT_SESSIONS_PATH) {
    this.basePath = basePath;
  }

  /**
   * Initializes the session storage directory.
   * Must be called before any other operations.
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      await fs.mkdir(this.basePath, { recursive: true });
      this.initialized = true;
    } catch (error) {
      throw new Error(
        `Failed to initialize session storage: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Ensures the manager is initialized.
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('SessionManager not initialized. Call initialize() first.');
    }
  }

  /**
   * Gets the file path for a session.
   */
  private getSessionPath(sessionId: string): string {
    // Sanitize session ID to prevent directory traversal
    const safeId = sessionId.replace(/[^a-zA-Z0-9-]/g, '');
    return join(this.basePath, `${safeId}.json`);
  }

  /**
   * Creates a new session.
   *
   * @param metadata - Optional initial metadata for the session
   * @returns The newly created session
   *
   * @example
   * ```typescript
   * const session = await manager.create();
   * console.log(`New session: ${session.id}`);
   * ```
   */
  async create(metadata?: Record<string, unknown>): Promise<AgentSession> {
    this.ensureInitialized();

    const now = new Date().toISOString();
    const session: AgentSession = {
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
      messages: [],
      contextUsed: [],
      metadata,
    };

    await this.save(session);
    return session;
  }

  /**
   * Gets an existing session by ID.
   *
   * @param sessionId - The session ID to retrieve
   * @returns The session or null if not found
   *
   * @example
   * ```typescript
   * const session = await manager.get('abc-123');
   * if (session) {
   *   console.log(`Found session with ${session.messages.length} messages`);
   * }
   * ```
   */
  async get(sessionId: string): Promise<AgentSession | null> {
    this.ensureInitialized();

    const filePath = this.getSessionPath(sessionId);

    try {
      const data = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(data) as AgentSession;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return null;
      }
      throw new Error(
        `Failed to read session ${sessionId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Updates a session with a new message.
   *
   * @param sessionId - The session ID to update
   * @param message - The message to add
   * @throws Error if session not found
   *
   * @example
   * ```typescript
   * await manager.update(sessionId, {
   *   role: 'user',
   *   content: 'What is the authentication flow?'
   * });
   * ```
   */
  async update(
    sessionId: string,
    message: { role: 'user' | 'assistant'; content: string }
  ): Promise<void> {
    this.ensureInitialized();

    const session = await this.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    const now = new Date().toISOString();
    session.messages.push({
      ...message,
      timestamp: now,
    });
    session.updatedAt = now;

    await this.save(session);
  }

  /**
   * Adds context IDs to the session's contextUsed list.
   *
   * @param sessionId - The session ID to update
   * @param contextIds - Array of context IDs to add
   *
   * @example
   * ```typescript
   * await manager.addContextsUsed(sessionId, ['uuid-1', 'uuid-2']);
   * ```
   */
  async addContextsUsed(sessionId: string, contextIds: string[]): Promise<void> {
    this.ensureInitialized();

    const session = await this.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    // Add unique context IDs
    const existingIds = new Set(session.contextUsed);
    for (const id of contextIds) {
      existingIds.add(id);
    }
    session.contextUsed = Array.from(existingIds);
    session.updatedAt = new Date().toISOString();

    await this.save(session);
  }

  /**
   * Updates session metadata.
   *
   * @param sessionId - The session ID to update
   * @param metadata - Metadata to merge with existing metadata
   *
   * @example
   * ```typescript
   * await manager.updateMetadata(sessionId, { topic: 'auth' });
   * ```
   */
  async updateMetadata(
    sessionId: string,
    metadata: Record<string, unknown>
  ): Promise<void> {
    this.ensureInitialized();

    const session = await this.get(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId}`);
    }

    session.metadata = {
      ...session.metadata,
      ...metadata,
    };
    session.updatedAt = new Date().toISOString();

    await this.save(session);
  }

  /**
   * Lists all sessions.
   *
   * @param options - Optional listing options
   * @returns Array of sessions sorted by update time (newest first by default)
   *
   * @example
   * ```typescript
   * const sessions = await manager.list({ limit: 10 });
   * ```
   */
  async list(options: ListSessionsOptions = {}): Promise<AgentSession[]> {
    this.ensureInitialized();

    const { limit, sortOrder = 'desc' } = options;

    try {
      const entries = await fs.readdir(this.basePath, { withFileTypes: true });
      const sessionFiles = entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
        .map((entry) => entry.name);

      const sessions: AgentSession[] = [];

      for (const file of sessionFiles) {
        try {
          const filePath = join(this.basePath, file);
          const data = await fs.readFile(filePath, 'utf-8');
          sessions.push(JSON.parse(data) as AgentSession);
        } catch {
          // Skip invalid session files
          continue;
        }
      }

      // Sort by updatedAt
      sessions.sort((a, b) => {
        const dateA = new Date(a.updatedAt).getTime();
        const dateB = new Date(b.updatedAt).getTime();
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      });

      // Apply limit
      if (limit && limit > 0) {
        return sessions.slice(0, limit);
      }

      return sessions;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return [];
      }
      throw new Error(
        `Failed to list sessions: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Deletes a session.
   *
   * @param sessionId - The session ID to delete
   * @returns True if deleted, false if not found
   *
   * @example
   * ```typescript
   * const deleted = await manager.delete('abc-123');
   * console.log(deleted ? 'Session deleted' : 'Session not found');
   * ```
   */
  async delete(sessionId: string): Promise<boolean> {
    this.ensureInitialized();

    const filePath = this.getSessionPath(sessionId);

    try {
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      if (this.isNotFoundError(error)) {
        return false;
      }
      throw new Error(
        `Failed to delete session ${sessionId}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Gets the most recent session.
   *
   * @returns The most recent session or null if no sessions exist
   */
  async getMostRecent(): Promise<AgentSession | null> {
    const sessions = await this.list({ limit: 1 });
    return sessions.length > 0 ? sessions[0] : null;
  }

  /**
   * Gets session statistics.
   *
   * @returns Object with session statistics
   */
  async getStats(): Promise<{
    totalSessions: number;
    totalMessages: number;
    totalContextsUsed: number;
    averageMessagesPerSession: number;
  }> {
    const sessions = await this.list();

    const totalMessages = sessions.reduce(
      (sum, session) => sum + session.messages.length,
      0
    );

    const allContextIds = new Set<string>();
    for (const session of sessions) {
      for (const id of session.contextUsed) {
        allContextIds.add(id);
      }
    }

    return {
      totalSessions: sessions.length,
      totalMessages,
      totalContextsUsed: allContextIds.size,
      averageMessagesPerSession:
        sessions.length > 0 ? totalMessages / sessions.length : 0,
    };
  }

  /**
   * Clears all sessions older than the specified age.
   *
   * @param maxAgeMs - Maximum age in milliseconds
   * @returns Number of sessions deleted
   */
  async clearOldSessions(maxAgeMs: number): Promise<number> {
    this.ensureInitialized();

    const sessions = await this.list();
    const now = Date.now();
    let deletedCount = 0;

    for (const session of sessions) {
      const updatedAt = new Date(session.updatedAt).getTime();
      if (now - updatedAt > maxAgeMs) {
        const deleted = await this.delete(session.id);
        if (deleted) {
          deletedCount++;
        }
      }
    }

    return deletedCount;
  }

  /**
   * Saves a session to disk.
   */
  private async save(session: AgentSession): Promise<void> {
    const filePath = this.getSessionPath(session.id);
    const dirPath = dirname(filePath);

    try {
      await fs.mkdir(dirPath, { recursive: true });
      await fs.writeFile(filePath, JSON.stringify(session, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(
        `Failed to save session ${session.id}: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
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
 * Creates a new SessionManager instance with optional custom path.
 *
 * @param basePath - Optional custom storage path
 * @returns A new SessionManager instance
 */
export function createSessionManager(basePath?: string): SessionManager {
  return new SessionManager(basePath);
}

/**
 * Gets the default sessions storage path.
 *
 * @returns The default path for session storage
 */
export function getDefaultSessionsPath(): string {
  return DEFAULT_SESSIONS_PATH;
}
