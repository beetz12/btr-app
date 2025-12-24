/**
 * Byterover Agent
 * Main agent implementation using Anthropic SDK for intelligent context search.
 */

import Anthropic from '@anthropic-ai/sdk';
import * as readline from 'node:readline';
import { createContextTree } from '../core/context-tree.js';
import {
  createInProcessMcpTools,
  type InProcessMcpTools,
} from '../mcp/server.js';
import { TOOL_DEFINITIONS } from '../mcp/tools.js';
import { globalHooks, type HooksManager, createLoggingHook } from './hooks.js';
import {
  SessionManager,
  createSessionManager,
  type AgentSession,
} from './sessions.js';

/**
 * Options for running the Byterover agent.
 */
export interface AgentOptions {
  /** Model to use (defaults to claude-sonnet-4-20250514) */
  model?: string;
  /** Maximum tokens in response (defaults to 4096) */
  maxTokens?: number;
  /** Enable verbose logging */
  verbose?: boolean;
  /** Custom hooks manager */
  hooks?: HooksManager;
  /** Anthropic API key (defaults to ANTHROPIC_API_KEY env var) */
  apiKey?: string;
  /** Custom storage path for context tree */
  storagePath?: string;
  /** Session ID to continue (for multi-turn) */
  sessionId?: string;
}

/**
 * Result from agent execution.
 */
export interface AgentResult {
  /** The agent's response */
  response: string;
  /** Number of tool calls made */
  toolCallCount: number;
  /** Duration in milliseconds */
  durationMs: number;
  /** Session ID if session tracking is enabled */
  sessionId?: string;
  /** Context IDs that were retrieved */
  contextIds: string[];
}

/**
 * System prompt for the Byterover agent.
 */
const SYSTEM_PROMPT = `You are Byterover, an intelligent context retrieval assistant. Your job is to help developers find and understand project knowledge stored in the Byterover context tree.

## Your Capabilities

You have access to the following tools:
- **query_context**: Search for relevant contexts using keywords
- **list_contexts**: Browse domains and topics in the tree
- **get_context**: Retrieve a specific context by domain/topic
- **curate_context**: Add or update context in the tree
- **delete_context**: Remove context from the tree
- **get_stats**: Get usage statistics and analytics

## How to Help Users

1. **For search queries**: Use query_context to find relevant knowledge. If results aren't perfect, try different keywords or list available domains first.

2. **For browsing**: Use list_contexts to show available domains, then drill into specific domains to show topics.

3. **For specific lookups**: Use get_context when you know the exact domain/topic.

4. **For adding knowledge**: Use curate_context to store new information. Choose descriptive domains and topics.

5. **For analytics**: Use get_stats to show usage patterns and ROI.

## Response Guidelines

- Be concise but thorough
- Quote relevant sections from retrieved contexts
- Explain why certain contexts are relevant
- Suggest related queries if results are incomplete
- Format code blocks with proper syntax highlighting
- Use markdown formatting for clarity

## Important Notes

- Domains and topics use kebab-case (e.g., "api-design", "jwt-flow")
- Tags help with searchability - suggest relevant tags when curating
- Each retrieval is tracked for ROI calculations`;

/**
 * Runs the Byterover agent with a prompt.
 * Uses Claude to intelligently search and return relevant context.
 *
 * @param prompt - The user's query/prompt
 * @param options - Optional configuration
 * @returns The agent's response
 *
 * @example
 * ```typescript
 * const result = await runByteroverAgent(
 *   'How does authentication work in this project?',
 *   { verbose: true }
 * );
 * console.log(result.response);
 * ```
 */
