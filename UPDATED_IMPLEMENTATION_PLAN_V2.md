# Byterover Updated Implementation Plan v2
## Corrected Architecture: CLI Agent + MCP Connection
### Confidence Level: 90%

---

## Critical Finding

The assignment requires:
> "Develop a CLI that allows users to **run the agent directly from the terminal**. The CLI should support **connecting the agent to a target coding assistant** such as Claude Code or Cursor."

**Gap Identified:** We have an AI agent in `src/agent/byterover-agent.ts` but it's **not exposed via CLI**!

---

## Corrected Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          BYTEROVER SYSTEM - CORRECTED                        │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                    CLI COMMANDS (User Interface)                     │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  REQUIREMENT 1: "Run the agent directly from the terminal"     │ │    │
│  │  │                                                                │ │    │
│  │  │  byterover agent "query"     ← Single-turn AI agent           │ │    │
│  │  │  byterover agent -i          ← Interactive REPL mode          │ │    │
│  │  │                                                                │ │    │
│  │  │  Uses: Anthropic SDK + Claude with Byterover tools            │ │    │
│  │  │  (Existing code in src/agent/byterover-agent.ts)              │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  REQUIREMENT 2: "Connecting to a target coding assistant"      │ │    │
│  │  │                                                                │ │    │
│  │  │  byterover serve             ← MCP server (stdio transport)   │ │    │
│  │  │                                                                │ │    │
│  │  │  Cursor connects via:    .cursor/mcp.json                     │ │    │
│  │  │  Claude Code connects:   claude mcp add byterover             │ │    │
│  │  │                                                                │ │    │
│  │  │  (Existing code in src/mcp/server.ts + src/cli/serve.ts)      │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  │                                                                      │    │
│  │  ┌────────────────────────────────────────────────────────────────┐ │    │
│  │  │  ENHANCEMENT: Proactive capture via Skills (Claude Code only)  │ │    │
│  │  │                                                                │ │    │
│  │  │  .claude/skills/byterover-*/SKILL.md                          │ │    │
│  │  │  Skills instruct Claude to proactively suggest captures       │ │    │
│  │  │  Skills call CLI: byterover curate, byterover query           │ │    │
│  │  └────────────────────────────────────────────────────────────────┘ │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
│                                    │                                         │
│                                    ▼                                         │
│  ┌─────────────────────────────────────────────────────────────────────┐    │
│  │                       CORE LAYER (Unchanged)                         │    │
│  │  ┌────────────┐  ┌───────────────┐  ┌─────────────────────────────┐ │    │
│  │  │ContextTree │  │ InProcessTools│  │ Storage (~/.byterover/)    │ │    │
│  │  │ (CRUD,     │  │ (tool wrappers│  │                             │ │    │
│  │  │  search)   │  │  for agents)  │  │                             │ │    │
│  │  └────────────┘  └───────────────┘  └─────────────────────────────┘ │    │
│  └─────────────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## How Each Requirement Is Met

### Requirement 1: "Run the agent directly from the terminal"

**Solution:** Add `byterover agent` command that invokes the existing AI agent.

```bash
# Single-turn mode
byterover agent "What authentication patterns do we have?"

# Interactive REPL mode
byterover agent -i
```

**Technical Implementation:**
- Uses `src/agent/byterover-agent.ts` (already implemented!)
- Requires `ANTHROPIC_API_KEY` environment variable
- Claude has access to all 6 Byterover tools

**What happens:**
1. User runs `byterover agent "query"`
2. CLI calls `runByteroverAgent(prompt)`
3. Agent sends prompt to Claude via Anthropic SDK
4. Claude decides to use tools (query_context, curate_context, etc.)
5. Agent executes tools locally via `InProcessMcpTools`
6. Claude formulates response
7. Response displayed to user

---

### Requirement 2: "Connecting the agent to Claude Code or Cursor"

**Solution:** `byterover serve` starts an MCP server that BOTH can connect to.

#### For Cursor:

```json
// .cursor/mcp.json or ~/.cursor/mcp.json
{
  "mcpServers": {
    "byterover": {
      "command": "byterover",
      "args": ["serve"]
    }
  }
}
```

