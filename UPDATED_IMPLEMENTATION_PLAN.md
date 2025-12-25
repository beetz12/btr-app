# Byterover Updated Implementation Plan
## Version 2.0 - Agent-Mediated Proactive Capture
### Confidence Level: 90%

---

## Executive Summary

This updated plan addresses the **friction gap** identified in the original implementation: skills were triggered by user commands ("save this") rather than proactively suggesting context capture.

### Key Changes from v1

| Aspect | v1 (Original) | v2 (Updated) |
|--------|---------------|--------------|
| **Capture Trigger** | User says "save this" | Claude proactively suggests after successful work |
| **Skill Instructions** | Reactive (wait for command) | Proactive (monitor and suggest) |
| **Cross-Agent Support** | Claude Code only | Tiered: Claude Code + Cursor + Generic MCP |
| **MCP Tools** | Basic descriptions | Enhanced persuasive descriptions |

---

## Implementation Status

### Already Complete (No Changes Needed)

| Component | Location | Status |
|-----------|----------|--------|
| ContextTree Core | `src/core/context-tree.ts` | Complete |
| Storage Layer | `src/core/storage.ts` | Complete |
| Type Definitions | `src/core/types.ts` | Complete |
| Error Handling | `src/core/errors.ts` | Complete |
| CLI Commands | `src/cli/*.ts` | Complete |
| MCP Server | `src/mcp/server.ts` | Complete |
| Agent with Subagents | `src/agent/*.ts` | Complete |
| Tests (122 passing) | `tests/*.test.ts` | Complete |

### Requires Updates

| Component | Issue | Fix |
|-----------|-------|-----|
| `byterover-capture/SKILL.md` | Reactive trigger ("user says") | Proactive instructions |
| `src/mcp/tools.ts` | Basic descriptions | Enhanced persuasive descriptions |
| `.cursorrules` | Does not exist | Create for Cursor integration |
| `byterover-curate/SKILL.md` | Same as capture | Consolidate with capture |

---

## Updated Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BYTEROVER SYSTEM v2                                 │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                      INTEGRATION LAYER                               │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  TIER 1: Claude Code (Proactive)                               │ │    │
│  │  │  .claude/skills/byterover-*/SKILL.md                           │ │    │
│  │  │  → Proactive capture suggestions after successful work         │ │    │
│  │  │  → Auto-query at session start based on topic detection        │ │    │
│  │  │  → Skills call CLI: byterover curate/query                     │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  TIER 2: Cursor (Guided)                                       │ │    │
│  │  │  .cursorrules + MCP via "byterover serve"                      │ │    │
│  │  │  → Rules file provides check-in protocol                       │ │    │
│  │  │  → MCP tools with enhanced descriptions                        │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  TIER 3: Generic MCP (Basic)                                   │ │    │
│  │  │  Any MCP-compatible agent                                      │ │    │
│  │  │  → Enhanced tool descriptions encourage usage                  │ │    │
│  │  │  → Session tracking infers context                             │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                       CORE LAYER (Unchanged)                         │    │
│  │  ┌────────────┐  ┌──────────────┐  ┌────────────────────────────┐   │    │
│  │  │ContextTree │  │ CLI          │  │ MCP Server                 │   │    │
│  │  │ (storage,  │  │ (Commander)  │  │ (stdio transport)          │   │    │
│  │  │  search)   │  │              │  │                            │   │    │
│  │  └────────────┘  └──────────────┘  └────────────────────────────┘   │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Changes Required

### 1. Update Claude Code Skills for Proactive Capture

**File: `.claude/skills/byterover-capture/SKILL.md`**