export async function runByteroverAgent(
  prompt: string,
  options: AgentOptions = {}
): Promise<AgentResult> {
  const startTime = performance.now();
  const {
    model = 'claude-sonnet-4-20250514',
    maxTokens = 4096,
    verbose = false,
    hooks = globalHooks,
    storagePath,
  } = options;

  // Check for API key
  const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return runAgentFallback(prompt, options, startTime);
  }

  // Set up verbose logging if enabled
  if (verbose && hooks.handlerCount === 0) {
    hooks.register(createLoggingHook(true));
  }

  try {
    // Initialize context tree and tools
    const contextTree = createContextTree(storagePath);
    await contextTree.initialize();
    const mcpTools = createInProcessMcpTools(contextTree);

    // Format tools for Anthropic API
    const anthropicTools: Anthropic.Tool[] = TOOL_DEFINITIONS.map((tool) => ({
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
    const contextIds: string[] = [];
    const maxIterations = 15;

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      const apiStartTime = performance.now();
      await hooks.emit({ type: 'api_call_start', model });

      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: SYSTEM_PROMPT,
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
          toolResult = await executeTool(toolName, toolInput, mcpTools);
          toolCallCount++;

          // Track context IDs from results
          const ids = extractContextIds(toolResult);
          contextIds.push(...ids);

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
      contextIds: [...new Set(contextIds)],
    };
  } catch (error) {
    const durationMs = performance.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);

    if (verbose) {
      console.error(`Agent error: ${errorMessage}`);
    }

    // Check for specific API errors
    if (errorMessage.includes('401') || errorMessage.includes('authentication')) {
      return {
        response: `API authentication failed. Please check your ANTHROPIC_API_KEY.`,
        toolCallCount: 0,
        durationMs,
        contextIds: [],
      };
    }

    return {
      response: `Error: ${errorMessage}`,
      toolCallCount: 0,
      durationMs,
      contextIds: [],
    };
  }
}

/**
 * Runs an interactive agent session for multi-turn conversations.
 * Uses readline for user input and maintains conversation history.
 *
 * @param options - Optional configuration
 *
 * @example
 * ```typescript
 * await runInteractiveAgent({ verbose: true });
 * ```
 */
export async function runInteractiveAgent(
  options: AgentOptions = {}
): Promise<void> {
  const {
    model = 'claude-sonnet-4-20250514',
    maxTokens = 4096,
    verbose = false,
    hooks = globalHooks,
    storagePath,
  } = options;

  // Check for API key
  const apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.log('No ANTHROPIC_API_KEY found. Running in fallback mode (simple search only).');
    console.log('Set ANTHROPIC_API_KEY for full AI-powered conversations.\n');
  }

  // Set up verbose logging if enabled
  if (verbose && hooks.handlerCount === 0) {
    hooks.register(createLoggingHook(true));
  }

  // Initialize session manager
  const sessionManager = createSessionManager();
  await sessionManager.initialize();

  // Create or resume session
  let session: AgentSession;
  if (options.sessionId) {
    const existingSession = await sessionManager.get(options.sessionId);
    if (existingSession) {
      session = existingSession;
      console.log(`Resuming session ${session.id}`);
      console.log(`Previous messages: ${session.messages.length}\n`);
    } else {
      session = await sessionManager.create();
      console.log(`Session ${options.sessionId} not found. Created new session: ${session.id}\n`);
    }
  } else {
    session = await sessionManager.create();
    console.log(`New session: ${session.id}\n`);
  }

  // Initialize context tree and tools
  const contextTree = createContextTree(storagePath);
  await contextTree.initialize();
  const mcpTools = createInProcessMcpTools(contextTree);

  // Set up readline interface
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log('Byterover Interactive Agent');
  console.log('Type "help" for commands, "exit" to quit.\n');

  // Build conversation history for API
  const messages: Anthropic.MessageParam[] = [];

  // Restore previous messages from session
  for (const msg of session.messages) {
    messages.push({
      role: msg.role,
      content: msg.content,
    });
  }

  // Prompt function
  const promptUser = (): void => {
    rl.question('You: ', async (input) => {
      const trimmedInput = input.trim();

      if (!trimmedInput) {
        promptUser();
        return;
      }

      // Handle commands
      if (trimmedInput.toLowerCase() === 'exit' || trimmedInput.toLowerCase() === 'quit') {
        console.log('\nGoodbye!');
        rl.close();
        return;
      }

      if (trimmedInput.toLowerCase() === 'help') {
        printHelp();
        promptUser();
        return;
      }

      if (trimmedInput.toLowerCase() === 'clear') {
        messages.length = 0;
        console.log('Conversation cleared.\n');
        promptUser();
        return;
      }

      if (trimmedInput.toLowerCase() === 'session') {
        console.log(`Session ID: ${session.id}`);
        console.log(`Messages: ${session.messages.length}`);
        console.log(`Contexts used: ${session.contextUsed.length}\n`);
        promptUser();
        return;
      }

      // Add user message to session
      await sessionManager.update(session.id, {
        role: 'user',
        content: trimmedInput,
      });

      // Process with agent or fallback
      if (apiKey) {
        await processWithAgent(
          trimmedInput,
          messages,
          apiKey,
          model,
          maxTokens,
          mcpTools,
          hooks,
          session,
          sessionManager
        );
      } else {
        await processWithFallback(
          trimmedInput,
          mcpTools,
          session,
          sessionManager
        );
      }

      promptUser();
    });
  };

  promptUser();
}

