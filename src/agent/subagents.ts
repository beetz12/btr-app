/**
 * Byterover Subagent Definitions
 * Provides specialized subagent configurations for specific tasks.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createContextTree } from '../core/context-tree.js';
import {
  createInProcessMcpTools,
  type InProcessMcpTools,
} from '../mcp/server.js';
import { TOOL_DEFINITIONS } from '../mcp/tools.js';
import { globalHooks, type HooksManager } from './hooks.js';

/**
 * Subagent definition structure.
 */
export interface SubagentDefinition {
  /** Unique name for the subagent */
  name: string;
  /** Human-readable description */
  description: string;
  /** System prompt that defines the subagent's behavior */
  systemPrompt: string;
  /** List of tools the subagent can use */
  tools: string[];
}

/**
 * Subagent definitions for specialized tasks.
 * Each subagent has a focused role and limited tool access.
 */
export const SUBAGENT_DEFINITIONS: Record<string, SubagentDefinition> = {
  'context-searcher': {
    name: 'context-searcher',
    description: 'Expert at finding relevant context in the Byterover tree',
    systemPrompt: `You are a context search expert. Your job is to:
1. Understand the user's information need
2. Use the query_context tool to search for relevant knowledge
3. Rank results by relevance
4. Present the most useful information first
5. Suggest related queries if results aren't perfect

When searching:
- Start with broad queries, then narrow down
- Try different keyword combinations
- Look for related terms and synonyms
- Consider searching by domain if you know the category

Format your responses clearly:
- Lead with the most relevant finding
- Quote key snippets from context content
- Explain why each result is relevant
- Suggest next steps or related queries`,
    tools: ['query_context', 'list_contexts', 'get_context'],
  },

  'context-curator': {
    name: 'context-curator',
    description: 'Expert at organizing and curating knowledge',
    systemPrompt: `You are a knowledge curation expert. Your job is to:
1. Analyze content for key patterns and decisions
2. Suggest appropriate domains and topics
3. Extract relevant tags automatically
4. Create clear, reusable context entries
5. Link related contexts together

When curating:
- Choose descriptive, consistent domain names
- Use kebab-case for topics (e.g., "jwt-authentication")
- Extract 3-5 relevant tags from the content
- Write content in clear Markdown format
- Include code examples when relevant

Best practices:
- Keep contexts focused on a single topic
- Use consistent naming conventions
- Include enough detail to be useful later
- Reference source files when applicable`,
    tools: ['curate_context', 'list_contexts', 'get_context'],
  },

  'analytics-expert': {
    name: 'analytics-expert',
    description: 'Expert at analyzing usage patterns and ROI',
    systemPrompt: `You are an analytics expert. Your job is to:
1. Analyze context usage patterns
2. Calculate time savings and ROI
3. Identify underutilized contexts
4. Suggest improvements to the knowledge base
5. Generate actionable insights

When analyzing:
- Look at usage counts to find popular contexts
- Identify domains with many vs few contexts
- Find contexts that might need updating
- Spot gaps in knowledge coverage

Provide insights on:
- Most valuable contexts by usage
- Areas needing more documentation
- Potential cleanup opportunities
- ROI estimates based on retrieval counts

Assume each context retrieval saves ~2 minutes of developer time.`,
    tools: ['get_stats', 'list_contexts', 'query_context'],
  },

  'knowledge-linker': {
    name: 'knowledge-linker',
    description: 'Expert at finding and creating relationships between contexts',
    systemPrompt: `You are a knowledge linking expert. Your job is to:
1. Discover relationships between existing contexts
2. Identify contexts that should reference each other
3. Find duplicate or overlapping information
4. Suggest consolidation opportunities
5. Map dependencies between topics

When linking:
- Search for contexts with similar tags
- Look for contexts in related domains
- Find contexts that reference the same concepts
- Identify prerequisite relationships

Provide recommendations for:
- Adding related context references
- Merging duplicate contexts
- Splitting overly large contexts
- Creating index/overview contexts`,
    tools: ['query_context', 'list_contexts', 'get_context'],
  },
};

