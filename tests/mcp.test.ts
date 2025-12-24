/**
 * MCP Module Tests
 * Tests for MCP tool schemas, in-process tools, and server functionality
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  TOOL_DEFINITIONS,
  QueryContextSchema,
  CurateContextSchema,
  ListContextsSchema,
  GetContextSchema,
  DeleteContextSchema,
  createInProcessMcpTools,
  createInitializedMcpTools,
  type InProcessMcpTools,
} from '../src/mcp/index.js';
import { createContextTree, ContextTree } from '../src/core/index.js';

// Use temp directory for tests
const getTestPath = () =>
  join(
    tmpdir(),
    `byterover-mcp-test-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

describe('Tool Definitions', () => {
  it('should have all required tools', () => {
    const toolNames = TOOL_DEFINITIONS.map((t) => t.name);

    expect(toolNames).toContain('query_context');
    expect(toolNames).toContain('curate_context');
    expect(toolNames).toContain('list_contexts');
    expect(toolNames).toContain('get_context');
    expect(toolNames).toContain('delete_context');
    expect(toolNames).toContain('get_stats');
  });

  it('should have valid tool schemas', () => {
    for (const tool of TOOL_DEFINITIONS) {
      expect(tool.name).toBeDefined();
      expect(typeof tool.name).toBe('string');
      expect(tool.description).toBeDefined();
      expect(typeof tool.description).toBe('string');
      expect(tool.inputSchema).toBeDefined();
      expect(tool.inputSchema.type).toBe('object');
      expect(tool.inputSchema.properties).toBeDefined();
    }
  });

  it('should have required fields in query_context schema', () => {
    const queryTool = TOOL_DEFINITIONS.find((t) => t.name === 'query_context');

    expect(queryTool).toBeDefined();
    expect(queryTool!.inputSchema.required).toContain('query');
    expect(queryTool!.inputSchema.properties.query).toBeDefined();
    expect(queryTool!.inputSchema.properties.domains).toBeDefined();
    expect(queryTool!.inputSchema.properties.tags).toBeDefined();
    expect(queryTool!.inputSchema.properties.limit).toBeDefined();
  });

  it('should have required fields in curate_context schema', () => {
    const curateTool = TOOL_DEFINITIONS.find(
      (t) => t.name === 'curate_context'
    );

    expect(curateTool).toBeDefined();
    expect(curateTool!.inputSchema.required).toContain('domain');
    expect(curateTool!.inputSchema.required).toContain('topic');
    expect(curateTool!.inputSchema.required).toContain('content');
  });

  it('should have required fields in delete_context schema', () => {
    const deleteTool = TOOL_DEFINITIONS.find(
      (t) => t.name === 'delete_context'
    );

    expect(deleteTool).toBeDefined();
    expect(deleteTool!.inputSchema.required).toContain('domain');
    expect(deleteTool!.inputSchema.required).toContain('topic');
    expect(deleteTool!.inputSchema.required).toContain('confirm');
  });
});

describe('Zod Schemas', () => {
  describe('QueryContextSchema', () => {
    it('should validate valid query input', () => {
      const input = {
        query: 'authentication',
        domains: ['auth'],
        tags: ['security'],
        limit: 5,
      };

      const result = QueryContextSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('should reject empty query', () => {
      const input = {
        query: '',
      };

      const result = QueryContextSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it('should apply default limit', () => {
      const input = {
        query: 'test',
      };

      const result = QueryContextSchema.parse(input);
      expect(result.limit).toBe(5);
    });

    it('should accept optional fields', () => {
      const input = {
        query: 'test',
      };

      const result = QueryContextSchema.safeParse(input);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.domains).toBeUndefined();
        expect(result.data.tags).toBeUndefined();
      }
    });
  });

  describe('CurateContextSchema', () => {
    it('should validate valid curate input', () => {
      const input = {
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'JWT authentication flow...',
        tags: ['security', 'jwt'],
        language: 'typescript',
      };

      const result = CurateContextSchema.safeParse(input);
      expect(result.success).toBe(true);
    });

    it('should reject missing domain', () => {
      const input = {
        topic: 'test',
        content: 'Test content',
      };

      const result = CurateContextSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it('should reject missing content', () => {
      const input = {
        domain: 'auth',
        topic: 'test',
      };

      const result = CurateContextSchema.safeParse(input);
      expect(result.success).toBe(false);
    });

    it('should accept optional sourceFile', () => {
      const input = {
        domain: 'auth',
        topic: 'test',
        content: 'Test',
        sourceFile: '/path/to/file.ts',
      };

      const result = CurateContextSchema.safeParse(input);
      expect(result.success).toBe(true);
    });
  });

  describe('ListContextsSchema', () => {
    it('should validate empty input', () => {
      const result = ListContextsSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should validate with domain', () => {
      const result = ListContextsSchema.safeParse({ domain: 'auth' });
      expect(result.success).toBe(true);
    });

    it('should apply default includeSummaries', () => {
      const result = ListContextsSchema.parse({});
      expect(result.includeSummaries).toBe(false);
    });
  });

  describe('GetContextSchema', () => {
    it('should validate valid input', () => {
      const result = GetContextSchema.safeParse({
        domain: 'auth',
        topic: 'jwt',
      });
      expect(result.success).toBe(true);
    });

    it('should reject missing domain', () => {
      const result = GetContextSchema.safeParse({ topic: 'jwt' });
      expect(result.success).toBe(false);
    });
  });

  describe('DeleteContextSchema', () => {
    it('should validate valid input', () => {
      const result = DeleteContextSchema.safeParse({
        domain: 'auth',
        topic: 'jwt',
        confirm: true,
      });
      expect(result.success).toBe(true);
    });

    it('should reject confirm: false', () => {
      const result = DeleteContextSchema.safeParse({
        domain: 'auth',
        topic: 'jwt',
        confirm: false,
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing confirm', () => {
      const result = DeleteContextSchema.safeParse({
        domain: 'auth',
        topic: 'jwt',
      });
      expect(result.success).toBe(false);
    });
  });
});

describe('In-Process MCP Tools', () => {
  let tools: InProcessMcpTools;
  let tree: ContextTree;
  let testPath: string;

  beforeEach(async () => {
    testPath = getTestPath();
    tree = createContextTree(testPath);
    await tree.initialize();
    tools = createInProcessMcpTools(tree);
  });

  afterEach(async () => {
    try {
      await rm(testPath, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('curateContext', () => {
    it('should create a new context', async () => {
      const result = await tools.curateContext({
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'JWT authentication flow',
        tags: ['security'],
      });

      expect(result.id).toBeDefined();
      expect(result.domain).toBe('auth');
      expect(result.topic).toBe('jwt-flow');
      expect(result.content).toBe('JWT authentication flow');
      expect(result.metadata.tags).toContain('security');
    });

    it('should update existing context', async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'Version 1',
      });

      const result = await tools.curateContext({
        domain: 'auth',
        topic: 'jwt-flow',
        content: 'Version 2',
      });

      expect(result.content).toBe('Version 2');
      expect(result.metadata.version).toBe(2);
    });
  });

  describe('queryContext', () => {
    beforeEach(async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt-validation',
        content: 'JWT token validation middleware',
        tags: ['security', 'authentication'],
      });

      await tools.curateContext({
        domain: 'api',
        topic: 'rate-limiting',
        content: 'Rate limiting middleware for API protection',
        tags: ['security', 'performance'],
      });
    });

    it('should find contexts by keyword', async () => {
      const results = await tools.queryContext({ query: 'JWT' });

      expect(results.length).toBeGreaterThan(0);
      expect(results[0].context.topic).toBe('jwt-validation');
    });

    it('should filter by domain', async () => {
      const results = await tools.queryContext({
        query: 'security',
        domains: ['api'],
      });

      expect(results.length).toBe(1);
      expect(results[0].context.domain).toBe('api');
    });

    it('should filter by tags', async () => {
      const results = await tools.queryContext({
        query: 'middleware',
        tags: ['authentication'],
      });

      expect(results.length).toBe(1);
      expect(results[0].context.topic).toBe('jwt-validation');
    });

    it('should respect limit', async () => {
      const results = await tools.queryContext({
        query: 'security',
        limit: 1,
      });

      expect(results.length).toBe(1);
    });

    it('should increment usage count', async () => {
      await tools.queryContext({ query: 'JWT' });

      const context = await tools.getContext({
        domain: 'auth',
        topic: 'jwt-validation',
      });

      expect(context?.metadata.usageCount).toBe(1);
    });
  });

  describe('listContexts', () => {
    beforeEach(async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt',
        content: 'Test',
        tags: ['security'],
      });
      await tools.curateContext({
        domain: 'auth',
        topic: 'oauth',
        content: 'Test',
        tags: ['oauth'],
      });
      await tools.curateContext({
        domain: 'api',
        topic: 'rate-limit',
        content: 'Test',
      });
    });

    it('should list all domains', async () => {
      const result = await tools.listContexts({});

      expect(result.type).toBe('domains');
      expect(result.total).toBe(2);
      expect(result.items).toHaveLength(2);
    });

    it('should list topics in domain', async () => {
      const result = await tools.listContexts({ domain: 'auth' });

      expect(result.type).toBe('topics');
      expect(result.domain).toBe('auth');
      expect(result.total).toBe(2);
    });

    it('should return empty for non-existent domain', async () => {
      const result = await tools.listContexts({ domain: 'nonexistent' });

      expect(result.type).toBe('topics');
      expect(result.total).toBe(0);
    });

    it('should include topic metadata', async () => {
      const result = await tools.listContexts({ domain: 'auth' });

      expect(result.type).toBe('topics');
      const items = result.items as Array<{
        topic: string;
        tags: string[];
        updatedAt: string;
      }>;
      expect(items[0].tags).toBeDefined();
      expect(items[0].updatedAt).toBeDefined();
    });
  });

  describe('getContext', () => {
    beforeEach(async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt',
        content: 'JWT content',
      });
    });

    it('should retrieve existing context', async () => {
      const result = await tools.getContext({
        domain: 'auth',
        topic: 'jwt',
      });

      expect(result).not.toBeNull();
      expect(result?.content).toBe('JWT content');
    });

    it('should return null for non-existent context', async () => {
      const result = await tools.getContext({
        domain: 'nonexistent',
        topic: 'topic',
      });

      expect(result).toBeNull();
    });

    it('should increment usage count', async () => {
      // First retrieval - returns usageCount=0, then increments to 1
      await tools.getContext({ domain: 'auth', topic: 'jwt' });
      // Second retrieval - returns usageCount=1, then increments to 2
      await tools.getContext({ domain: 'auth', topic: 'jwt' });

      // Get the context directly from tree to see the final state
      // Note: getContext returns the pre-increment value, so we need to check storage
      const finalResult = await tree.get('auth', 'jwt');
      expect(finalResult?.metadata.usageCount).toBe(2);
    });
  });

  describe('deleteContext', () => {
    beforeEach(async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt',
        content: 'Test',
      });
    });

    it('should delete existing context', async () => {
      const result = await tools.deleteContext({
        domain: 'auth',
        topic: 'jwt',
        confirm: true,
      });

      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully deleted');

      const context = await tools.getContext({
        domain: 'auth',
        topic: 'jwt',
      });
      expect(context).toBeNull();
    });

    it('should return failure for non-existent context', async () => {
      const result = await tools.deleteContext({
        domain: 'nonexistent',
        topic: 'topic',
        confirm: true,
      });

      expect(result.success).toBe(false);
      expect(result.message).toContain('not found');
    });
  });

  describe('getStats', () => {
    beforeEach(async () => {
      await tools.curateContext({
        domain: 'auth',
        topic: 'jwt',
        content: 'Test',
        tags: ['security'],
      });
      await tools.curateContext({
        domain: 'auth',
        topic: 'oauth',
        content: 'Test',
        tags: ['security', 'oauth'],
      });
      await tools.curateContext({
        domain: 'api',
        topic: 'rate-limit',
        content: 'Test',
        tags: ['performance'],
      });
    });

    it('should return tree statistics', async () => {
      const stats = await tools.getStats();

      expect(stats.totalContexts).toBe(3);
      expect(stats.totalDomains).toBe(2);
      expect(stats.contextsByDomain['auth']).toBe(2);
      expect(stats.contextsByDomain['api']).toBe(1);
    });

    it('should calculate top tags', async () => {
      const stats = await tools.getStats();

      const securityTag = stats.topTags.find((t) => t.tag === 'security');
      expect(securityTag?.count).toBe(2);
    });

    it('should track total retrievals', async () => {
      // Query to increment usage
      await tools.queryContext({ query: 'security' });
      await tools.getContext({ domain: 'auth', topic: 'jwt' });

      const stats = await tools.getStats();
      expect(stats.totalRetrievals).toBeGreaterThan(0);
    });
  });
});

describe('createInitializedMcpTools', () => {
  let testPath: string;

  afterEach(async () => {
    try {
      await rm(testPath, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  it('should create initialized tools', async () => {
    testPath = getTestPath();
    const tools = await createInitializedMcpTools(testPath);

    expect(tools.queryContext).toBeDefined();
    expect(tools.curateContext).toBeDefined();
    expect(tools.listContexts).toBeDefined();
    expect(tools.getContext).toBeDefined();
    expect(tools.deleteContext).toBeDefined();
    expect(tools.getStats).toBeDefined();
  });

  it('should be able to use tools immediately', async () => {
    testPath = getTestPath();
    const tools = await createInitializedMcpTools(testPath);

    // Should not throw
    const result = await tools.curateContext({
      domain: 'test',
      topic: 'topic',
      content: 'Content',
    });

    expect(result.id).toBeDefined();
  });
});
