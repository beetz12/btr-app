/**
 * Byterover Agent Hooks
 * Provides lifecycle hooks for monitoring and extending agent behavior.
 */

/**
 * Hook events for monitoring agent behavior.
 * These events are emitted at key points in the agent lifecycle.
 */
export type HookEvent =
  | { type: 'pre_tool_use'; tool: string; args: unknown }
  | { type: 'post_tool_use'; tool: string; args: unknown; result: unknown; durationMs: number }
  | { type: 'error'; tool: string; error: Error }
  | { type: 'agent_start'; prompt: string }
  | { type: 'agent_end'; result: string }
  | { type: 'tool_not_found'; tool: string }
  | { type: 'api_call_start'; model: string }
  | { type: 'api_call_end'; model: string; durationMs: number; inputTokens?: number; outputTokens?: number };

/**
 * Hook handler function type.
 * Handlers can be sync or async.
 */
export type HookHandler = (event: HookEvent) => void | Promise<void>;

/**
 * Usage statistics tracked by the usage tracking hook.
 */
export interface UsageStats {
  /** Total number of tool calls */
  totalToolCalls: number;
  /** Count of calls per tool */
  toolCallCounts: Record<string, number>;
  /** Total duration of all tool calls in ms */
  totalToolDurationMs: number;
  /** Number of errors encountered */
  errorCount: number;
  /** Number of agent runs */
  agentRunCount: number;
  /** Total API call duration in ms */
  totalApiDurationMs: number;
  /** Total input tokens used */
  totalInputTokens: number;
  /** Total output tokens used */
  totalOutputTokens: number;
}

/**
 * Hooks manager for agent lifecycle events.
 * Allows registering multiple handlers that are called for each event.
 */
export class HooksManager {
  private handlers: HookHandler[] = [];

  /**
   * Register a hook handler.
   * Handlers are called in the order they are registered.
   *
   * @param handler - The handler function to register
   */
  register(handler: HookHandler): void {
    this.handlers.push(handler);
  }

  /**
   * Remove a hook handler.
   *
   * @param handler - The handler function to remove
   */
  unregister(handler: HookHandler): void {
    const index = this.handlers.indexOf(handler);
    if (index !== -1) {
      this.handlers.splice(index, 1);
    }
  }

  /**
   * Emit an event to all registered handlers.
   * Handlers are called sequentially in registration order.
   * Errors in handlers are caught and logged but don't stop other handlers.
   *
   * @param event - The event to emit
   */
  async emit(event: HookEvent): Promise<void> {
    for (const handler of this.handlers) {
      try {
        await handler(event);
      } catch (error) {
        // Log handler errors but don't propagate them
        console.error(
          `[HooksManager] Error in hook handler:`,
          error instanceof Error ? error.message : error
        );
      }
    }
  }

  /**
   * Remove all registered handlers.
   */
  clear(): void {
    this.handlers = [];
  }

  /**
   * Get the number of registered handlers.
   */
  get handlerCount(): number {
    return this.handlers.length;
  }
}

/**
 * Creates a logging hook for debugging agent behavior.
 * Logs events to console with optional verbose mode for detailed output.
 *
 * @param verbose - If true, logs full event details; otherwise logs summary
 * @returns A hook handler function
 *
 * @example
 * ```typescript
 * const hooks = new HooksManager();
 * hooks.register(createLoggingHook(true));
 * ```
 */