/**
 * Processes a user message with the full AI agent.
 */
async function processWithAgent(
  input: string,
  messages: Anthropic.MessageParam[],
  apiKey: string,
  model: string,
  maxTokens: number,
  mcpTools: InProcessMcpTools,
  hooks: HooksManager,
  session: AgentSession,
  sessionManager: SessionManager
): Promise<void> {
  try {
    const client = new Anthropic({ apiKey });

    // Add user message
    messages.push({ role: 'user', content: input });

    // Format tools
    const anthropicTools: Anthropic.Tool[] = TOOL_DEFINITIONS.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
    }));

    await hooks.emit({ type: 'agent_start', prompt: input });

    const contextIds: string[] = [];
    const maxIterations = 10;

    for (let iteration = 0; iteration < maxIterations; iteration++) {
      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: SYSTEM_PROMPT,
        tools: anthropicTools,
        messages,
      });

      // Process response
      const assistantContent: Anthropic.ContentBlock[] = [];
      let textResponse = '';
      let hasToolUse = false;

      for (const block of response.content) {
        assistantContent.push(block);
        if (block.type === 'text') {
          textResponse = block.text;
        } else if (block.type === 'tool_use') {
          hasToolUse = true;
        }
      }

      messages.push({ role: 'assistant', content: assistantContent });

      // Output text response
      if (textResponse) {
        console.log(`\nByterover: ${textResponse}\n`);

        // Save to session
        await sessionManager.update(session.id, {
          role: 'assistant',
          content: textResponse,
        });
      }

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

        await hooks.emit({ type: 'pre_tool_use', tool: toolName, args: toolInput });

        let toolResult: unknown;
        try {
          toolResult = await executeTool(toolName, toolInput, mcpTools);

          // Track context IDs
          const ids = extractContextIds(toolResult);
          contextIds.push(...ids);

          await hooks.emit({
            type: 'post_tool_use',
            tool: toolName,
            args: toolInput,
            result: toolResult,
            durationMs: 0,
          });
        } catch (error) {
          toolResult = { error: error instanceof Error ? error.message : String(error) };
        }

        toolResults.push({
          type: 'tool_result',
          tool_use_id: block.id,
          content: JSON.stringify(toolResult, null, 2),
        });
      }

      messages.push({ role: 'user', content: toolResults });
    }

    // Save context IDs to session
    if (contextIds.length > 0) {
      await sessionManager.addContextsUsed(session.id, contextIds);
    }

    await hooks.emit({ type: 'agent_end', result: '' });
  } catch (error) {
    console.error(`\nError: ${error instanceof Error ? error.message : String(error)}\n`);
  }
}

/**
 * Processes a user message with fallback (simple search).
 */