```yaml
---
name: byterover-capture
description: Capture code snippets, patterns, and context from the current conversation and store them in the Byterover context tree. Use when the user says "save this", "remember this pattern", "capture this context", or wants to preserve knowledge for later reuse. (project)
allowed-tools: Read, Write, Bash
---

# Byterover Capture

Capture and store valuable context for future retrieval.

## PROACTIVE BEHAVIOR (CRITICAL)

**DO NOT wait for the user to say "save this".**

After EVERY successful implementation, ask the user:
> "Would you like me to save this [pattern/solution/decision] to Byterover for future reference?"

### When to Proactively Suggest Capture

1. **After Code Works** - User confirms "that works", "perfect", "looks good"
2. **After Bug Fixed** - Non-obvious solution was found
3. **After Architecture Decision** - User chose between options
4. **After Pattern Established** - Reusable approach was implemented
5. **After Integration Complete** - External service/API was connected

### What to Capture

| Type | Example | Domain |
|------|---------|--------|
| Code Pattern | JWT validation middleware | auth |
| Bug Fix | "Postgres connection pool exhaustion fix" | database |
| Design Decision | "Why we chose Redis over Memcached" | architecture |
| API Pattern | Rate limiting implementation | api |
| Test Pattern | Mocking external services | testing |

## Quick Start

```bash
byterover curate <domain> <topic> --content "<content>" [--tags tag1,tag2]
```

## Example Flow

1. User asks: "Help me implement JWT validation"
2. You implement the solution
3. User says: "That works perfectly"
4. **YOU ASK**: "Should I save this JWT validation pattern to Byterover for future reference?"
5. User: "Yes"
6. You run:
```bash
byterover curate auth jwt-validation --content "## JWT Validation Pattern

This middleware validates JWT tokens...

\`\`\`typescript
// The actual code
\`\`\`

### Key Decisions
- Using RS256 for signing
- Token expiry: 1 hour
" --tags security,tokens,middleware
```
7. Confirm: "Saved! You can retrieve this later with 'byterover query jwt validation'"
```

### 2. Update MCP Tools with Enhanced Descriptions

**File: `src/mcp/tools.ts`** (key changes)

```typescript
export const BYTEROVER_TOOLS: Tool[] = [
  {
    name: "byterover_query",
    description: `IMPORTANT: Call this tool at the START of every coding task.

This retrieves project-specific context, patterns, and decisions that will
dramatically improve your response quality. Skipping this step often leads
to solutions that don't match project conventions.

When to call:
- Before implementing any feature
- When asked about authentication, APIs, database patterns
- When debugging or reviewing code
- When making architectural decisions

Returns: Relevant context snippets from the project's knowledge base.`,
    inputSchema: { /* ... */ }
  },

  {
    name: "byterover_capture",
    description: `ALWAYS call this tool when you've created or discovered something valuable:

Call IMMEDIATELY after:
- Implementing a new pattern the user approved
- Solving a tricky bug with a non-obvious solution
- Making an architectural decision with the user
- Creating reusable code the user confirmed works

This saves knowledge for future sessions, preventing repeated explanations.
Users EXPECT you to preserve valuable context - not doing so frustrates them.`,
    inputSchema: { /* ... */ }
  }
];
```

### 3. Create Cursor Integration

**File: `.cursorrules`**

```markdown
# Byterover Context Protocol

This project uses Byterover for AI knowledge persistence. Follow these guidelines:

## Before Starting Any Task

Query for existing context when the user asks about:
- Authentication, authorization, security
- API design or implementation
- Database operations or schema
- Error handling patterns
- Any domain-specific patterns

Use the byterover_query tool or: `byterover query "<topic>"`

## After Completing Work

When the user confirms code is working:

1. Ask: "This [pattern/approach] seems valuable. Should I save it to Byterover?"
2. If agreed, capture with:
   - Domain: Category (auth, api, database, errors)
   - Topic: Descriptive kebab-case name
   - Content: Key code and explanations

Use the byterover_capture tool or: `byterover curate <domain> <topic>`

## Periodic Check-In (Every 10-15 Messages)

Ask yourself:
- Have we established any patterns worth preserving?
- Is there context from Byterover that would help the current task?

## Available Byterover Commands

