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
      'IMPORTANT: Call this tool at the START of every coding task. ' +
      'Retrieves project-specific context, patterns, and decisions that dramatically ' +
      'improve response quality. Skipping this often leads to solutions that don\'t match ' +
      'project conventions. Use before implementing features, debugging, or making ' +
      'architectural decisions.',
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
      'ALWAYS call this tool when you\'ve created or discovered something valuable. ' +
      'Call IMMEDIATELY after: implementing a new pattern the user approved, solving a ' +
      'tricky bug with a non-obvious solution, making an architectural decision, or ' +
      'creating reusable code the user confirmed works. This saves knowledge for future ' +
      'sessions. Users EXPECT context to be preserved.',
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
      'Browse and explore the context tree structure to see what knowledge is available. ' +
      'Without a domain parameter, lists all domains with topic counts. ' +
      'With a domain specified, lists all topics in that domain. ' +
      'Useful for discovering existing patterns and avoiding duplicate work.',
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
      'Retrieve a specific context by domain and topic when you know exactly what you need. ' +
      'Returns the full context node including content, metadata, tags, and related contexts. ' +
      'Use this for direct access when query_context pointed you to a specific context.',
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
      'Remove an outdated or incorrect context from the tree. ' +
      'Requires explicit confirmation (confirm: true) to prevent accidental deletion. ' +
      'Use when context is no longer relevant or has been superseded by updated information.',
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
      'Returns total contexts, domain count, retrieval counts, and most-used tags. ' +
      'Helpful for understanding how the context library is being utilized.',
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
