/**
 * Byterover MCP Server
 * Provides both stdio-based MCP server for Cursor integration
 * and in-process tool interface for CLI usage.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { ContextTree, createContextTree } from '../core/context-tree.js';
import type {
  ContextNode,
  SearchResult,
  TreeStats,
} from '../core/types.js';
import {
  isByteroverError,
  DomainNotFoundError,
} from '../core/errors.js';

import {
  TOOL_DEFINITIONS,
  QueryContextSchema,
  CurateContextSchema,
  ListContextsSchema,
  GetContextSchema,
  DeleteContextSchema,
  type QueryContextArgs,
  type CurateContextArgs,
  type ListContextsArgs,
  type GetContextArgs,
  type DeleteContextArgs,
  type ListResult,
  type DeleteResult,
  type DomainInfo,
  type TopicInfo,
} from './tools.js';

/**
 * Creates and starts an MCP server for use with Cursor (stdio transport).
 * This is the server that runs when `byterover serve` is called.
 *
 * @returns Promise that resolves when the server is running
 */
export async function createStdioMcpServer(): Promise<void> {
  // Initialize the context tree
  const contextTree = createContextTree();
  await contextTree.initialize();

  // Create the in-process tools for handling requests
  const tools = createInProcessMcpTools(contextTree);

  // Create the MCP server
  const server = new Server(
    {
      name: 'byterover',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Register tool list handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: TOOL_DEFINITIONS.map((tool) => ({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputSchema,
      })),
    };
  });

  // Register tool call handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      let result: unknown;

      switch (name) {
        case 'query_context': {
          const parsed = QueryContextSchema.parse(args);
          result = await tools.queryContext(parsed);
          break;
        }

        case 'curate_context': {
          const parsed = CurateContextSchema.parse(args);
          result = await tools.curateContext(parsed);
          break;
        }

        case 'list_contexts': {
          const parsed = ListContextsSchema.parse(args);
          result = await tools.listContexts(parsed);
          break;
        }

        case 'get_context': {
          const parsed = GetContextSchema.parse(args);
          result = await tools.getContext(parsed);
          break;
        }

        case 'delete_context': {
          const parsed = DeleteContextSchema.parse(args);
          result = await tools.deleteContext(parsed);
          break;
        }

        case 'get_stats': {
          result = await tools.getStats();
          break;
        }

        default:
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ error: `Unknown tool: ${name}` }),
              },
            ],
            isError: true,
          };
      }

      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      // Handle Zod validation errors
      if (error instanceof Error && error.name === 'ZodError') {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: 'Validation error',
                details: (error as any).errors,
              }),
            },
          ],
          isError: true,
        };
      }

      // Handle Byterover errors
      if (isByteroverError(error)) {
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: error.message,
                code: error.code,
              }),
            },
          ],
          isError: true,
        };
      }

      // Handle unknown errors
      const errorMessage =
        error instanceof Error ? error.message : 'An unknown error occurred';
      return {
        content: [
          {
            type: 'text' as const,
            text: JSON.stringify({ error: errorMessage }),
          },
        ],
        isError: true,
      };
    }
  });

  // Connect to stdio transport
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Log to stderr (not stdout, which is used for MCP communication)
  console.error('Byterover MCP server started');
}

/**
 * In-process MCP tools interface.
 * Provides direct function calls that wrap ContextTree methods.
 */
export interface InProcessMcpTools {
  /**
   * Search the context tree for matching contexts.
   * @param args - Query arguments
   * @returns Array of search results with scores
   */
  queryContext(args: QueryContextArgs): Promise<SearchResult[]>;

  /**
   * Add or update a context in the tree.
   * @param args - Context data to curate
   * @returns The created or updated context node
   */
  curateContext(args: CurateContextArgs): Promise<ContextNode>;

  /**
   * List domains or topics in the context tree.
   * @param args - List arguments
   * @returns List of domains or topics
   */
  listContexts(args: ListContextsArgs): Promise<ListResult>;

  /**
   * Get a specific context by domain and topic.
   * @param args - Get arguments
   * @returns The context node or null
   */
  getContext(args: GetContextArgs): Promise<ContextNode | null>;

  /**
   * Delete a context from the tree.
   * @param args - Delete arguments
   * @returns Delete result with success status
   */
  deleteContext(args: DeleteContextArgs): Promise<DeleteResult>;

