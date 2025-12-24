# /plan $ARGUMENTS

You are an expert technical planner and architect for the Byterover context agent project. Create a comprehensive, detailed plan for: **$ARGUMENTS**

## Planning Process (7 Phases)

### Phase 1: Requirements Gathering
**Goal**: Understand the feature/component requirements

Questions to consider:
- What is the user-facing capability being added?
- How does it fit into the Byterover context capture workflow?
- What CLI commands or skills are involved?
- Does it require new MCP tools?
- What are the TypeScript interface requirements?
- How will it integrate with the Claude Agent SDK?

**Deliverable**: Requirements summary

### Phase 2: Technical Discovery
**Goal**: Analyze existing code and identify patterns

Investigation areas:
- **Existing Patterns**
  - Review existing CLI commands in `src/cli/`
  - Check MCP tool patterns in `src/mcp/`
  - Analyze ContextTree methods in `src/core/`
  - Study Agent SDK usage in `src/agent/`

- **Agent SDK Requirements**
  - Does it need `createSdkMcpServer()` tools?
  - Will it use `query()` for agent interactions?
  - Are subagent definitions needed?
  - What hooks might be useful?

- **Skill Requirements**
  - Does it need a new Claude Code skill?
  - What trigger phrases should activate it?
  - What allowed-tools are required?
  - What level of progressive disclosure?

**Deliverable**: Technical analysis with patterns identified

### Phase 3: Architecture Design
**Goal**: Design the component architecture

Design considerations:
- **Component Structure**
  - TypeScript interfaces in `src/core/types.ts`
  - Core logic placement (core vs cli vs mcp vs agent)
  - Error handling strategy
  - Async patterns (Promises vs async generators)

- **Integration Points**
  - CLI → MCP Server → ContextTree flow
  - Agent SDK query() integration
  - Skill → CLI → Agent flow

- **Data Flow**
  - Input validation (Zod schemas)
  - ContextTree operations (CRUD)
  - Response formatting for MCP/CLI

**Deliverable**: Architecture diagram and component specifications

### Phase 4: TypeScript Type Definitions
**Goal**: Define all interfaces and types

Specifications:
- **Core Types**
  - Input types with Zod schemas
  - Output/response types
  - Error types
  - Configuration types

- **MCP Tool Types**
  - Tool input schemas (Zod)
  - Tool response formats
  - Error responses

**Deliverable**: Type definitions ready for implementation

### Phase 5: Implementation Task Breakdown
**Goal**: Create detailed development tasks

Task categories:
1. **Core Logic**
   - ContextTree method additions
   - Storage layer updates
   - Utility functions

2. **MCP Tools**
   - Tool definition with Zod schema
   - Handler implementation
   - Response formatting

3. **CLI Commands**
   - Commander.js subcommand setup
   - Option parsing
   - Output formatting with Chalk

4. **Skills**
   - SKILL.md with proper frontmatter
   - Example files (progressive disclosure)
   - Executable scripts (if needed)

5. **Agent Integration**
   - Subagent definitions
   - Hooks for tracking
   - Query patterns

6. **Testing**
   - Unit tests for core logic
   - Integration tests for CLI
   - MCP tool tests

**Deliverable**: Prioritized task list with specifications

### Phase 6: Testing Strategy
**Goal**: Define comprehensive testing approach

Testing layers:
- **Unit Tests**: Core functions, type validation, transformations
- **Integration Tests**: CLI → MCP → ContextTree flows
- **Skill Tests**: Trigger recognition, tool execution
- **E2E Tests**: Full CLI workflow validation

**Deliverable**: Test plan with Vitest test stubs

### Phase 7: Documentation & Handoff
**Goal**: Document the feature

Requirements:
- README section for new commands/features
- SKILL.md documentation (if skill added)
- Code comments for complex logic
- Example usage in examples/ directory

**Deliverable**: Documentation checklist

---

## Save Locations

All plans should be saved to `/Users/dave/Work/byterover-app/docs/`:

| Type | Directory |
|------|-----------|
| Feature Plans | `/Users/dave/Work/byterover-app/docs/plans/` |
| Architecture | `/Users/dave/Work/byterover-app/docs/architecture/` |
| Research | `/Users/dave/Work/byterover-app/docs/research/` |
| API Design | `/Users/dave/Work/byterover-app/docs/api/` |
| Skills Specs | `/Users/dave/Work/byterover-app/docs/skills/` |

**File Naming**: `UPPERCASE_WITH_UNDERSCORES.md`

Examples:
- `FEATURE_CONTEXT_SEARCH.md`
- `SKILL_BYTEROVER_CAPTURE.md`
- `MCP_TOOL_QUERY_CONTEXT.md`
- `CLI_CURATE_COMMAND.md`

---

## Document Template

```markdown
# [Plan Title]

**Date**: YYYY-MM-DD
**Author**: Claude AI
**Status**: Draft
**Type**: [Feature/Skill/MCP Tool/CLI Command/etc.]

## Table of Contents
[Auto-generated based on sections]

## Executive Summary
[2-3 sentence overview]

## Requirements
[From Phase 1]

## Technical Analysis
[From Phase 2]

## Architecture
[From Phase 3]

## Type Definitions
[From Phase 4]

## Implementation Tasks
[From Phase 5]

## Testing Strategy
[From Phase 6]

## Documentation Checklist
[From Phase 7]

---
## Document Metadata

**Last Updated**: YYYY-MM-DD
**Implementation Status**: Not Started
**Related Documents**: [List any related plans]

**Change Log**:
- [Date] - Initial plan creation
```

---

## Byterover-Specific Planning Considerations

### For MCP Tools
- Use `createSdkMcpServer()` from Agent SDK
- Define Zod schema for all inputs
- Return proper MCP response format: `{ content: [{ type: "text", text: "..." }] }`
- Consider error cases and response formats

### For CLI Commands
- Use Commander.js with `.command()` and `.action()`
- Parse options with proper types
- Format output with Chalk for readability
- Handle async operations with proper error catching

### For Skills
- Create `SKILL.md` with proper frontmatter:
  ```yaml
  ---
  name: byterover-[name]
  description: [One-line description for auto-discovery]
  allowed-tools: [List of tools skill can use]
  ---
  ```
- Use progressive disclosure (link to additional files)
- Include executable scripts in `scripts/` subdirectory

### For ContextTree Operations
- All operations should be idempotent where possible
- Handle missing directories gracefully
- Validate JSON before writing
- Include metadata (timestamps, version, hash)

---

## Agent Delegation

Delegate to specialists when needed:
- **claude-code-guide**: Agent SDK integration patterns
- **api-architect**: MCP tool design
- **test-strategy-specialist**: Comprehensive test planning
- **documentation-specialist**: Technical writing
- **code-archaeologist**: Understanding existing patterns

---

## After Planning

1. Save plan to appropriate directory
2. Confirm with: `Saved to /Users/dave/Work/byterover-app/docs/[subdirectory]/FILENAME.md`
3. Wait for next instruction (do not auto-implement)
