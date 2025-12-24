/**
 * Byterover MCP Tool Definitions
 * Defines all MCP tools with Zod schemas for input validation.
 */

import { z } from 'zod';

/**
 * Schema for query_context tool input
 */
export const QueryContextSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  domains: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  limit: z.number().int().positive().default(5),
});

export type QueryContextArgs = z.infer<typeof QueryContextSchema>;

/**
 * Schema for curate_context tool input
 */
export const CurateContextSchema = z.object({
  domain: z.string().min(1, 'Domain is required'),
  topic: z.string().min(1, 'Topic is required'),
  content: z.string().min(1, 'Content is required'),
  tags: z.array(z.string()).optional(),
  sourceFile: z.string().optional(),
  language: z.string().optional(),
});

export type CurateContextArgs = z.infer<typeof CurateContextSchema>;

/**
 * Schema for list_contexts tool input
 */
export const ListContextsSchema = z.object({
  domain: z.string().optional(),
  includeSummaries: z.boolean().default(false),
});

export type ListContextsArgs = z.infer<typeof ListContextsSchema>;

/**
 * Schema for get_context tool input
 */
export const GetContextSchema = z.object({
  domain: z.string().min(1, 'Domain is required'),
  topic: z.string().min(1, 'Topic is required'),
});

export type GetContextArgs = z.infer<typeof GetContextSchema>;

/**
 * Schema for delete_context tool input
 */
export const DeleteContextSchema = z.object({
  domain: z.string().min(1, 'Domain is required'),
  topic: z.string().min(1, 'Topic is required'),
  confirm: z.literal(true, {
    errorMap: () => ({ message: 'Confirm must be true to delete context' }),
  }),
});

export type DeleteContextArgs = z.infer<typeof DeleteContextSchema>;

/**
 * MCP Tool definitions for Byterover
 * These definitions follow the MCP protocol specification.
 */
export const TOOL_DEFINITIONS = [
  {
    name: 'query_context',
    description:
      'Search the Byterover context tree for relevant project knowledge. ' +
      'Returns matching contexts with relevance scores based on keyword matching ' +
      'in domain, topic, tags, and content.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'Search query string (keywords or phrases)',
        },
        domains: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional: Filter by specific domains',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional: Filter by specific tags',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of results to return (default: 5)',
          default: 5,
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'curate_context',
    description:
      'Add or update context in the Byterover tree. ' +
      'If a context with the same domain/topic exists, it will be updated. ' +
      'Use this to store project knowledge, architecture decisions, API docs, etc.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        domain: {
          type: 'string',
          description: 'Domain category (e.g., "auth", "api", "database")',
        },
        topic: {
          type: 'string',
          description: 'Specific topic within the domain (e.g., "jwt-flow", "rate-limiting")',
        },
        content: {
          type: 'string',
          description: 'Main content in Markdown format',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional: Classification tags for better searchability',
        },
        sourceFile: {
          type: 'string',
          description: 'Optional: Source file path if extracted from code',
        },
        language: {
          type: 'string',
          description: 'Optional: Programming language if applicable',
        },
      },
      required: ['domain', 'topic', 'content'],
    },
  },
  {
    name: 'list_contexts',
    description:
      'Browse the context tree structure. ' +
      'Without a domain, lists all domains with counts. ' +
      'With a domain, lists all topics in that domain.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        domain: {
          type: 'string',
          description: 'Optional: Specific domain to list topics from',
        },
        includeSummaries: {
          type: 'boolean',
          description: 'Optional: Include context summaries in the output (default: false)',
          default: false,
        },
      },
      required: [],
    },
  },
  {
    name: 'get_context',
    description:
      'Retrieve a specific context by domain and topic. ' +
      'Returns the full context node including content, metadata, and related contexts.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        domain: {
          type: 'string',
          description: 'The domain of the context',
        },
        topic: {
          type: 'string',
          description: 'The topic of the context',
        },
      },
      required: ['domain', 'topic'],
    },
  },
  {
    name: 'delete_context',
    description:
      'Remove a context from the tree. ' +
      'Requires explicit confirmation to prevent accidental deletion.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        domain: {
          type: 'string',
          description: 'The domain of the context to delete',
        },
        topic: {
          type: 'string',
          description: 'The topic of the context to delete',
        },
        confirm: {
          type: 'boolean',
          description: 'Must be true to confirm deletion',
        },
      },
      required: ['domain', 'topic', 'confirm'],
    },
  },
  {
    name: 'get_stats',
    description:
      'Get usage statistics and ROI metrics for the context tree. ' +
      'Returns total contexts, domains, retrieval counts, and top tags.',
    inputSchema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
] as const;

/**
 * Result types for list_contexts tool
 */
export interface DomainInfo {
  domain: string;
  topicCount: number;
}

export interface TopicInfo {
  topic: string;
  summary?: string;
  tags: string[];
  updatedAt: string;
}

export interface ListResult {
  type: 'domains' | 'topics';
  domain?: string;
  items: DomainInfo[] | TopicInfo[];
  total: number;
}

/**
 * Result type for delete_context tool
 */
export interface DeleteResult {
  success: boolean;
  message: string;
  domain: string;
  topic: string;
}
