/**
 * Byterover Agent Module
 * Exports all agent functionality for the Context Intelligence system.
 */

// Main agent
export {
  runByteroverAgent,
  runInteractiveAgent,
  createByteroverAgent,
  type AgentOptions,
  type AgentResult,
} from './byterover-agent.js';

// Subagents
export {
  SUBAGENT_DEFINITIONS,
  runSubagent,
  getAvailableSubagents,
  getSubagentDefinition,
  type SubagentDefinition,
  type SubagentOptions,
  type SubagentResult,
} from './subagents.js';

// Hooks
export {
  HooksManager,
  globalHooks,
  createLoggingHook,
  createUsageTrackingHook,
  createToolWatchHook,
  createTimeoutWarningHook,
  type HookEvent,
  type HookHandler,
  type UsageStats,
} from './hooks.js';

// Sessions
export {
  SessionManager,
  createSessionManager,
  getDefaultSessionsPath,
  type AgentSession,
  type SessionMessage,
  type ListSessionsOptions,
} from './sessions.js';