#### For Claude Code:

```bash
# Add via CLI
claude mcp add byterover --scope user -- byterover serve

# Or add to ~/.claude/settings.json
```

```json
{
  "mcpServers": {
    "byterover": {
      "command": "byterover",
      "args": ["serve"]
    }
  }
}
```

**What happens:**
1. Cursor/Claude Code spawns `byterover serve` as subprocess
2. MCP server exposes 6 tools via JSON-RPC over stdio
3. AI assistant (in Cursor/Claude Code) sees the tools
4. When AI calls a tool, MCP server executes it
5. Results returned to AI assistant

**Key Insight:** Claude Code supports MCP servers just like Cursor! The same `byterover serve` works for both.

---

### Enhancement: Proactive Capture via Skills (Claude Code only)

Skills add **proactive behavior** that MCP alone cannot provide:

```yaml
# .claude/skills/byterover-capture/SKILL.md
---
name: byterover-capture
description: After successful implementations, suggest capturing context
---

## PROACTIVE BEHAVIOR
After the user confirms code works, ASK:
"Should I save this pattern to Byterover for future reference?"

If yes: byterover curate <domain> <topic> --content "..."
```

**Why both MCP and Skills?**
- **MCP** provides the tools (what can be done)
- **Skills** provide the behavior (when to do it proactively)

---

## Files to Create/Modify

### 1. NEW: `src/cli/agent.ts` (Critical Missing Piece)

```typescript
import { Command } from 'commander';
import { runByteroverAgent, runInteractiveAgent } from '../agent/byterover-agent.js';
import chalk from 'chalk';

export function createAgentCommand(): Command {
  return new Command('agent')
    .description('Run the AI-powered Byterover agent')
    .option('-i, --interactive', 'Run in interactive REPL mode')
    .argument('[prompt...]', 'Query for single-turn mode')
    .action(async (promptParts: string[], options: { interactive?: boolean }) => {
      // Check for API key
      if (!process.env.ANTHROPIC_API_KEY) {
        console.error(chalk.red('Error: ANTHROPIC_API_KEY environment variable required'));
        console.error(chalk.gray('Set it with: export ANTHROPIC_API_KEY=your-key'));
        process.exit(1);
      }

      if (options.interactive) {
        // Interactive REPL mode
        console.log(chalk.blue('Byterover Agent - Interactive Mode'));
        console.log(chalk.gray('Type your questions. Use "exit" or Ctrl+C to quit.\n'));
        await runInteractiveAgent();
      } else if (promptParts.length > 0) {
        // Single-turn mode
        const prompt = promptParts.join(' ');
        const result = await runByteroverAgent(prompt);
        console.log(result.response);
      } else {
        console.error(chalk.yellow('Usage:'));
        console.error(chalk.gray('  byterover agent "your question"  - Single query'));
        console.error(chalk.gray('  byterover agent -i               - Interactive mode'));
      }
    });
}
```

### 2. MODIFY: `src/cli/index.ts` (Add agent command)

```typescript
import { createAgentCommand } from './agent.js';

// In the program setup:
program.addCommand(createAgentCommand());
```

### 3. NEW: `docs/INTEGRATION_GUIDE.md`

```markdown
# Byterover Integration Guide

## Running the Agent from Terminal

```bash
# Requires ANTHROPIC_API_KEY
export ANTHROPIC_API_KEY=your-key

# Single query
byterover agent "What patterns do we have for authentication?"

# Interactive mode
byterover agent -i
```

## Connecting to Cursor

Add to `.cursor/mcp.json`:
```json
{
  "mcpServers": {
    "byterover": {
      "command": "byterover",
      "args": ["serve"]
    }
  }
}
```

## Connecting to Claude Code

```bash
# Add MCP server
claude mcp add byterover -- byterover serve

# Verify
claude mcp list
```

## MCP Tools Available

Both Cursor and Claude Code will have access to:
- `query_context` - Search project knowledge
- `curate_context` - Save new context
- `list_contexts` - Browse available contexts
- `get_context` - Retrieve specific context
- `delete_context` - Remove context
- `get_stats` - View usage statistics
```

