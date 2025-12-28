# BTR (Byterover Context CLI)

**Context Intelligence for AI-Assisted Development**

BTR is a context management system that helps developers maintain and retrieve project-specific knowledge when working with AI coding assistants like Claude Code and Cursor.

## Overview

When working with AI assistants on complex codebases, you often need to repeatedly explain the same concepts, patterns, and decisions. BTR solves this by:

- **Capturing** code patterns, architecture decisions, and domain knowledge
- **Organizing** context into a searchable hierarchical tree
- **Retrieving** relevant context using natural language queries
- **Integrating** with Claude Code skills and Cursor MCP

## Features

- Hierarchical context organization (domains and topics)
- Natural language search with relevance scoring
- AI-powered terminal agent for intelligent context search
- Usage tracking and ROI metrics
- Claude Code skill integration with proactive capture
- Cursor MCP server for seamless IDE integration
- JSON file-based storage (no external dependencies)
- Auto-setup for Cursor and Claude Desktop

## Installation

### Prerequisites

- Node.js 20.0.0 or higher
- npm or yarn
- (Optional) Anthropic API key for agent functionality

### Install from GitHub

```bash
# Install globally from GitHub
npm install -g github:beetz12/btr-cli

# The prepare script automatically builds the CLI
```

### Install from Source

```bash
git clone https://github.com/beetz12/btr-cli.git
cd btr-cli
npm install
npm run build
npm link  # Makes 'btr' available globally
```

### Verify Installation

```bash
btr --version
# Output: 1.0.0
```

## Quick Start

### 1. Initialize BTR

```bash
btr init
```

This creates the context storage directory at `~/.btr/tree/`.

### 2. Add Your First Context

```bash
btr curate auth jwt-validation \
  --content "# JWT Validation\n\nOur JWT tokens use RS256 signing..." \
  --tags security,authentication,jwt
```

### 3. Search Your Contexts

```bash
btr query "JWT authentication"
```

### 4. View Your Context Tree

```bash
btr list
btr list auth  # List topics in 'auth' domain
```

### 5. Use the AI Agent (requires ANTHROPIC_API_KEY)

```bash
export ANTHROPIC_API_KEY="your-api-key"

# Single query
btr agent "How did we implement JWT validation?"

# Interactive mode
btr agent --interactive
```

### 6. Auto-Configure IDE Integrations

```bash
btr setup --auto
```

This automatically configures:
- Cursor MCP server (`~/.cursor/mcp.json`)
- Claude Desktop MCP server
- Claude Code Skills (`.claude/skills/`)

## CLI Reference

### `btr init`

Initialize the context tree storage.

```bash
btr init [--force]
```

### `btr curate <domain> <topic>`

Add or update a context node.

```bash
btr curate <domain> <topic> --content "<content>" [options]
```

Options:
- `--content, -c`: Context content (required, or use stdin)
- `--tags, -t`: Comma-separated tags
- `--source, -s`: Source file path
- `--language, -l`: Programming language

Examples:

```bash
# Add context with inline content
btr curate auth jwt-flow --content "# JWT Flow\n\n..."

# Add context from file
cat patterns/jwt.md | btr curate auth jwt-flow

# Add with tags
btr curate api rate-limiting \
  --content "..." \
  --tags api,redis,middleware
```

### `btr query <query>`

Search for relevant contexts.

```bash
btr query "<query>" [options]
```

Options:
- `--domain, -d`: Filter by domain
- `--limit, -l`: Maximum results (default: 5)
- `--json, -j`: Output as JSON

### `btr agent [prompt]`

Run the AI-powered context agent.

```bash
btr agent "How does authentication work?"
btr agent --interactive
```

Options:
- `--interactive, -i`: Run in interactive REPL mode
- `--verbose, -v`: Enable verbose logging
- `--model, -m`: Specify model (default: claude-sonnet-4-20250514)

### `btr list [domain]`

Browse the context tree structure.

```bash
btr list
btr list auth --verbose
```

### `btr get <domain> <topic>`

Retrieve a specific context.

```bash
btr get auth jwt-validation
btr get auth jwt-validation --json
btr get auth jwt-validation --raw > jwt.md
```

### `btr delete <domain> <topic>`

Remove a context from the tree.

```bash
btr delete auth jwt-validation
btr delete auth jwt-validation --yes  # Skip confirmation
```

### `btr stats`

Display usage statistics and ROI metrics.