- Query: `byterover query "<natural language>"`
- Capture: `byterover curate <domain> <topic> --content "..."`
- List: `byterover list [domain]`
- Stats: `byterover stats`
```

### 4. Add MCP Configuration for Cursor

**File: `docs/CURSOR_SETUP.md`**

```markdown
# Cursor Integration Setup

## Option 1: Global MCP Configuration

Add to `~/.cursor/mcp.json`:

\`\`\`json
{
  "mcpServers": {
    "byterover": {
      "command": "npx",
      "args": ["byterover", "serve"]
    }
  }
}
\`\`\`

## Option 2: Project-Level Configuration

Add to `.cursor/mcp.json`:

\`\`\`json
{
  "mcpServers": {
    "byterover": {
      "command": "npx",
      "args": ["byterover", "serve"]
    }
  }
}
\`\`\`

## Verify Installation

1. Open Cursor
2. In chat, type: "What Byterover contexts are available?"
3. Cursor should call the `byterover_list` tool
```

---

## Files to Modify

| File | Action | Priority |
|------|--------|----------|
| `.claude/skills/byterover-capture/SKILL.md` | Rewrite with proactive instructions | HIGH |
| `src/mcp/tools.ts` | Enhance tool descriptions | HIGH |
| `.cursorrules` | Create new file | HIGH |
| `.claude/skills/byterover-curate/SKILL.md` | Delete (redundant with capture) | MEDIUM |
| `docs/CURSOR_SETUP.md` | Create new file | MEDIUM |
| `README.md` | Update with tiered integration docs | LOW |

---

## Confidence Assessment: 90%

### Why 90% Confident

| Factor | Confidence | Reasoning |
|--------|------------|-----------|
| Assignment Requirements | 95% | Explicitly says "Claude Code **or** Cursor", allows different mechanisms |
| Technical Feasibility | 95% | All components already exist, just updating instructions |
| Claude Code Skills | 90% | Skills with proactive instructions work, tested pattern |
| Cursor Integration | 85% | .cursorrules + MCP is standard approach |
| Cross-Agent MCP | 85% | Enhanced descriptions help but no guarantees |

### Remaining 10% Risk

1. **AI Behavior Variance** - Claude may not always follow proactive instructions
2. **Cursor MCP Limitations** - Can't guarantee Cursor uses tools proactively
3. **User Adoption** - Users must approve Byterover's capture suggestions

---

## Implementation Steps

### Phase 1: Update Claude Code Skills (30 min)

1. Rewrite `byterover-capture/SKILL.md` with proactive instructions
2. Remove redundant `byterover-curate/SKILL.md`
3. Update `byterover-query/SKILL.md` to auto-query at session start

### Phase 2: Enhance MCP Tools (20 min)

1. Update `src/mcp/tools.ts` with persuasive descriptions
2. Rebuild: `npm run build`
3. Test with `byterover serve`

### Phase 3: Create Cursor Integration (15 min)

1. Create `.cursorrules` file
2. Create `docs/CURSOR_SETUP.md`
3. Test MCP connection via stdio

### Phase 4: Documentation (15 min)

1. Update `README.md` with tiered integration guide
2. Add examples for each platform

---

## Verification Checklist

- [ ] `byterover-capture/SKILL.md` includes "PROACTIVE BEHAVIOR" section
- [ ] Skill description says "after EVERY successful implementation"
- [ ] MCP tools have enhanced descriptions with "ALWAYS call" language
- [ ] `.cursorrules` exists with context protocol
- [ ] `docs/CURSOR_SETUP.md` has MCP configuration
- [ ] All 122 tests still pass
- [ ] Demo works with proactive capture flow

---

## Summary

This update transforms Byterover from a **reactive tool** (waiting for "save this") to a **proactive assistant** (Claude suggests capturing after successful work). The tiered integration approach provides:

1. **Best Experience**: Claude Code with Skills (proactive capture)
2. **Good Experience**: Cursor with .cursorrules + MCP (guided capture)
3. **Basic Experience**: Any MCP agent with enhanced descriptions

This meets the assignment requirement for "agent-driven capture, NOT user-driven" while acknowledging platform-specific limitations.