/**
 * Options for running a subagent.
 */
export interface SubagentOptions {
  /** Enable verbose logging */
  verbose?: boolean;
  /** Custom hooks manager */
  hooks?: HooksManager;
  /** Anthropic API key (defaults to ANTHROPIC_API_KEY env var) */
  apiKey?: string;
  /** Model to use (defaults to claude-sonnet-4-20250514) */
  model?: string;
  /** Maximum tokens in response */
  maxTokens?: number;
  /** Custom storage path for context tree */
  storagePath?: string;
}

/**
 * Result of running a subagent.
 */
export interface SubagentResult {
  /** The final response from the subagent */
  response: string;
  /** Number of tool calls made */
  toolCallCount: number;
  /** Duration in milliseconds */
  durationMs: number;
  /** Whether the subagent completed successfully */
  success: boolean;
  /** Error message if failed */
  error?: string;
}

/**
 * Runs a specialized subagent with a specific prompt.
 *
 * @param agentType - The type of subagent to run
 * @param prompt - The user's prompt/question
 * @param options - Optional configuration
 * @returns The subagent's response
 *
 * @example
 * ```typescript
 * const result = await runSubagent(
 *   'context-searcher',
 *   'Find all contexts about authentication'
 * );
 * console.log(result.response);
 * ```
 */
