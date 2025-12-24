# Byterover

**Context Intelligence for AI-Assisted Development**

Byterover is a context management system that helps developers maintain and retrieve project-specific knowledge when working with AI coding assistants like Claude Code and Cursor.

## Overview

When working with AI assistants on complex codebases, you often need to repeatedly explain the same concepts, patterns, and decisions. Byterover solves this by:

- **Capturing** code patterns, architecture decisions, and domain knowledge
- **Organizing** context into a searchable hierarchical tree
- **Retrieving** relevant context using natural language queries
- **Integrating** with Claude Code skills and Cursor MCP

## Features

- Hierarchical context organization (domains and topics)
- Natural language search with relevance scoring
- Usage tracking and ROI metrics
- Claude Code skill integration
- Cursor MCP server for seamless IDE integration
- JSON file-based storage (no external dependencies)

## Installation

### Prerequisites

- Node.js 20.0.0 or higher
- npm or yarn

### Install from npm

```bash
npm install -g byterover
```

### Install from source

```bash
git clone https://github.com/byterover/byterover.git
cd byterover
npm install
npm run build
npm link  # Makes 'byterover' available globally
```

## Quick Start

### 1. Initialize Byterover

```bash
byterover init
```

This creates the context storage directory at `~/.byterover/contexts/`.

### 2. Add Your First Context

```bash
byterover curate auth jwt-validation \
  --content "# JWT Validation\n\nOur JWT tokens use RS256 signing..." \
  --tags security,authentication,jwt
```

### 3. Search Your Contexts

```bash
byterover query "JWT authentication"
```

### 4. View Your Context Tree

```bash
byterover list
byterover list auth  # List topics in 'auth' domain
```

### 5. Run the Demo

```bash
./demo.sh
```

The demo script initializes Byterover and populates sample contexts demonstrating common patterns.

## CLI Reference

### `byterover init`

Initialize the context tree storage.

```bash
byterover init [--force]
```

Options:
- `--force`: Reinitialize even if already initialized

### `byterover curate <domain> <topic>`

Add or update a context node.

```bash
byterover curate <domain> <topic> --content "<content>" [options]
```

Options:
- `--content, -c`: Context content (required, or use stdin)
- `--tags, -t`: Comma-separated tags
- `--source, -s`: Source file path
- `--language, -l`: Programming language

Examples:

```bash
# Add context with inline content
byterover curate auth jwt-flow --content "# JWT Flow\n\n..."

# Add context from file
cat patterns/jwt.md | byterover curate auth jwt-flow

# Add with tags
byterover curate api rate-limiting \
  --content "..." \
  --tags api,redis,middleware
```

### `byterover query <query>`

Search for relevant contexts.

```bash
byterover query "<query>" [options]
```

Options:
- `--domain, -d`: Filter by domain
- `--tags, -t`: Filter by tags (comma-separated)
- `--limit, -n`: Maximum results (default: 10)
- `--json`: Output as JSON

Examples:

```bash
# Basic search
byterover query "authentication"

# Search in specific domain
byterover query "token validation" --domain auth

# Limit results
byterover query "middleware" --limit 5
```

### `byterover list [domain]`

Browse the context tree structure.

```bash
byterover list [domain] [options]
```

Options:
- `--json`: Output as JSON
- `--verbose, -v`: Show additional details

Examples:

```bash
# List all domains
byterover list

# List topics in a domain
byterover list auth

# JSON output
byterover list --json
```

### `byterover get <domain> <topic>`

Retrieve a specific context.

```bash
byterover get <domain> <topic> [options]
```

Options:
- `--json`: Output as JSON
- `--content-only`: Output only the content

Examples:

```bash
# Get full context
byterover get auth jwt-validation

# Get content only (for piping)
byterover get auth jwt-validation --content-only > jwt.md
```

### `byterover delete <domain> <topic>`

Remove a context from the tree.

```bash
byterover delete <domain> <topic> [--force]
```

Options:
- `--force, -f`: Skip confirmation prompt

### `byterover stats`

Display usage statistics and ROI metrics.

```bash
byterover stats [options]
```

Options:
- `--json`: Output as JSON

### `byterover serve`

Start the MCP server for Cursor integration.

```bash
byterover serve
```

## Claude Code Integration

Byterover includes Claude Code skills for AI-assisted context management.

### Available Skills

| Skill | Trigger Phrases |
|-------|-----------------|
| `byterover-capture` | "save this", "remember this pattern" |
| `byterover-query` | "how did we implement", "find context about" |
| `byterover-list` | "show all domains", "list contexts" |
| `byterover-curate` | "add to context tree" |
| `byterover-stats` | "context statistics", "time saved" |

### Setup

The skills are located in `.claude/skills/`. Claude Code automatically discovers and uses these skills when appropriate phrases are detected.

### Example Interactions

```
User: "Save this JWT validation pattern"
Claude: [Uses byterover-capture skill to store the pattern]

User: "How did we implement rate limiting?"
Claude: [Uses byterover-query skill to find relevant context]

User: "Show me all auth-related contexts"
Claude: [Uses byterover-list skill to display the auth domain]
```

## Cursor MCP Integration

Byterover can run as an MCP (Model Context Protocol) server for Cursor IDE.

### Setup

1. Add Byterover to your Cursor MCP configuration:

**~/.cursor/mcp_settings.json**
```json
{
  "mcpServers": {
    "byterover": {
      "command": "npx",
      "args": ["byterover", "serve"]
    }
  }
}
```

Or with global installation:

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