### 4. UPDATE: `.claude/skills/byterover-capture/SKILL.md`

Add proactive behavior instructions (as detailed in v1 plan).

---

## Summary: How Requirements Are Met

| Requirement | Solution | Status |
|-------------|----------|--------|
| "Run the agent directly from terminal" | `byterover agent` command | **NEEDS ADDING** |
| "Connect to Cursor" | `byterover serve` (MCP) | ✅ Implemented |
| "Connect to Claude Code" | `byterover serve` (MCP) | ✅ Works (same as Cursor) |
| Agent-driven capture | Skills + proactive instructions | ✅ Implemented (needs update) |

---

## Implementation Priority

| Task | Priority | Time Est |
|------|----------|----------|
| Add `byterover agent` CLI command | **CRITICAL** | 15 min |
| Create `docs/INTEGRATION_GUIDE.md` | HIGH | 10 min |
| Update Skills with proactive behavior | MEDIUM | 10 min |
| Update MCP tool descriptions | MEDIUM | 10 min |
| Create `.cursorrules` | LOW | 5 min |

---

## Confidence: 90%

### Why 90% Confident

| Factor | Confidence | Reasoning |
|--------|------------|-----------|
| Assignment interpretation | 95% | Clear requirements, now properly understood |
| `byterover agent` implementation | 95% | Code exists, just needs CLI exposure |
| MCP for Cursor | 95% | Already working |
| MCP for Claude Code | 90% | Research confirms Claude Code supports MCP |
| Skills enhancement | 85% | Proactive behavior depends on Claude following instructions |

### Remaining 10% Risk

1. **Claude Code MCP configuration path** may vary by version
2. **Agent requires API key** - may need clear error handling
3. **Skills proactive behavior** relies on Claude following instructions

---

## Verification Checklist

After implementation:

- [ ] `byterover agent "test"` returns AI-powered response
- [ ] `byterover agent -i` starts interactive REPL
- [ ] `byterover serve` starts MCP server (test with stdio)
- [ ] Cursor can connect and use tools
- [ ] Claude Code can connect and use tools (via `claude mcp add`)
- [ ] Skills include proactive capture instructions
- [ ] Documentation explains all integration methods
- [ ] All 122+ tests still pass

---

## Architecture Diagram (Final)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                                USER                                          │
└────────────────────────────────────┬────────────────────────────────────────┘
                                     │
         ┌───────────────────────────┼───────────────────────────┐
         │                           │                           │
         ▼                           ▼                           ▼
┌─────────────────┐      ┌─────────────────┐      ┌─────────────────┐
│  Terminal       │      │    Cursor       │      │   Claude Code   │
│                 │      │                 │      │                 │
│  byterover      │      │  Uses MCP       │      │  Uses MCP +     │
│  agent "..."    │      │  connection     │      │  Skills         │
└────────┬────────┘      └────────┬────────┘      └────────┬────────┘
         │                        │                        │
         │                        │                        │
         ▼                        ▼                        ▼
┌─────────────────┐      ┌─────────────────────────────────────────┐
│  Anthropic SDK  │      │           byterover serve               │
│  (Claude API)   │      │           (MCP Server)                  │
│                 │      │                                         │
│  Agent loop     │      │   JSON-RPC over stdio                   │
│  with tools     │      │   6 tools exposed                       │
└────────┬────────┘      └────────────────────┬────────────────────┘
         │                                    │
         └──────────────────┬─────────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │      InProcessMcpTools    │
              │      (Tool Execution)     │
              └─────────────┬─────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │       ContextTree         │
              │    (Core Data Engine)     │
              └─────────────┬─────────────┘
                            │
                            ▼
              ┌───────────────────────────┐
              │    ~/.byterover/tree/     │
              │    (JSON Storage)         │
              └───────────────────────────┘
```

This architecture clearly shows:
1. **Terminal users** → `byterover agent` → Anthropic SDK → Tools → ContextTree
2. **Cursor users** → MCP connection → `byterover serve` → Tools → ContextTree
3. **Claude Code users** → MCP + Skills → `byterover serve` / CLI → Tools → ContextTree
