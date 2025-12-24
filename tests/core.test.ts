/**
 * Core Module Tests
 * Tests for ContextTree, Storage, and Error handling
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  ContextTree,
  createContextTree,
  ContextNotFoundError,
  DomainNotFoundError,
  ValidationError,
  JsonStorage,
  createStorage,
} from '../src/core/index.js';
import type { CurateInput, ContextNode } from '../src/core/index.js';

// Use temp directory for tests
const getTestPath = () => join(tmpdir(), `byterover-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);

describe('JsonStorage', () => {
  let storage: JsonStorage;
  let testPath: string;

  beforeEach(async () => {
    testPath = getTestPath();
    storage = createStorage(testPath);
    await storage.initialize();
  });

  afterEach(async () => {
    try {
      await rm(testPath, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  it('should initialize storage directory', async () => {
    expect(storage.getBasePath()).toBe(testPath);
  });

  it('should write and read context', async () => {
    const context: ContextNode = {
      id: 'test-id',
      domain: 'auth',
      topic: 'jwt-flow',
      content: 'Test content',
      metadata: {
        tags: ['test'],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc123',
        usageCount: 0,
      },
    };

    await storage.write(context);
    const read = await storage.read('auth', 'jwt-flow');

    expect(read).toEqual(context);
  });

  it('should return null for non-existent context', async () => {
    const read = await storage.read('nonexistent', 'topic');
    expect(read).toBeNull();
  });

  it('should delete context', async () => {
    const context: ContextNode = {
      id: 'test-id',
      domain: 'auth',
      topic: 'test',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    await storage.write(context);
    const deleted = await storage.delete('auth', 'test');
    expect(deleted).toBe(true);

    const read = await storage.read('auth', 'test');
    expect(read).toBeNull();
  });

  it('should list domains', async () => {
    const context1: ContextNode = {
      id: 'test-1',
      domain: 'auth',
      topic: 'test1',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    const context2: ContextNode = {
      id: 'test-2',
      domain: 'api',
      topic: 'test2',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    await storage.write(context1);
    await storage.write(context2);

    const domains = await storage.listDomains();
    expect(domains).toContain('auth');
    expect(domains).toContain('api');
  });

  it('should list topics in domain', async () => {
    const context1: ContextNode = {
      id: 'test-1',
      domain: 'auth',
      topic: 'jwt',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    const context2: ContextNode = {
      id: 'test-2',
      domain: 'auth',
      topic: 'oauth',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    await storage.write(context1);
    await storage.write(context2);

    const topics = await storage.listTopics('auth');
    expect(topics).toContain('jwt');
    expect(topics).toContain('oauth');
  });

  it('should check if context exists', async () => {
    const context: ContextNode = {
      id: 'test-id',
      domain: 'auth',
      topic: 'test',
      content: 'Test',
      metadata: {
        tags: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        version: 1,
        contentHash: 'abc',
        usageCount: 0,
      },
    };

    await storage.write(context);

    expect(await storage.exists('auth', 'test')).toBe(true);
    expect(await storage.exists('auth', 'nonexistent')).toBe(false);
  });
});

describe('ContextTree', () => {
  let tree: ContextTree;
  let testPath: string;

  beforeEach(async () => {
    testPath = getTestPath();
    tree = createContextTree(testPath);
    await tree.initialize();
  });

  afterEach(async () => {
    try {
      await rm(testPath, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('curate', () => {
    it('should create new context', async () => {
      const input: CurateInput = {
        domain: 'auth',
        topic: 'jwt-flow',
        content: '# JWT Authentication\n\nThis is how JWT works...',
        tags: ['security', 'authentication'],
        language: 'typescript',
      };

      const context = await tree.curate(input);

      expect(context.id).toBeDefined();
      expect(context.domain).toBe('auth');
      expect(context.topic).toBe('jwt-flow');
      expect(context.content).toBe(input.content);
      expect(context.metadata.tags).toContain('security');
      expect(context.metadata.tags).toContain('authentication');
      expect(context.metadata.language).toBe('typescript');
      expect(context.metadata.version).toBe(1);
      expect(context.metadata.usageCount).toBe(0);
      expect(context.metadata.contentHash).toBeDefined();
    });

    it('should update existing context', async () => {
      const input1: CurateInput = {
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'Version 1',
        tags: ['v1'],
      };

      const context1 = await tree.curate(input1);

      const input2: CurateInput = {
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'Version 2',
        tags: ['v2'],
      };

      const context2 = await tree.curate(input2);

      expect(context2.id).toBe(context1.id);
      expect(context2.content).toBe('Version 2');
      expect(context2.metadata.version).toBe(2);
      expect(context2.metadata.tags).toContain('v1');
      expect(context2.metadata.tags).toContain('v2');
    });

    it('should throw ValidationError for empty domain', async () => {
      const input: CurateInput = {
        domain: '',
        topic: 'test',
        content: 'Test',
      };

      await expect(tree.curate(input)).rejects.toThrow(ValidationError);
    });

    it('should throw ValidationError for invalid topic format', async () => {
      const input: CurateInput = {
        domain: 'auth',
        topic: '..invalid',
        content: 'Test',
      };

      await expect(tree.curate(input)).rejects.toThrow(ValidationError);
    });
  });

  describe('get', () => {
    it('should retrieve existing context', async () => {
      const input: CurateInput = {
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'Test content',
      };

      await tree.curate(input);
      const context = await tree.get('auth', 'jwt-flow');

      expect(context).not.toBeNull();
      expect(context?.content).toBe('Test content');
    });

    it('should return null for non-existent context', async () => {
      const context = await tree.get('nonexistent', 'topic');
      expect(context).toBeNull();
    });
  });

  describe('getOrThrow', () => {
    it('should throw ContextNotFoundError for non-existent context', async () => {
      await expect(tree.getOrThrow('nonexistent', 'topic')).rejects.toThrow(ContextNotFoundError);
    });
  });

  describe('delete', () => {
    it('should delete existing context', async () => {
      const input: CurateInput = {
        domain: 'auth',
        topic: 'test',
        content: 'Test',
      };

      await tree.curate(input);
      const deleted = await tree.delete('auth', 'test');
      expect(deleted).toBe(true);

      const context = await tree.get('auth', 'test');
      expect(context).toBeNull();
    });

    it('should return false for non-existent context', async () => {
      const deleted = await tree.delete('nonexistent', 'topic');
      expect(deleted).toBe(false);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await tree.curate({
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'JWT authentication flow for user login',
        tags: ['security', 'authentication'],
      });

      await tree.curate({
        domain: 'auth',
        topic: 'oauth',
        content: 'OAuth 2.0 implementation for third-party login',
        tags: ['security', 'oauth'],
      });

      await tree.curate({
        domain: 'api',
        topic: 'rate-limiting',
        content: 'Rate limiting middleware for API protection',
        tags: ['security', 'performance'],
      });
    });

    it('should find contexts by keyword', async () => {
      const results = await tree.search({ query: 'authentication' });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].context.topic).toBe('jwt-flow');
      expect(results[0].matchedTerms).toContain('authentication');
    });

    it('should find contexts by domain name', async () => {
      const results = await tree.search({ query: 'auth' });

      expect(results.length).toBe(2);
    });

    it('should filter by domain', async () => {
      const results = await tree.search({
        query: 'security',
        domains: ['api'],
      });

      expect(results.length).toBe(1);
      expect(results[0].context.domain).toBe('api');
    });

    it('should filter by tags', async () => {
      const results = await tree.search({
        query: 'security',
        tags: ['oauth'],
      });

      expect(results.length).toBe(1);
      expect(results[0].context.topic).toBe('oauth');
    });

    it('should return empty array for no matches', async () => {
      const results = await tree.search({ query: 'nonexistent term xyz' });
      expect(results.length).toBe(0);
    });

    it('should respect limit parameter', async () => {
      const results = await tree.search({ query: 'security', limit: 1 });
      expect(results.length).toBe(1);
    });
  });

  describe('listDomains', () => {
    it('should list all domains', async () => {
      await tree.curate({ domain: 'auth', topic: 'test1', content: 'Test' });
      await tree.curate({ domain: 'api', topic: 'test2', content: 'Test' });
      await tree.curate({ domain: 'database', topic: 'test3', content: 'Test' });

      const domains = await tree.listDomains();

      expect(domains).toContain('auth');
      expect(domains).toContain('api');
      expect(domains).toContain('database');
    });
  });

  describe('listTopics', () => {
    it('should list topics in domain', async () => {
      await tree.curate({ domain: 'auth', topic: 'jwt', content: 'Test' });
      await tree.curate({ domain: 'auth', topic: 'oauth', content: 'Test' });

      const topics = await tree.listTopics('auth');

      expect(topics).toContain('jwt');
      expect(topics).toContain('oauth');
    });

    it('should throw DomainNotFoundError for non-existent domain', async () => {
      await expect(tree.listTopics('nonexistent')).rejects.toThrow(DomainNotFoundError);
    });
  });

  describe('getStats', () => {
    it('should return tree statistics', async () => {
      await tree.curate({
        domain: 'auth',
        topic: 'jwt',
        content: 'Test',
        tags: ['security'],
      });
      await tree.curate({
        domain: 'auth',
        topic: 'oauth',
        content: 'Test',
        tags: ['security', 'oauth'],
      });
      await tree.curate({
        domain: 'api',
        topic: 'rate-limiting',
        content: 'Test',
        tags: ['performance'],
      });

      const stats = await tree.getStats();

      expect(stats.totalContexts).toBe(3);
      expect(stats.totalDomains).toBe(2);
      expect(stats.contextsByDomain['auth']).toBe(2);
      expect(stats.contextsByDomain['api']).toBe(1);
      expect(stats.topTags.find(t => t.tag === 'security')?.count).toBe(2);
    });
  });

  describe('incrementUsage', () => {
    it('should increment usage count', async () => {
      await tree.curate({ domain: 'auth', topic: 'jwt', content: 'Test' });

      await tree.incrementUsage('auth', 'jwt');
      await tree.incrementUsage('auth', 'jwt');
      await tree.incrementUsage('auth', 'jwt');

      const context = await tree.get('auth', 'jwt');
      expect(context?.metadata.usageCount).toBe(3);
    });

    it('should not throw for non-existent context', async () => {
      await expect(tree.incrementUsage('nonexistent', 'topic')).resolves.not.toThrow();
    });
  });

  describe('addRelatedContexts', () => {
    it('should add related context references', async () => {
      const ctx1 = await tree.curate({ domain: 'auth', topic: 'jwt', content: 'Test' });
      const ctx2 = await tree.curate({ domain: 'auth', topic: 'oauth', content: 'Test' });

      const updated = await tree.addRelatedContexts('auth', 'jwt', [ctx2.id]);

      expect(updated.relatedContexts).toContain(ctx2.id);
    });
  });
});

describe('Errors', () => {
  it('ContextNotFoundError should have correct properties', () => {
    const error = new ContextNotFoundError('auth', 'jwt');

    expect(error.name).toBe('ContextNotFoundError');
    expect(error.code).toBe('CONTEXT_NOT_FOUND');
    expect(error.domain).toBe('auth');
    expect(error.topic).toBe('jwt');
    expect(error.message).toBe('Context not found: auth/jwt');
  });

  it('DomainNotFoundError should have correct properties', () => {
    const error = new DomainNotFoundError('auth');

    expect(error.name).toBe('DomainNotFoundError');
    expect(error.code).toBe('DOMAIN_NOT_FOUND');
    expect(error.domain).toBe('auth');
  });

  it('ValidationError should have correct properties', () => {
    const error = new ValidationError('Invalid format', 'domain', 'test');

    expect(error.name).toBe('ValidationError');
    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.field).toBe('domain');
    expect(error.value).toBe('test');
  });
});