export async function runSubagent(
  agentType: keyof typeof SUBAGENT_DEFINITIONS,
  prompt: string,
  options: SubagentOptions = {}
): Promise<SubagentResult> {
  const startTime = performance.now();
  const definition = SUBAGENT_DEFINITIONS[agentType];

  if (!definition) {
    return {
      response: `Unknown subagent type: ${agentType}. Available types: ${Object.keys(SUBAGENT_DEFINITIONS).join(', ')}`,
      toolCallCount: 0,
      durationMs: performance.now() - startTime,
      success: false,
      error: `Unknown subagent type: ${agentType}`,
    };
  }

  const {
    verbose = false,
    hooks = globalHooks,
    model = 'claude-sonnet-4-20250514',
    maxTokens = 4096,
  } = options;

  // Check for API key
  const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return runSubagentFallback(agentType, prompt, options, startTime);
  }

  try {
    // Initialize context tree and tools
    const contextTree = createContextTree(options.storagePath);
    await contextTree.initialize();
    const mcpTools = createInProcessMcpTools(contextTree);

    // Get tools for this subagent
    const availableTools = TOOL_DEFINITIONS.filter((tool) =>
      definition.tools.includes(tool.name)
    );

    // Format tools for Anthropic API
    const anthropicTools: Anthropic.Tool[] = availableTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
    }));

    // Create Anthropic client
    const client = new Anthropic({ apiKey });

    // Initialize messages
    const messages: Anthropic.MessageParam[] = [
      { role: 'user', content: prompt },
    ];

    await hooks.emit({ type: 'agent_start', prompt });

    let toolCallCount = 0;
    let finalResponse = '';
    const maxIterations = 10;

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      const apiStartTime = performance.now();
      await hooks.emit({ type: 'api_call_start', model });

      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: definition.systemPrompt,
        tools: anthropicTools,
        messages,
      });

      const apiDuration = performance.now() - apiStartTime;
      await hooks.emit({
        type: 'api_call_end',
        model,
        durationMs: apiDuration,
        inputTokens: response.usage?.input_tokens,
        outputTokens: response.usage?.output_tokens,
      });

      // Process response content
      const assistantContent: Anthropic.ContentBlock[] = [];
      let hasToolUse = false;

      for (const block of response.content) {
        assistantContent.push(block);

        if (block.type === 'text') {
          finalResponse = block.text;
        } else if (block.type === 'tool_use') {
          hasToolUse = true;
        }
      }

      // Add assistant message
      messages.push({
        role: 'assistant',
        content: assistantContent,
      });

      // If no tool use, we're done
      if (!hasToolUse || response.stop_reason === 'end_turn') {
        break;
      }

      // Process tool calls
      const toolResults: Anthropic.ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;

        const toolName = block.name;
        const toolInput = block.input as Record<string, unknown>;

        await hooks.emit({
          type: 'pre_tool_use',
          tool: toolName,
          args: toolInput,
        });

        const toolStartTime = performance.now();
        let toolResult: unknown;

        try {
          toolResult = await executeSubagentTool(
            toolName,
            toolInput,
            mcpTools,
            definition.tools
          );
          toolCallCount++;

          const toolDuration = performance.now() - toolStartTime;
          await hooks.emit({
            type: 'post_tool_use',
            tool: toolName,
            args: toolInput,
            result: toolResult,
            durationMs: toolDuration,
          });
        } catch (error) {
          const toolError = error instanceof Error ? error : new Error(String(error));
          await hooks.emit({
            type: 'error',
            tool: toolName,
            error: toolError,
          });
          toolResult = { error: toolError.message };
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(toolResult, null, 2),
        });
      }

      // Add tool results
      messages.push({
        role: 'user',
        content: toolResults,
      });
    }

    const durationMs = performance.now() - startTime;
    await hooks.emit({ type: 'agent_end', result: finalResponse });

    return {
      response: finalResponse,
      toolCallCount,
      durationMs,
      success: true,
    };
  } catch (error) {
    const durationMs = performance.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (verbose) {
      console.error(`Subagent error: ${errorMessage}`);
    }

    return {
      response: `Error running subagent: ${errorMessage}`,
      toolCallCount: 0,
      durationMs,
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Executes a tool call for a subagent.
 */
async function executeSubagentTool(
  toolName: string,
  input: Record<string, unknown>,
  mcpTools: InProcessMcpTools,
  allowedTools: string[]
): Promise<unknown> {
  // Check if tool is allowed for this subagent
  if (!allowedTools.includes(toolName)) {
    throw new Error(`Tool ${toolName} is not allowed for this subagent`);
  }

  switch (toolName) {
    case 'query_context':
      return mcpTools.queryContext({
        query: input.query as string,
        domains: input.domains as string[] | undefined,
        tags: input.tags as string[] | undefined,
        limit: (input.limit as number) || 5,
      });

    case 'curate_context':
      return mcpTools.curateContext({
        domain: input.domain as string,
        topic: input.topic as string,
        content: input.content as string,
        tags: input.tags as string[] | undefined,
        sourceFile: input.sourceFile as string | undefined,
        language: input.language as string | undefined,
      });

    case 'list_contexts':
      return mcpTools.listContexts({
        domain: input.domain as string | undefined,
        includeSummaries: (input.includeSummaries as boolean) || false,
      });

    case 'get_context':
      return mcpTools.getContext({
        domain: input.domain as string,
        topic: input.topic as string,
      });

    case 'delete_context':
      return mcpTools.deleteContext({
        domain: input.domain as string,
        topic: input.topic as string,
        confirm: input.confirm as true,
      });

    case 'get_stats':
      return mcpTools.getStats();

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
}

/**
 * Fallback subagent implementation when no API key is available.
 * Uses simple search without AI enhancement.
 */
async function runSubagentFallback(
  agentType: keyof typeof SUBAGENT_DEFINITIONS,
  prompt: string,
  options: SubagentOptions,
  startTime: number
): Promise<SubagentResult> {
  // Note: definition is available but not used in fallback mode
  // const definition = SUBAGENT_DEFINITIONS[agentType];

  try {
    const contextTree = createContextTree(options.storagePath);
    await contextTree.initialize();
    const mcpTools = createInProcessMcpTools(contextTree);

    let response = '';
    let toolCallCount = 0;

    // Perform basic operations based on subagent type
    switch (agentType) {
      case 'context-searcher': {
        const results = await mcpTools.queryContext({
          query: prompt,
          limit: 10,
        });
        toolCallCount++;

        if (results.length === 0) {
          response = `No contexts found matching "${prompt}". Try a different search term or check available contexts.`;
        } else {
          response = `Found ${results.length} result(s) for "${prompt}":\n\n`;
          for (const result of results) {
            response += `**${result.context.domain}/${result.context.topic}** (score: ${result.score.toFixed(2)})\n`;
            response += `${result.context.content.substring(0, 200)}...\n`;
            response += `Tags: ${result.context.metadata.tags.join(', ') || 'none'}\n\n`;
          }
        }
        break;
      }

      case 'context-curator': {
        response = `To curate context, please use the CLI:\n\n`;
        response += `byterover curate -d <domain> -t <topic> -c "Your content here"\n\n`;
        response += `Or use the interactive mode:\n`;
        response += `byterover curate --interactive\n\n`;
        response += `AI-assisted curation requires an ANTHROPIC_API_KEY.`;
        break;
      }

      case 'analytics-expert': {
        const stats = await mcpTools.getStats();
        toolCallCount++;

        const estimatedTimeSavedMinutes = stats.totalRetrievals * 2;
        const estimatedTimeSavedHours = (estimatedTimeSavedMinutes / 60).toFixed(1);

        response = `## Context Tree Analytics\n\n`;
        response += `### Overview\n`;
        response += `- **Total Contexts:** ${stats.totalContexts}\n`;
        response += `- **Total Domains:** ${stats.totalDomains}\n`;
        response += `- **Total Retrievals:** ${stats.totalRetrievals}\n\n`;

        response += `### ROI Estimate\n`;
        response += `- Estimated time saved: **${estimatedTimeSavedHours} hours**\n`;
        response += `- (Based on ~2 minutes saved per context retrieval)\n\n`;

        response += `### Contexts by Domain\n`;
        for (const [domain, count] of Object.entries(stats.contextsByDomain)) {
          response += `- ${domain}: ${count} context(s)\n`;
        }

        if (stats.topTags.length > 0) {
          response += `\n### Top Tags\n`;
          for (const { tag, count } of stats.topTags.slice(0, 5)) {
            response += `- ${tag}: ${count} usage(s)\n`;
          }
        }
        break;
      }

      case 'knowledge-linker': {
        const listResult = await mcpTools.listContexts({ includeSummaries: false });
        toolCallCount++;

        if (listResult.type === 'domains' && listResult.items.length > 0) {
          response = `## Knowledge Map\n\n`;
          response += `Found ${listResult.total} domain(s) to analyze:\n\n`;
          for (const item of listResult.items as Array<{ domain: string; topicCount: number }>) {
            response += `- **${item.domain}**: ${item.topicCount} topic(s)\n`;
          }
          response += `\nFor detailed relationship analysis, set ANTHROPIC_API_KEY.`;
        } else {
          response = `No domains found. Create some contexts first using:\n`;
          response += `byterover curate -d <domain> -t <topic> -c "content"`;
        }
        break;
      }

      default:
        response = `Subagent ${agentType} requires ANTHROPIC_API_KEY for full functionality.`;
    }

    return {
      response,
      toolCallCount,
      durationMs: performance.now() - startTime,
      success: true,
    };
  } catch (error) {
    return {
      response: `Error: ${error instanceof Error ? error.message : String(error)}`,
      toolCallCount: 0,
      durationMs: performance.now() - startTime,
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

/**
 * Gets the list of available subagent types.
 *
 * @returns Array of subagent type names
 */
export function getAvailableSubagents(): string[] {
  return Object.keys(SUBAGENT_DEFINITIONS);
}

/**
 * Gets a subagent definition by type.
 *
 * @param agentType - The subagent type
 * @returns The subagent definition or undefined
 */
export function getSubagentDefinition(
  agentType: string
): SubagentDefinition | undefined {
  return SUBAGENT_DEFINITIONS[agentType];
}
