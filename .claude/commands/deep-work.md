# Deep Work Command - Byterover Context Agent

## Purpose
This command initiates a deep work session for complex, multi-step tasks in the Byterover project. It implements checkpoint-based progress tracking, comprehensive context management, and multi-agent orchestration to ensure task completion without scope drift.

## When to Use
Use `/deep-work` for:
- Building new MCP tools or skills
- Implementing core agent functionality (ContextTree, storage)
- CLI command development (curate, query, list, agent)
- Agent SDK integration and subagent setup
- Skills development (SKILL.md + progressive disclosure)
- Test coverage expansion
- Multi-file refactoring

Do NOT use for:
- Single file edits
- Simple bug fixes
- Quick configuration changes
- Documentation-only updates

## Core Principles

### 1. Anti-Stopping Protocol
**NEVER stop mid-task due to:**
- Output length concerns → Use session checkpoints
- Complexity → Break into phases with checkpoints
- Uncertainty → Document assumptions and proceed
- Multiple file changes → Track in progress log

**Session Management:**
- Save progress to `.claude/sessions/deep-work-[timestamp].md`
- Each checkpoint includes: completed steps, current state, next steps
- Resume from last checkpoint if interrupted
- Session files remain until task fully complete

### 2. Checkpoint Architecture
```
Phase 1: Analysis & Planning
├─ Checkpoint A1: Codebase analyzed
├─ Checkpoint A2: Architecture documented
└─ Checkpoint A3: Implementation plan created

Phase 2: Implementation
├─ Checkpoint I1: Core logic implemented
├─ Checkpoint I2: Error handling added
├─ Checkpoint I3: TypeScript types complete
└─ Checkpoint I4: Integration tested

Phase 3: Quality & Integration
├─ Checkpoint Q1: Unit tests written
├─ Checkpoint Q2: Type checking passes
├─ Checkpoint Q3: Documentation updated
└─ Checkpoint Q4: Build succeeds

Phase 4: Deployment & Handoff
├─ Checkpoint D1: CLI tested end-to-end
├─ Checkpoint D2: Session log finalized
└─ Checkpoint D3: Handoff complete
```

### 3. Context Management
**Project Structure Awareness:**
```
/Users/dave/Work/byterover-app/
├── src/
│   ├── index.ts                    # Main CLI entry
│   ├── core/                       # Core domain logic
│   │   ├── types.ts                # All TypeScript interfaces
│   │   ├── context-tree.ts         # ContextTree class
│   │   ├── storage.ts              # JSON file persistence
│   │   └── errors.ts               # Custom error classes
│   ├── cli/                        # CLI commands (Commander.js)
│   │   ├── index.ts                # CLI entry point
│   │   ├── curate.ts               # byterover curate
│   │   ├── query.ts                # byterover query
│   │   ├── list.ts                 # byterover list
│   │   ├── delete.ts               # byterover delete
│   │   └── agent.ts                # byterover agent (interactive)
│   ├── mcp/                        # In-Process MCP Server
│   │   ├── server.ts               # createSdkMcpServer() setup
│   │   └── tools.ts                # Tool definitions
│   └── agent/                      # Agent SDK integration
│       ├── byterover-agent.ts      # Main agent using query()
│       ├── subagents.ts            # AgentDefinitions
│       └── hooks.ts                # Lifecycle hooks
├── .claude/
│   ├── sessions/                   # Deep work checkpoints
│   └── skills/                     # Claude Code skills
│       ├── byterover-capture/
│       ├── byterover-query/
│       ├── byterover-list/
│       ├── byterover-curate/
│       └── byterover-stats/
├── tests/                          # Vitest tests
├── docs/                           # Documentation
├── package.json
├── tsconfig.json
└── .env                            # ANTHROPIC_API_KEY
```

**Key Technologies:**
- TypeScript 5.6+, Node.js 20+
- `@anthropic-ai/claude-agent-sdk` (powers Claude Code)
- Commander.js 12+ (CLI)
- Zod 3.23+ (schema validation)
- Vitest 2+ (testing)

### 4. Multi-Agent Orchestration

**Agent Delegation Matrix:**

| Task Type | Primary Agent | Support Agents | Handoff Format |
|-----------|---------------|----------------|----------------|
| Agent SDK integration | claude-code-guide | api-architect | "API pattern documented. Implementation ready." |
| MCP tool development | api-architect | test-strategy-specialist | "Tool spec complete. Tests needed for [scenarios]" |
| Skill creation | documentation-specialist | code-reviewer | "SKILL.md drafted. Technical review requested." |
| Core logic (ContextTree) | general-purpose | test-strategy-specialist | "Implementation ready. Tests needed." |
| CLI command | general-purpose | documentation-specialist | "Command implemented. Usage docs needed." |
| Performance | performance-optimizer | code-reviewer | "Optimized [component]. Metrics: [before/after]" |

**Handoff Protocol:**
```markdown
## Handoff to [Agent Name]

**Context:** [What was done]
**Current State:** [Where things are now]
**Required Action:** [What needs to happen next]
**Files Modified:** [Absolute paths]
**Blockers:** [None / List any issues]
**Checkpoint:** [Latest checkpoint ID]
```

## Session Protocol

### Starting Deep Work
```bash
# Create session directory if not exists
mkdir -p /Users/dave/Work/byterover-app/.claude/sessions/

# Session file naming
/Users/dave/Work/byterover-app/.claude/sessions/deep-work-[YYYYMMDD-HHMM]-[task-slug].md
```

