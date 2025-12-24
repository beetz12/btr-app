/**
 * Byterover MCP Module
 * Exports all MCP functionality for the Context Intelligence system.
 */

// Tool definitions and schemas
export {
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
  type DomainInfo,
  type TopicInfo,
  type ListResult,
  type DeleteResult,
} from './tools.js';

// Server implementations
export {
  createStdioMcpServer,
  createInProcessMcpTools,
  createInitializedMcpTools,
  type InProcessMcpTools,
} from './server.js';
