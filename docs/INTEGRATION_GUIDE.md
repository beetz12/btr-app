# Byterover Integration Guide

**Date**: 2025-12-24
**Version**: 1.0
**Status**: Active

---

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [Integration Methods](#integration-methods)
4. [Terminal Integration](#terminal-integration)
5. [Cursor Integration](#cursor-integration)
6. [Claude Code Integration](#claude-code-integration)
7. [Data Architecture](#data-architecture)
8. [Troubleshooting](#troubleshooting)

---

## Overview

Byterover provides three integration methods that all share the same underlying data store:

| Method | Platform | Mechanism | Best For |
|--------|----------|-----------|----------|
| CLI Agent | Terminal | Direct API calls | Developers who prefer terminal workflows |
| MCP Server | Cursor, Claude Desktop | Model Context Protocol | IDE-integrated AI assistance |
| Skills | Claude Code | SKILL.md files | Proactive context capture |

**Key Insight**: All methods read from and write to the same location (`~/.byterover/tree/`), ensuring your context is available regardless of how you access it.

---

## Quick Start

### Installation

```bash
# Install globally
npm install -g byterover

# Initialize context tree
byterover init

# One-command setup (configures all integrations)
byterover setup --auto
```

### First Context

```bash
# Add your first context
byterover curate auth jwt-flow --content "Our JWT implementation uses..."

# Query it back
byterover query "authentication"
```

---

## Integration Methods

### Method 1: Terminal (CLI Agent)

Use the Byterover agent directly from your terminal for AI-powered context search.

```bash
# Single query
byterover agent "What authentication patterns do we use?"

# Interactive mode
byterover agent -i

# With options
byterover agent "Explain our API structure" --verbose --model claude-sonnet-4-20250514
```

**Requirements:**
- `ANTHROPIC_API_KEY` environment variable must be set

### Method 2: MCP Server (Cursor & Claude Desktop)

The MCP server exposes Byterover tools to AI assistants:

```bash
# Start the server (usually started automatically by IDE)
byterover serve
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
- `byterover-capture` - Proactively suggests saving patterns
- `byterover-curate` - AI-powered metadata extraction
- `byterover-list` - Browse context tree
- `byterover-query` - Search contexts
- `byterover-stats` - View analytics

---

## Terminal Integration

### Setup

```bash
# Ensure API key is set
export ANTHROPIC_API_KEY="your-api-key"

# Test the agent
byterover agent "test"
```

### Usage Examples

```bash
# Ask about project patterns
byterover agent "What database connection patterns do we have?"

# Get implementation details
byterover agent "How did we implement rate limiting?"

# Interactive session for complex exploration
byterover agent -i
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

---

## Cursor Integration

### Automatic Setup

```bash
byterover setup --auto
# or just Cursor:
byterover setup --no-claude --no-skills
```

### Manual Setup

1. Open Cursor settings
2. Navigate to MCP configuration
3. Add to `~/.cursor/mcp.json`:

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

4. Restart Cursor

### Using in Cursor

Once configured, Cursor's AI will automatically have access to Byterover tools:

- **Before implementing**: "Check if we have patterns for authentication"
- **After implementing**: "Save this pattern to Byterover"
- **While debugging**: "Query Byterover for error handling patterns"

### .cursorrules Integration

The setup command also creates `.cursorrules` in your project:

```markdown
# Byterover Context Protocol

## Before Starting Tasks
Query for existing context when working on:
- Authentication, authorization, security
- API design or implementation
- Database operations
- Error handling patterns

## After Completing Work
When the user confirms code is working:
1. Ask: "Should I save this pattern to Byterover?"
2. If yes, use the curate_context tool
```

---

## Claude Code Integration

### Automatic Setup

```bash
byterover setup --auto
# or just Claude:
byterover setup --no-cursor
```

### Manual MCP Setup

Add to Claude Desktop config:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Linux**: `~/.config/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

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

### Skills Installation

Skills are automatically installed to `.claude/skills/` in your project:

```bash
byterover setup --no-cursor --no-claude
# Only installs skills
```

### Proactive Capture

Claude Code Skills enable proactive behavior:

1. You implement a solution
2. User confirms it works ("That's perfect!")
3. Claude asks: "Would you like me to save this pattern to Byterover?"
4. If yes, Claude runs the capture command

This happens automatically without you needing to remember to save context.

---

## Data Architecture

### Storage Location

All context is stored in `~/.byterover/tree/`:

```
~/.byterover/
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
Cursor (MCP) ───────┼───► ~/.byterover/tree/ ───► Your Context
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
2. Check byterover is in PATH: `which byterover`
3. Restart the IDE completely
4. Check MCP server logs: `byterover serve`

#### Skills not triggering

1. Verify `.claude/skills/` exists in project
2. Check SKILL.md files are valid
3. Skills only work in Claude Code, not Claude Desktop

#### Context not found

```bash
# Initialize the tree
byterover init

# Check tree location
ls ~/.byterover/tree/

# List all contexts
byterover list
```

### Debug Mode

```bash
# Verbose agent output
byterover agent "test query" --verbose

# Check setup status
byterover setup --dry-run

# View stats
byterover stats
```

### Getting Help

```bash
# General help
byterover --help

# Command-specific help
byterover agent --help
byterover setup --help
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
