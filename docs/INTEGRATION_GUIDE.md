# BTR Integration Guide

**Date**: 2025-12-24
**Version**: 1.0
**Status**: Active

---

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Cross-Project Context Sharing](#cross-project-context-sharing)
4. [Integration Methods](#integration-methods)
5. [Terminal Integration](#terminal-integration)
6. [Cursor Integration](#cursor-integration)
7. [Claude Code Integration](#claude-code-integration)
8. [Data Architecture](#data-architecture)
9. [Troubleshooting](#troubleshooting)

---

## Overview

BTR provides three integration methods that all share the same underlying data store:

| Method | Platform | Mechanism | Best For |
|--------|----------|-----------|----------|
| CLI Agent | Terminal | Direct API calls | Developers who prefer terminal workflows |
| MCP Server | Cursor, Claude Desktop | Model Context Protocol | IDE-integrated AI assistance |
| Skills | Claude Code | SKILL.md files | Proactive context capture |

**Key Insight**: All methods read from and write to the same location (`~/.btr/tree/` in your home directory), ensuring your context is **global and shared across all your projects**.

---

## Quick Start

### Installation

```bash
# Install globally
npm install -g btr

# Initialize context tree
btr init

# One-command setup (configures all integrations)
btr setup --auto
```

### First Context

```bash
# Add your first context
btr curate auth jwt-flow --content "Our JWT implementation uses..."

# Query it back
btr query "authentication"
```

---

## Cross-Project Context Sharing

BTR contexts are **global and shared across all your projects**. The context tree lives at `~/.btr/tree/` (your home directory), not inside any specific project.

| Scenario | What Happens |
|----------|--------------|
| Save pattern in Project A | Instantly available in Project B, C, D... |
| Clone a new Project X | Immediate access to all previously saved patterns |
| Switch between projects | Same knowledge base, no re-setup needed |

**Example:**
```bash
# Project A (Next.js frontend)
cd ~/projects/frontend
btr curate auth nextauth-setup --content "..." --tags nextauth,jwt

# Project B (Express backend) - pattern is already available!
cd ~/projects/backend
btr query "authentication"  # Finds the pattern from Project A
```

**Note:** While contexts are global, Skills (Claude's proactive capture) need to be installed per-project with `btr setup --auto`.

---

## Integration Methods

### Method 1: Terminal (CLI Agent)

Use the BTR agent directly from your terminal for AI-powered context search.

```bash
# Single query
btr agent "What authentication patterns do we use?"

# Interactive mode
btr agent -i

# With options
btr agent "Explain our API structure" --verbose --model claude-sonnet-4-20250514
```

**Requirements:**
- `ANTHROPIC_API_KEY` environment variable must be set

### Method 2: MCP Server (Cursor & Claude Desktop)

The MCP server exposes BTR tools to AI assistants:

```bash
# Start the server (usually started automatically by IDE)
btr serve
```

**Available MCP Tools:**
- `query_context` - Search for relevant context
- `curate_context` - Save new context
- `list_contexts` - Browse the context tree
- `get_context` - Retrieve specific context
- `delete_context` - Remove context
- `get_stats` - View usage statistics

### Method 3: Skills (Claude Code)

Skills provide proactive context capture through SKILL.md instruction files.

**Installed Skills:**
- `btr-capture` - Proactively suggests saving patterns ("Save to BTR?")
- `btr-curate` - Add context with AI-powered metadata extraction
- `btr-list` - Browse the BTR context tree
- `btr-query` - Query BTR for relevant contexts
- `btr-stats` - View BTR analytics and ROI metrics

---

## Terminal Integration

### Setup

```bash
# Ensure API key is set
export ANTHROPIC_API_KEY="your-api-key"

# Test the agent
btr agent "test"
```

### Usage Examples

```bash
# Ask about project patterns
btr agent "What database connection patterns do we have?"

# Get implementation details
btr agent "How did we implement rate limiting?"

# Interactive session for complex exploration
btr agent -i
> What auth patterns exist?
> Show me the JWT validation code
> How does session management work?
> exit
```

### CLI Options

| Option | Description |
|--------|-------------|
| `-i, --interactive` | Run in REPL mode |
| `-v, --verbose` | Show detailed output |
| `-m, --model <model>` | Specify model (default: claude-sonnet-4-20250514) |
| `-t, --max-tokens <n>` | Max response tokens (default: 4096) |
| `-s, --session <id>` | Continue a previous session |

### Resetting the Context Tree

To start fresh or clear all saved contexts:

```bash
# Reset with confirmation prompt
btr reset

# Skip confirmation (for scripts)
btr reset --yes

# Also reset usage statistics
btr reset --stats

# Reset everything (contexts, stats, config)
btr reset --all --yes
```

---

## Cursor Integration

### Automatic Setup

```bash
btr setup --auto
# or just Cursor:
btr setup --no-claude --no-skills
```

### Manual Setup

1. Open Cursor settings
2. Navigate to MCP configuration
3. Add to `~/.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "btr": {
      "command": "btr",
      "args": ["serve"]
    }
  }
}
```

4. Restart Cursor

### Using in Cursor

Once configured, Cursor's AI will automatically have access to BTR tools:

- **Before implementing**: "Check if we have patterns for authentication"
- **After implementing**: "Save to BTR" or "Add to BTR"
- **While debugging**: "Query BTR for error handling patterns"

### .cursorrules Integration

The setup command also creates `.cursorrules` in your project:

```markdown
# BTR Context Protocol

## Before Starting Tasks
Query for existing context when working on:
- Authentication, authorization, security
- API design or implementation
- Database operations
- Error handling patterns

## After Completing Work
When the user confirms code is working:
1. Ask: "Save to BTR?"
2. If yes, use the curate_context tool
```

---

## Claude Code Integration

### Automatic Setup

```bash
btr setup --auto
# or just Claude:
btr setup --no-cursor
```

### Manual MCP Setup

Add to Claude Desktop config:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Linux**: `~/.config/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "btr": {
      "command": "btr",
      "args": ["serve"]
    }
  }
}
```

### Skills Installation

Skills are automatically installed to `.claude/skills/` in your project:

```bash
btr setup --no-cursor --no-claude
# Only installs skills
```

### Proactive Capture

Claude Code Skills enable proactive behavior:

1. You implement a solution
2. User confirms it works ("That's perfect!")
3. Claude asks: "Save to BTR?"
4. If yes, Claude runs the capture command

This happens automatically without you needing to remember to save context.

---

## Data Architecture

### Storage Location

All context is stored in `~/.btr/tree/`:

```
~/.btr/
├── tree/
│   ├── auth/
│   │   ├── jwt-flow.json
│   │   └── oauth-setup.json
│   ├── api/
│   │   ├── rest-patterns.json
│   │   └── error-handling.json
│   └── database/
│       └── connection-pooling.json
└── config.json
```

### Context Structure

Each context file contains:

```json
{
  "id": "auth/jwt-flow",
  "domain": "auth",
  "topic": "jwt-flow",
  "content": "## JWT Implementation\n\nOur JWT tokens...",
  "tags": ["security", "tokens", "authentication"],
  "metadata": {
    "createdAt": "2025-12-24T10:00:00Z",
    "updatedAt": "2025-12-24T10:00:00Z",
    "version": 1,
    "source": "cli"
  }
}
```

### Shared Access

All integration methods access the same data:

```
Terminal Agent ─────┐
                    │
Cursor (MCP) ───────┼───► ~/.btr/tree/ ───► Your Context
                    │
Claude Code ────────┘
    (MCP + Skills)
```

---

## Troubleshooting

### Common Issues

#### "ANTHROPIC_API_KEY not set"

```bash
# Add to your shell profile
echo 'export ANTHROPIC_API_KEY="your-key"' >> ~/.zshrc
source ~/.zshrc
```

#### MCP tools not appearing in Cursor/Claude

1. Verify config file exists and is valid JSON
2. Check btr is in PATH: `which btr`
3. Restart the IDE completely
4. Check MCP server logs: `btr serve`

#### Skills not triggering

1. Verify `.claude/skills/` exists in project
2. Check SKILL.md files are valid
3. Skills only work in Claude Code, not Claude Desktop

#### Context not found

```bash
# Initialize the tree
btr init

# Check tree location
ls ~/.btr/tree/

# List all contexts
btr list

# Or start fresh (reinitialize removes existing data)
btr init --yes
```

### Debug Mode

```bash
# Verbose agent output
btr agent "test query" --verbose

# Check setup status
btr setup --dry-run

# View stats
btr stats
```

### Getting Help

```bash
# General help
btr --help

# Command-specific help
btr agent --help
btr setup --help
btr reset --help
```

---

## Document Metadata

**Last Updated**: 2025-12-24
**Review Status**: Active
**Implementation Status**: Complete

**Related Documents**:
- [FEATURE_FINAL_IMPLEMENTATION_PLAN.md](./plans/FEATURE_FINAL_IMPLEMENTATION_PLAN.md)

**Change Log**:
- 2025-12-24 - Initial creation