```bash
btr stats
btr stats --json
```

### `btr serve`

Start the MCP server for Cursor/Claude Desktop integration.

```bash
btr serve
```

### `btr setup`

Auto-configure IDE integrations.

```bash
btr setup              # Interactive
btr setup --auto       # Non-interactive
btr setup --dry-run    # Preview changes
```

## IDE Integration

### Cursor Integration

The MCP server integrates with Cursor for seamless context access.

**Auto Setup:**
```bash
btr setup --auto
```

**Manual Setup:**

Add to `~/.cursor/mcp.json`:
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

### Claude Code Integration

BTR includes Claude Code skills for proactive context capture.

**Available Skills:**

| Skill | Purpose |
|-------|---------|
| `byterover-capture` | Proactive pattern capture after confirmed implementations |
| `byterover-query` | Search contexts using natural language |
| `byterover-curate` | Add contexts with AI-powered metadata extraction |
| `byterover-list` | Browse the context tree |
| `byterover-stats` | View usage analytics |

**Proactive Capture:**

When you confirm code is working ("That works!", "Perfect!"), Claude will automatically ask if you want to save the pattern to BTR.

### Claude Desktop Integration

Add to your Claude Desktop config:

**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
**Linux:** `~/.config/Claude/claude_desktop_config.json`
**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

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

## Storage

BTR stores contexts as JSON files in a hierarchical directory structure:

```
~/.btr/
  tree/
    auth/
      jwt-validation.json
      oauth-google.json
    api/
      rate-limiting.json
    database/
      connection-pooling.json
  sessions/
    <session-id>.json
  config.json
```

## Testing the Implementation

### Run All Tests

```bash
npm test           # Watch mode
npm run test:run   # Single run
```

Expected: 122 tests passing

### Manual Testing

```bash
# Initialize
btr init

# Add sample context
btr curate demo test-pattern --content "This is a test pattern"

# Query it
btr query "test pattern"

# View tree
btr list

# Test agent (requires API key)
export ANTHROPIC_API_KEY="your-key"
btr agent "What patterns do we have?"

# Test MCP server
btr serve  # Press Ctrl+C to stop
```

### Expected Results

1. **`btr init`**: Creates `~/.btr/tree/` directory
2. **`btr curate`**: Displays success message with context ID
3. **`btr query`**: Shows matching results with relevance scores
4. **`btr list`**: Shows tree structure with domains and topics
5. **`btr agent`**: Returns AI-generated response using context
6. **`btr serve`**: Starts MCP server, logs "BTR MCP server started"
7. **`btr setup`**: Configures IDE integrations and installs Skills

## Architecture

```
btr-cli/
├── src/
│   ├── core/           # Context tree implementation
│   │   ├── context-tree.ts   # Main ContextTree class
│   │   ├── storage.ts        # JSON file storage adapter
│   │   ├── types.ts          # TypeScript interfaces
│   │   └── errors.ts         # Custom error classes
│   ├── agent/          # AI agent with Anthropic SDK
│   │   ├── byterover-agent.ts # Agent implementation
│   │   └── sessions.ts        # Session persistence
│   ├── mcp/            # MCP server and tools
│   │   ├── server.ts         # MCP server (stdio transport)
│   │   └── tools.ts          # Tool definitions
│   └── cli/            # CLI commands
│       ├── index.ts    # Main entry point
│       ├── init.ts     # btr init
│       ├── curate.ts   # btr curate
│       ├── query.ts    # btr query
│       ├── list.ts     # btr list
│       ├── get.ts      # btr get
│       ├── delete.ts   # btr delete
│       ├── stats.ts    # btr stats
│       ├── serve.ts    # btr serve
│       ├── setup.ts    # btr setup
│       └── agent.ts    # btr agent
├── .claude/
│   └── skills/         # Claude Code skills (5 files)
├── .cursorrules        # Cursor integration protocol
├── tests/              # 122 passing tests
├── docs/
│   └── INTEGRATION_GUIDE.md
└── package.json
```

## Development

### Build

```bash
npm run build
```

### Run Tests

```bash
npm test           # Watch mode
npm run test:run   # Single run
```

### Lint

```bash
npm run lint
```

## License

MIT License - see [LICENSE](LICENSE) for details.

## Related Documentation

- [Integration Guide](docs/INTEGRATION_GUIDE.md) - Detailed setup instructions
- [Assignment Answers](assignment.md) - Design rationale and implementation details