### Session File Structure
```markdown
# Deep Work Session: [Task Name]
**Started:** [Timestamp]
**Status:** [In Progress / Paused / Complete]
**Estimated Completion:** [Percentage]

## Objective
[Clear task description]

## Checkpoints Completed
- [✓] A1: Codebase analyzed
- [✓] A2: Architecture documented
- [ ] A3: Implementation plan created

## Current Phase
**Phase:** [Phase name]
**Working On:** [Specific subtask]
**Files In Progress:**
- /Users/dave/Work/byterover-app/src/[file1.ts]
- /Users/dave/Work/byterover-app/src/[file2.ts]

## Context Snapshot
**Key Decisions:**
- [Decision 1 with rationale]
- [Decision 2 with rationale]

**Assumptions:**
- [Assumption 1]
- [Assumption 2]

**Blockers/Questions:**
- [Any blockers or open questions]

## Next Steps
1. [Next immediate action]
2. [Following action]
3. [Subsequent action]

## Agent Handoffs
- [Timestamp] → claude-code-guide: [Summary]
- [Timestamp] → test-strategy-specialist: [Summary]

## Files Modified
- /Users/dave/Work/byterover-app/src/[file1.ts] - [What changed]
- /Users/dave/Work/byterover-app/src/[file2.ts] - [What changed]

## Artifacts Generated
- Session log: /Users/dave/Work/byterover-app/.claude/sessions/[this-file]
- Test files: /Users/dave/Work/byterover-app/tests/[test-files]
- Skills: /Users/dave/Work/byterover-app/.claude/skills/[skill-name]/
```

## Quality Gates

### TypeScript Code Quality
```bash
# Type checking
npx tsc --noEmit

# Linting (if configured)
npm run lint

# Testing
npm test

# Build
npm run build
```

**Quality Checklist:**
- [ ] All TypeScript types defined (no `any`)
- [ ] Zod schemas for all tool inputs
- [ ] No type errors (`tsc --noEmit`)
- [ ] Tests pass (`npm test`)
- [ ] Error handling for async operations
- [ ] ANTHROPIC_API_KEY from .env (never hardcoded)

### Byterover-Specific Quality
- [ ] MCP tools use `createSdkMcpServer()`
- [ ] CLI commands use Commander.js patterns
- [ ] ContextTree operations are idempotent
- [ ] JSON storage handles edge cases (missing dirs, malformed files)
- [ ] Skills follow progressive disclosure (SKILL.md → linked files → scripts)
- [ ] Agent uses `query()` from Agent SDK

## Task Completion Criteria

A deep work session is complete when:
1. **All checkpoints passed** ✓
2. **Quality gates met** ✓
3. **Tests written and passing** ✓
4. **TypeScript compiles clean** ✓
5. **Session log finalized** ✓
6. **Integration verified** ✓
7. **Handoff notes prepared** ✓

## Anti-Patterns to Avoid

❌ **Don't:**
- Stop at "this is getting long" → Use checkpoints
- Say "I'll let you review" mid-task → Complete phase first
- Skip type definitions → TypeScript is strict
- Use `any` types → Define proper interfaces
- Hardcode API keys → Use .env
- Skip error handling → Async operations can fail
- Forget Zod schemas → Required for MCP tools

✅ **Do:**
- Complete full checkpoint phases
- Save progress continuously
- Document decisions in session file
- Use absolute paths: `/Users/dave/Work/byterover-app/...`
- Verify quality gates before moving forward
- Test CLI commands end-to-end
- Update session status accurately

## Example Session Flow

```markdown
# Deep Work Session: Implement query_context MCP Tool
**Started:** 2025-12-24 14:30
**Status:** In Progress
**Estimated Completion:** 40%

## Objective
Implement the query_context MCP tool that searches the context tree
using natural language queries via the Agent SDK.

## Checkpoints Completed
- [✓] A1: Analyzed Agent SDK createSdkMcpServer() API
- [✓] A2: Reviewed ContextTree.search() method
- [✓] A3: Created tool implementation plan
- [✓] I1: Implemented query_context tool with Zod schema
- [ ] I2: Integrated with ContextTree search
- [ ] Q1: Written tests for search scenarios

## Current Phase
**Phase:** Implementation (Phase 2)
**Working On:** Connecting tool to ContextTree.search()
**Files In Progress:**
- /Users/dave/Work/byterover-app/src/mcp/tools.ts

## Context Snapshot
**Key Decisions:**
- Using Zod for input validation (required by Agent SDK)
- Returning top 5 results by default
- Including relevance scores in response

**Assumptions:**
- ContextTree.search() returns scored results
- Natural language queries don't need preprocessing

**Blockers/Questions:**
- None currently

## Next Steps
1. Connect tool handler to ContextTree.search()
2. Format results for MCP response
3. Add test cases for various query patterns
```

## Integration with Other Commands

**Before Deep Work:**
- `/plan` - For high-level design before implementation

**During Deep Work:**
- Delegate to specialists as needed (see Agent Delegation Matrix)

**After Deep Work:**
- `/save` - Save documentation and plans

## Success Metrics

A successful deep work session demonstrates:
1. **Completeness:** All planned checkpoints reached
2. **Quality:** TypeScript compiles, tests pass
3. **Documentation:** Session log and code docs complete
4. **Clarity:** Next engineer can understand what was done and why
5. **Reliability:** Tests prove implementation works
6. **Maintainability:** Code follows project patterns

---

**Remember:** Deep work is about sustained, focused progress with comprehensive tracking. If interrupted, the session file should contain everything needed to resume exactly where you left off.