export function createLoggingHook(verbose: boolean): HookHandler {
  return (event: HookEvent): void => {
    const timestamp = new Date().toISOString();

    switch (event.type) {
      case 'agent_start':
        console.log(`[${timestamp}] Agent started with prompt: ${truncateString(event.prompt, verbose ? 200 : 50)}`);
        break;

      case 'agent_end':
        console.log(`[${timestamp}] Agent completed`);
        if (verbose) {
          console.log(`  Result: ${truncateString(event.result, 500)}`);
        }
        break;

      case 'pre_tool_use':
        console.log(`[${timestamp}] Calling tool: ${event.tool}`);
        if (verbose) {
          console.log(`  Args: ${JSON.stringify(event.args, null, 2)}`);
        }
        break;

      case 'post_tool_use':
        console.log(`[${timestamp}] Tool ${event.tool} completed in ${event.durationMs.toFixed(2)}ms`);
        if (verbose) {
          console.log(`  Result: ${truncateString(JSON.stringify(event.result), 300)}`);
        }
        break;

      case 'error':
        console.error(`[${timestamp}] Error in tool ${event.tool}: ${event.error.message}`);
        if (verbose && event.error.stack) {
          console.error(`  Stack: ${event.error.stack}`);
        }
        break;

      case 'tool_not_found':
        console.warn(`[${timestamp}] Tool not found: ${event.tool}`);
        break;

      case 'api_call_start':
        console.log(`[${timestamp}] API call started (model: ${event.model})`);
        break;

      case 'api_call_end':
        console.log(
          `[${timestamp}] API call completed in ${event.durationMs.toFixed(2)}ms` +
          (event.inputTokens ? ` (in: ${event.inputTokens}, out: ${event.outputTokens})` : '')
        );
        break;
    }
  };
}

/**
 * Creates a usage tracking hook that accumulates statistics.
 * Returns a hook handler and a function to retrieve the current stats.
 *
 * @returns Object with handler and getStats function
 *
 * @example
 * ```typescript
 * const { handler, getStats, resetStats } = createUsageTrackingHook();
 * hooks.register(handler);
 * // ... run agent ...
 * const stats = getStats();
 * console.log(`Total tool calls: ${stats.totalToolCalls}`);
 * ```
 */
export function createUsageTrackingHook(): {
  handler: HookHandler;
  getStats: () => UsageStats;
  resetStats: () => void;
} {
  let stats: UsageStats = createEmptyStats();

  function createEmptyStats(): UsageStats {
    return {
      totalToolCalls: 0,
      toolCallCounts: {},
      totalToolDurationMs: 0,
      errorCount: 0,
      agentRunCount: 0,
      totalApiDurationMs: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
    };
  }

  const handler: HookHandler = (event: HookEvent): void => {
    switch (event.type) {
      case 'agent_start':
        stats.agentRunCount++;
        break;

      case 'pre_tool_use':
        stats.totalToolCalls++;
        stats.toolCallCounts[event.tool] = (stats.toolCallCounts[event.tool] || 0) + 1;
        break;

      case 'post_tool_use':
        stats.totalToolDurationMs += event.durationMs;
        break;

      case 'error':
        stats.errorCount++;
        break;

      case 'api_call_end':
        stats.totalApiDurationMs += event.durationMs;
        if (event.inputTokens) {
          stats.totalInputTokens += event.inputTokens;
        }
        if (event.outputTokens) {
          stats.totalOutputTokens += event.outputTokens;
        }
        break;
    }
  };

  return {
    handler,
    getStats: () => ({ ...stats }),
    resetStats: () => {
      stats = createEmptyStats();
    },
  };
}

/**
 * Creates a hook that calls a callback when specific tool is used.
 *
 * @param toolName - The tool name to watch for
 * @param callback - Function called when the tool is used
 * @returns A hook handler function
 */
export function createToolWatchHook(
  toolName: string,
  callback: (event: HookEvent & { type: 'post_tool_use' }) => void
): HookHandler {
  return (event: HookEvent): void => {
    if (event.type === 'post_tool_use' && event.tool === toolName) {
      callback(event);
    }
  };
}

/**
 * Creates a hook that enforces a timeout on tool calls.
 * Note: This hook only logs warnings; actual timeout enforcement
 * should be done in the tool execution layer.
 *
 * @param timeoutMs - Maximum allowed duration in milliseconds
 * @returns A hook handler function
 */
export function createTimeoutWarningHook(timeoutMs: number): HookHandler {
  return (event: HookEvent): void => {
    if (event.type === 'post_tool_use' && event.durationMs > timeoutMs) {
      console.warn(
        `[Timeout Warning] Tool ${event.tool} took ${event.durationMs.toFixed(2)}ms ` +
        `(threshold: ${timeoutMs}ms)`
      );
    }
  };
}

/**
 * Truncates a string to a maximum length, adding ellipsis if truncated.
 */
function truncateString(str: string, maxLength: number): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.substring(0, maxLength - 3) + '...';
}

/**
 * Global hooks manager instance.
 * This is the default instance used by the agent if no custom manager is provided.
 */
export const globalHooks = new HooksManager();