async function processWithFallback(
  input: string,
  mcpTools: InProcessMcpTools,
  session: AgentSession,
  sessionManager: SessionManager
): Promise<void> {
  try {
    // Simple keyword search
    const results = await mcpTools.queryContext({
      query: input,
      limit: 5,
    });

    let response = '';

    if (results.length === 0) {
      response = `No contexts found for "${input}". Try different keywords or list available contexts with "list".`;
    } else {
      response = `Found ${results.length} result(s):\n\n`;
      for (const result of results) {
        response += `**${result.context.domain}/${result.context.topic}** (score: ${result.score.toFixed(2)})\n`;
        response += `${result.context.content.substring(0, 150)}...\n`;
        response += `Tags: ${result.context.metadata.tags.join(', ') || 'none'}\n\n`;
      }
    }

    console.log(`\nByterover: ${response}\n`);

    // Save to session
    await sessionManager.update(session.id, {
      role: 'assistant',
      content: response,
    });

    // Track context IDs
    const contextIds = results.map((r) => r.context.id);
    if (contextIds.length > 0) {
      await sessionManager.addContextsUsed(session.id, contextIds);
    }
  } catch (error) {
    console.error(`\nError: ${error instanceof Error ? error.message : String(error)}\n`);
  }
}

/**
 * Executes a tool call.
 */
async function executeTool(
  toolName: string,
  input: Record<string, unknown>,
  mcpTools: InProcessMcpTools
): Promise<unknown> {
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
 * Extracts context IDs from tool results.
 */
function extractContextIds(result: unknown): string[] {
  const ids: string[] = [];

  if (!result) return ids;

  // Handle array of search results
  if (Array.isArray(result)) {
    for (const item of result) {
      if (item?.context?.id) {
        ids.push(item.context.id);
      }
    }
  }

  // Handle single context
  if (typeof result === 'object' && 'id' in (result as Record<string, unknown>)) {
    ids.push((result as Record<string, unknown>).id as string);
  }

  return ids;
}

/**
 * Fallback implementation when no API key is available.
 */
async function runAgentFallback(
  prompt: string,
  options: AgentOptions,
  startTime: number
): Promise<AgentResult> {
  try {
    const contextTree = createContextTree(options.storagePath);
    await contextTree.initialize();
    const mcpTools = createInProcessMcpTools(contextTree);

    // Perform simple search
    const results = await mcpTools.queryContext({
      query: prompt,
      limit: 10,
    });

    let response = '';

    if (results.length === 0) {
      response = `No contexts found matching "${prompt}".\n\n`;
      response += `Tips:\n`;
      response += `- Try different keywords\n`;
      response += `- Use 'byterover list' to see available domains\n`;
      response += `- Set ANTHROPIC_API_KEY for AI-powered search\n`;
    } else {
      response = `Found ${results.length} result(s) for "${prompt}":\n\n`;

      for (const result of results) {
        response += `## ${result.context.domain}/${result.context.topic}\n`;
        response += `Score: ${result.score.toFixed(2)} | `;
        response += `Matched: ${result.matchedTerms.join(', ')}\n\n`;
        response += `${result.context.content}\n\n`;
        response += `---\n\n`;
      }

      response += `\nNote: For more intelligent search, set ANTHROPIC_API_KEY.`;
    }

    return {
      response,
      toolCallCount: 1,
      durationMs: performance.now() - startTime,
      contextIds: results.map((r) => r.context.id),
    };
  } catch (error) {
    return {
      response: `Error: ${error instanceof Error ? error.message : String(error)}`,
      toolCallCount: 0,
      durationMs: performance.now() - startTime,
      contextIds: [],
    };
  }
}

/**
 * Prints help information for interactive mode.
 */
function printHelp(): void {
  console.log(`
Byterover Interactive Commands:
  help    - Show this help message
  clear   - Clear conversation history
  session - Show current session info
  exit    - Exit the interactive session

Query Examples:
  "How does authentication work?"
  "Show me all API endpoints"
  "What database patterns are used?"

The agent will automatically use tools to search and retrieve context.
`);
}

/**
 * Creates an agent instance that can be reused.
 *
 * @param options - Agent configuration options
 * @returns Object with agent methods
 */
export function createByteroverAgent(options: AgentOptions = {}): {
  run: (prompt: string) => Promise<AgentResult>;
  runInteractive: () => Promise<void>;
} {
  return {
    run: (prompt: string) => runByteroverAgent(prompt, options),
    runInteractive: () => runInteractiveAgent(options),
  };
}