2. Restart Cursor to activate the MCP server.

### Available MCP Tools

| Tool | Description |
|------|-------------|
| `query_context` | Search for relevant project knowledge |
| `curate_context` | Add or update context |
| `list_contexts` | Browse the context tree |
| `get_context` | Retrieve a specific context |
| `delete_context` | Remove a context |
| `get_stats` | Get usage statistics |

## Programmatic API

Byterover can be used programmatically in your Node.js applications.

### Basic Usage

```typescript
import {
  createContextTree,
  createInitializedMcpTools,
} from 'byterover';

// Create and initialize the context tree
const tree = createContextTree();
await tree.initialize();

// Add a context
const context = await tree.curate({
  domain: 'auth',
  topic: 'jwt-validation',
  content: 'JWT validation implementation...',
  tags: ['security', 'authentication'],
});

// Search for contexts
const results = await tree.search({
  query: 'authentication',
  domains: ['auth'],
  limit: 5,
});

// Get statistics
const stats = await tree.getStats();
console.log(`Total contexts: ${stats.totalContexts}`);
```

### Using MCP Tools Interface

```typescript
import { createInitializedMcpTools } from 'byterover';

// Create initialized tools
const tools = await createInitializedMcpTools();

// Query contexts
const results = await tools.queryContext({
  query: 'authentication',
  limit: 5,
});

// List all domains
const domains = await tools.listContexts({});

// Get specific context
const context = await tools.getContext({
  domain: 'auth',
  topic: 'jwt-validation',
});
```

### API Reference

#### ContextTree

```typescript
class ContextTree {
  // Initialize the tree (must be called first)
  initialize(): Promise<void>;

  // Add or update a context
  curate(input: CurateInput): Promise<ContextNode>;

  // Get a context (returns null if not found)
  get(domain: string, topic: string): Promise<ContextNode | null>;

  // Get a context (throws if not found)
  getOrThrow(domain: string, topic: string): Promise<ContextNode>;

  // Delete a context
  delete(domain: string, topic: string): Promise<boolean>;

  // Search for contexts
  search(query: SearchQuery): Promise<SearchResult[]>;

  // List all domains
  listDomains(): Promise<string[]>;

  // List topics in a domain
  listTopics(domain: string): Promise<string[]>;

  // List all contexts
  listAll(): Promise<ContextNode[]>;

  // Get usage statistics
  getStats(): Promise<TreeStats>;
}
```

#### Types

```typescript
interface ContextNode {
  id: string;
  domain: string;
  topic: string;
  content: string;
  summary?: string;
  metadata: ContextMetadata;
  relatedContexts?: string[];
}

interface ContextMetadata {
  tags: string[];
  sourceFile?: string;
  language?: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  contentHash: string;
  usageCount: number;
}

interface SearchQuery {
  query: string;
  domains?: string[];
  tags?: string[];
  limit?: number;
}

interface SearchResult {
  context: ContextNode;
  score: number;
  matchedTerms: string[];
}

interface TreeStats {
  totalContexts: number;
  totalDomains: number;
  totalRetrievals: number;
  contextsByDomain: Record<string, number>;
  topTags: Array<{ tag: string; count: number }>;
}
```

## Storage

Byterover stores contexts as JSON files in a hierarchical directory structure:

```
~/.byterover/
  contexts/
    auth/
      jwt-validation.json
      oauth-google.json
    api/
      rate-limiting.json
    database/
      connection-pooling.json
```

Each context file contains the full `ContextNode` with metadata.

### Custom Storage Path

```bash
# CLI: Use custom path
BYTEROVER_STORAGE_PATH=/custom/path byterover list

# Programmatic
const tree = createContextTree('/custom/path');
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

### Run Demo

```bash
./demo.sh
```

## Best Practices

### Domain Organization

Organize contexts into logical domains:

| Domain | Use For |
|--------|---------|
| `auth` | Authentication, authorization, sessions |
| `api` | REST endpoints, GraphQL, rate limiting |
| `database` | Queries, migrations, connection pooling |
| `frontend` | Components, state management, styling |
| `testing` | Test patterns, mocking, fixtures |
| `devops` | Deployment, CI/CD, monitoring |
| `architecture` | Design decisions, patterns |

### Topic Naming

Use kebab-case with descriptive names:

- `jwt-validation` (not `jwt`)
- `postgres-connection-pooling` (not `db-config`)
- `react-form-validation-hook` (not `form`)

### Content Guidelines

Include in your contexts:

1. **The What**: Actual code or configuration
2. **The Why**: Reason for this approach
3. **The When**: When to use this pattern
4. **Usage Examples**: How to apply it
5. **Caveats**: Any gotchas or limitations

### Tagging Strategy

Use consistent tags for:

- **Technologies**: `typescript`, `react`, `prisma`
- **Patterns**: `singleton`, `middleware`, `decorator`
- **Concepts**: `authentication`, `caching`, `validation`
- **Categories**: `security`, `performance`, `best-practice`

## Troubleshooting

### Context tree not initialized

```
Error: ContextTree not initialized. Call initialize() first.
```

Run `byterover init` or call `tree.initialize()` programmatically.

### MCP server not connecting

1. Check that Byterover is installed: `byterover --version`
2. Verify MCP configuration in `~/.cursor/mcp_settings.json`
3. Restart Cursor after configuration changes

### Search returns no results

- Check that contexts exist: `byterover list`
- Try broader search terms
- Remove domain/tag filters

## Contributing

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

MIT License - see [LICENSE](LICENSE) for details.