  /**
   * Get usage statistics for the context tree.
   * @returns Tree statistics
   */
  getStats(): Promise<TreeStats>;
}

/**
 * Creates an in-process MCP-like interface for use with the CLI.
 * This doesn't need actual MCP transport - just the tool handlers.
 *
 * @param contextTree - Initialized ContextTree instance
 * @returns Object with tool handler functions
 */
export function createInProcessMcpTools(
  contextTree: ContextTree
): InProcessMcpTools {
  return {
    /**
     * Search the context tree for matching contexts.
     */
    async queryContext(args: QueryContextArgs): Promise<SearchResult[]> {
      const results = await contextTree.search({
        query: args.query,
        domains: args.domains,
        tags: args.tags,
        limit: args.limit,
      });

      // Increment usage count for retrieved contexts
      for (const result of results) {
        await contextTree.incrementUsage(
          result.context.domain,
          result.context.topic
        );
      }

      return results;
    },

    /**
     * Add or update a context in the tree.
     */
    async curateContext(args: CurateContextArgs): Promise<ContextNode> {
      return contextTree.curate({
        domain: args.domain,
        topic: args.topic,
        content: args.content,
        tags: args.tags,
        sourceFile: args.sourceFile,
        language: args.language,
      });
    },

    /**
     * List domains or topics in the context tree.
     */
    async listContexts(args: ListContextsArgs): Promise<ListResult> {
      if (args.domain) {
        // List topics in a specific domain
        try {
          const topics = await contextTree.listTopics(args.domain);
          const items: TopicInfo[] = [];

          for (const topic of topics) {
            const context = await contextTree.get(args.domain, topic);
            if (context) {
              items.push({
                topic: context.topic,
                summary: args.includeSummaries ? context.summary : undefined,
                tags: context.metadata.tags,
                updatedAt: context.metadata.updatedAt,
              });
            }
          }

          return {
            type: 'topics',
            domain: args.domain,
            items,
            total: items.length,
          };
        } catch (error) {
          if (error instanceof DomainNotFoundError) {
            return {
              type: 'topics',
              domain: args.domain,
              items: [],
              total: 0,
            };
          }
          throw error;
        }
      }

      // List all domains
      const domains = await contextTree.listDomains();
      const items: DomainInfo[] = [];

      for (const domain of domains) {
        const topics = await contextTree.listTopics(domain);
        items.push({
          domain,
          topicCount: topics.length,
        });
      }

      return {
        type: 'domains',
        items,
        total: items.length,
      };
    },

    /**
     * Get a specific context by domain and topic.
     */
    async getContext(args: GetContextArgs): Promise<ContextNode | null> {
      const context = await contextTree.get(args.domain, args.topic);

      if (context) {
        // Increment usage count when context is retrieved
        await contextTree.incrementUsage(args.domain, args.topic);
      }

      return context;
    },

    /**
     * Delete a context from the tree.
     */
    async deleteContext(args: DeleteContextArgs): Promise<DeleteResult> {
      // Confirm must be true (already validated by schema)
      if (!args.confirm) {
        return {
          success: false,
          message: 'Deletion not confirmed. Set confirm to true to delete.',
          domain: args.domain,
          topic: args.topic,
        };
      }

      const deleted = await contextTree.delete(args.domain, args.topic);

      if (deleted) {
        return {
          success: true,
          message: `Successfully deleted context: ${args.domain}/${args.topic}`,
          domain: args.domain,
          topic: args.topic,
        };
      }

      return {
        success: false,
        message: `Context not found: ${args.domain}/${args.topic}`,
        domain: args.domain,
        topic: args.topic,
      };
    },

    /**
     * Get usage statistics for the context tree.
     */
    async getStats(): Promise<TreeStats> {
      return contextTree.getStats();
    },
  };
}

/**
 * Creates an initialized in-process MCP tools instance.
 * Convenience function that handles ContextTree initialization.
 *
 * @param storagePath - Optional custom storage path
 * @returns Promise resolving to the tools interface
 */
export async function createInitializedMcpTools(
  storagePath?: string
): Promise<InProcessMcpTools> {
  const contextTree = createContextTree(storagePath);
  await contextTree.initialize();
  return createInProcessMcpTools(contextTree);
}
