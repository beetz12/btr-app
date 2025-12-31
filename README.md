# BTR (Byterover Context CLI)

**Context Intelligence for AI-Assisted Development**

> "I solved this exact problem three weeks ago. Now I'm solving it again from scratch."

BTR eliminates context loss in AI-assisted development. Every pattern you establish, every architecture decision you make, every bug you fix--captured automatically and retrievable instantly across sessions, tools, and teammates.

---

## The Problem

| Without BTR | With BTR |
|-------------|----------|
| Session 1: Spend 45 min solving JWT refresh flow | Session 1: Solve it, Claude asks "Save this?" |
| Session 2: Can't remember the details, start over | Session 2: "How do we handle refresh?" - Instant answer |
| Session 3: Ask Claude, get generic Stack Overflow advice | Session 3: New teammate gets YOUR battle-tested solution |
| Week 2: Third developer reimplements it differently | Week 2: Consistent patterns across the entire team |

## The Solution

BTR provides:

- **Automatic capture**: AI proactively suggests saving valuable patterns during natural workflow
- **Instant retrieval**: Natural language search across all your accumulated knowledge
- **Cross-tool access**: Same context available in Claude Code, Cursor, and terminal
- **Zero friction**: 5 seconds to save, hours saved on every reuse

---

## Features

- **Hierarchical Context Organization** - Organize knowledge into domains (auth, api, database) and topics for intuitive navigation
- **Natural Language Search** - Query your context tree using plain English with relevance scoring
- **AI-Powered Terminal Agent** - Interactive agent that searches your contexts and synthesizes answers
- **Usage Analytics & ROI Metrics** - Track retrievals and see quantified time savings
- **Proactive Capture via Stop Hooks** - AI evaluates your session and suggests saving valuable patterns
- **Cross-Platform MCP Integration** - Works seamlessly with Cursor and Claude Desktop
- **File-Based Storage** - Simple JSON files in `~/.btr/tree/`--no database dependencies, fully portable
- **Auto-Setup** - One command configures all your tools
- **Easy Reset** - Start fresh anytime with `btr reset`

---

## Installation

### Prerequisites

- Node.js 20.0.0 or higher
- npm or yarn
- (Optional) Anthropic API key for agent functionality

### Install from GitHub

```bash
npm install -g github:beetz12/btr-cli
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
```

---

## Quick Start

### 1. Initialize BTR

```bash
btr init
```

Creates the context storage directory at `~/.btr/tree/`.

### 2. Add Your First Context

**Option A: Simple one-liner (recommended for Quick Start)**
```bash
btr curate api error-handling --content "Return {success, data, error} format. Codes: INVALID_INPUT, NOT_FOUND, UNAUTHORIZED, FORBIDDEN." --tags api,patterns
```

**Option B: Multi-line content via file (recommended for detailed patterns)**
```bash
# Step 1: Create a markdown file with your pattern
cat > /tmp/error-handling.md << 'ENDOFFILE'
# API Error Handling Pattern

## Standard Error Response
All API errors return consistent JSON structure:
- success: false
- error.code: Machine-readable (INVALID_INPUT, NOT_FOUND)
- error.message: Human-readable explanation

## HTTP Status Codes
- 400: INVALID_INPUT, VALIDATION_ERROR
- 401: UNAUTHORIZED, TOKEN_EXPIRED
- 403: FORBIDDEN
- 404: NOT_FOUND
- 500: INTERNAL_ERROR
ENDOFFILE

# Step 2: Pipe the file to btr curate
cat /tmp/error-handling.md | btr curate api error-handling --tags api,typescript
```

**Option C: Pipe content directly**
```bash
echo "Use {success, data, error} response format with standard HTTP codes" | btr curate api error-handling --tags api
```

### 3. Search Your Contexts

```bash
btr query "rate limiting for API endpoints"
```

### 4. Browse the Context Tree

```bash
btr list
btr list api  # List topics in 'api' domain
```

### 5. Use the AI Agent

```bash
export ANTHROPIC_API_KEY="your-api-key"

# Single query
btr agent "How should I implement rate limiting for a new endpoint?"

# Interactive mode
btr agent --interactive
```

### 6. Configure IDE Integrations

```bash
btr setup --auto
```

---

## Testing BTR

### Quick Test (2 minutes)

Verify BTR works - run each command one at a time:

```bash
# 1. Initialize BTR
btr init
```

```bash
# 2. Save a simple pattern (copy this entire line)
btr curate config env-validation --content "Validate env vars with Zod at startup. Fail fast if missing." --tags typescript,zod
```

```bash
# 3. Verify it saved
btr list
```

```bash
# 4. View the content
btr get config env-validation
```

```bash
# 5. Search for it
btr query "environment configuration"
```

```bash
# 6. Check statistics
btr stats
```

### Test with AI Agent (requires API key)

```bash
export ANTHROPIC_API_KEY="your-key"
btr agent "How should I handle environment configuration?"
```

The agent will retrieve your saved context and provide a contextual answer.

### Test Proactive Capture (requires Claude Code)

**First, ensure hooks are installed:**
```bash
btr setup --auto
```

**How proactive capture works:**

1. Start a NEW Claude Code session (hooks load at session start)
2. Work with Claude on any non-trivial task (e.g., "Help me add input validation to this form")
3. After Claude finishes responding, the Stop hook automatically evaluates if anything capture-worthy was implemented
4. If valuable, Claude asks: "Would you like to save this to BTR?"
5. Say "Yes" and verify with `btr list`

**What triggers capture evaluation:**
- New patterns or reusable code established
- Bug fixes with non-obvious solutions
- Architecture decisions finalized
- Complex implementations completed

**What gets skipped:**
- Trivial changes (typos, imports, formatting)
- Simple Q&A without code changes
- Incomplete implementations

---

## Proactive Context Capture

**This is BTR's killer feature.** Instead of requiring you to remember to document patterns, Claude Code proactively suggests saving valuable context during your natural workflow.

### How It Works

BTR uses **Stop hooks** that fire automatically after Claude finishes responding. An LLM evaluates each response to determine if anything capture-worthy was implemented--no trigger phrases required.

**The flow:**
1. You work with Claude on a task
2. Claude responds with implementation, fix, or solution
3. Stop hook fires automatically after Claude finishes
4. LLM evaluates: "Was anything valuable established here?"
5. If yes, Claude asks: "Would you like to save this to BTR?"

### What Gets Captured

The hook evaluates whether the session produced:

- **New patterns** - Reusable code structures or approaches
- **Bug fixes** - Non-obvious solutions worth remembering
- **Architecture decisions** - Choices that should be documented
- **Complex implementations** - Multi-step solutions
- **Workarounds** - Tricky issues with non-standard fixes

### What Gets Skipped

The hook intelligently ignores:

- Trivial changes (typos, import fixes, formatting)
- Simple Q&A without code changes
- Incomplete implementations still in progress
- Generic advice without project-specific value

### Example Dialogue

```
You: "Help me implement JWT refresh token rotation"

Claude: [Implements the solution with rotation logic, concurrent request
handling, and token invalidation]

--- Stop hook fires, LLM evaluates the response ---

Claude: "The JWT refresh token rotation pattern we just implemented could be
valuable for future auth work. Would you like to save this to BTR?

I'd capture:
- Domain: auth
- Topic: jwt-refresh-rotation
- Key details: Rotation logic, concurrent request handling, token invalidation
- Tags: jwt, security, tokens, rotation"

You: "Yes"

Claude: "Saved to BTR: auth/jwt-refresh-rotation

This pattern is now available in all future sessions and to your teammates."
```

### Why Hooks Instead of Phrase Detection

Previous versions used trigger phrases like "Perfect!" or "That works!" This had limitations:

- **Inconsistent**: Users don't always use expected phrases
- **False positives**: "That works" during debugging vs. final confirmation
- **Missed opportunities**: Great implementations without verbal confirmation

Stop hooks are more reliable:
- **Automatic**: No special phrases needed
- **Context-aware**: LLM evaluates actual implementation value
- **Consistent**: Same evaluation logic for every response

### Analyzing Existing Code

You can ask Claude to analyze existing features in your codebase and save the patterns to BTR. This is useful for:
- Documenting patterns that already exist but aren't captured
- Onboarding to a new codebase by extracting key patterns
- Creating a knowledge base from legacy code

**Example phrases:**
```
"Analyze how we implemented authentication and save it to BTR"
"Look at our error handling pattern and save it to BTR"
"What patterns are used in src/api/? Save the important ones to BTR"
```

**Example dialogue:**
```
You: "Analyze how we implemented rate limiting in this codebase and save the pattern to BTR"

Claude: [Reads the relevant files]

Claude: "I found your rate limiting implementation. Here's what I see:

- Redis-based sliding window algorithm
- IP-based for unauthenticated, user-based for authenticated
- Configurable limits per endpoint
- Standard rate limit headers (X-RateLimit-*)

Save to BTR?
- Domain: api
- Topic: rate-limiting
- Tags: redis, security, middleware"

You: "Yes"

Claude: "Saved to BTR: api/rate-limiting"
```

**Two-step approach** (if you want to understand first):
```
You: "How did we implement the payment flow?"

Claude: [Explains the implementation]

You: "Great explanation. Save that to BTR."

Claude: [Saves the pattern with appropriate domain/topic/tags]
```

### Cross-Project Knowledge Sharing

**This is a key BTR benefit:** Patterns saved in one project are instantly available in ALL your projects.

Unlike project-local documentation, BTR maintains a **single global context tree** at `~/.btr/tree/`. This means:
- Save a pattern in Project A → immediately available in Project B
- New teammate clones Project C → instant access to all accumulated knowledge
- Switch between projects → same knowledge base follows you

**Example: Reusing Patterns Across Projects**

```
Day 1 - Project Frontend (Next.js):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You: "Analyze how we implemented next-auth and save to BTR"

Claude: [Reads auth files]
Claude: "Found the NextAuth.js v5 setup with:
        - GitHub + Google providers
        - JWT strategy with refresh rotation
        - Role-based middleware

        Save to BTR? Domain: auth, Topic: nextauth-v5-setup"

You: "Yes"
Claude: "Saved to BTR: auth/nextauth-v5-setup"


Day 3 - Project Backend (Express API - completely different repo):
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You: "I need to implement authentication for this API"

Claude: [Queries BTR, finds your pattern from the frontend project]
Claude: "I found our authentication pattern from another project.
        It uses JWT with refresh rotation. Want me to adapt it for Express?"

# Result: 2+ hours saved by reusing cross-project knowledge
```

**Visual: How Multiple Projects Share One Context Tree**

```
  Project A           Project B           Project C
  (Frontend)          (Backend)           (Mobile App)
      │                   │                   │
      │    btr curate     │    btr query      │    btr query
      │                   │                   │
      └───────────────────┴───────────────────┘
                          │
                    ~/.btr/tree/
                   (Global Context)
                          │
              ┌───────────┼───────────┐
              │           │           │
            auth/       api/        db/
           └─nextauth  └─rate-limit └─connection-pool
           └─jwt-refresh └─error-handling
```

All projects read from and write to the same global tree—your knowledge accumulates across your entire development workflow.

---

## Example Patterns

BTR works with any pattern you establish. Here are examples from simple to complex:

### Tier 1: Simple Patterns (One-Liner Copy-Paste)

**Environment Validation** - Works in any Node.js project:
```bash
btr curate config env-validation --content "Use Zod to validate env vars at startup. Fail fast if missing. Transform types (PORT string->number)." --tags typescript,zod,configuration
```

**API Response Format** - Standardize all API responses:
```bash
btr curate api response-format --content "All endpoints return {success, data, error}. Codes: INVALID_INPUT, NOT_FOUND, UNAUTHORIZED, FORBIDDEN." --tags api,typescript,patterns
```

**Custom Error Classes** - Consistent error handling:
```bash
btr curate errors custom-classes --content "AppError base class with code, message, statusCode. Subclasses: ValidationError, NotFoundError, UnauthorizedError." --tags typescript,errors
```

### Tier 1b: Detailed Patterns (From Example Files)

For comprehensive patterns with full code examples, use the files in `examples/`:

```bash
# Import a complete pattern from the examples directory
cat examples/env-validation-context.md | btr curate config env-validation-full --tags typescript,zod

# Or import the API response pattern
cat examples/api-response-context.md | btr curate api response-format-full --tags api,typescript
```

### Tier 2: Framework Patterns (Proactive Capture)

These patterns are typically captured automatically when Claude Code detects you've solved a significant problem:

**Next-Auth v5 Setup** - After successfully configuring authentication:
```
You: "That fixed the auth issue!"
Claude: "Save this Next-Auth v5 pattern to BTR? I'd capture the
         edge-compatible split config (auth.config.ts + auth.ts)."
```

**Turborepo Monorepo** - After converting to a monorepo:
```
You: "The builds are so much faster now!"
Claude: "Save this Turborepo setup to BTR? I'd capture the
         workspace config and Just-in-Time package pattern."
```

**Tailwind Design System** - After setting up custom theming:
```
You: "This looks great with our brand colors!"
Claude: "Save this design system to BTR? I'd capture the
         @theme configuration and component patterns."
```

### Tier 3: Complex Patterns

See `examples/` directory for comprehensive patterns:
- `rate-limiting-context.md` - Redis-based distributed rate limiting
- `nextauth-setup-context.md` - Full Next-Auth v5 + Prisma setup
- `turborepo-setup-context.md` - Complete monorepo configuration
- `tailwind-design-context.md` - Full design system with dark mode

---

## Real-World Workflow Example

### Session 1: Solving a Problem

You're implementing rate limiting with Claude Code:

```
You: "I need Redis-based rate limiting for our API endpoints with different
     limits for authenticated vs anonymous users."

Claude: [implements comprehensive solution with atomic INCR operations,
        fail-open error handling, standard headers]

You: "Perfect, that works great!"

Claude: "The rate limiting pattern we just implemented has several reusable
        aspects. Save to BTR under api/rate-limiting?

        I'd capture:
        - Redis atomic operations for distributed limiting
        - Fail-open error handling strategy
        - Standard rate limit headers
        - User ID vs IP-based identification logic

        This ensures consistency when we add limiting to other endpoints."

You: "Yes, save it"

Claude: "Saved to api/rate-limiting with tags: redis, middleware, distributed"
```

### Session 2: Verifying What Was Saved

```bash
$ btr list

BTR Context Tree
================
api (2 topics)
  |-- rate-limiting
  +-- error-handling
auth (1 topic)
  +-- jwt-refresh

$ btr agent "What rate limiting patterns do we have?"

Based on your context tree (api/rate-limiting):

Your established rate limiting pattern uses:
- Redis-based with atomic INCR operations
- Supports authenticated (by user ID) and anonymous (by IP)
- Fail-open error handling for Redis outages
- Standard headers: X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After

Configuration tiers:
- Public: 100 requests / 15 minutes
- Authenticated: 1000 requests / 15 minutes
- Registration: 5 attempts / hour (strict)
```

### Session 3: New Developer Reuses Pattern

Marcus joins the team and needs rate limiting for user registration:

```
Marcus: "Add strict rate limiting to POST /api/auth/register -
        5 attempts per hour to block bots"

Claude: [Automatically queries BTR, finds api/rate-limiting pattern]

Claude: "I'll add registration rate limiting using our established Redis-based
        pattern. This ensures consistency with our other rate limiters.

        Based on our existing implementation, I'll use:
        - The same RateLimiter class
        - IP-based identification (user not authenticated yet)
        - Strict 5/hour limit as you specified
        - Same standard headers for client handling"

        [Implements using existing pattern - perfect consistency in 30 seconds]
```

**Time saved**: 2-3 hours of research and implementation
**Consistency maintained**: 100% - same pattern, same approach, same headers

---

## IDE Integration

BTR integrates with AI coding assistants through platform-appropriate mechanisms:

### Claude Code (Skills + MCP + Hooks)

Claude Code gets the richest integration with **Stop hooks** for proactive capture, **Skills** for explicit commands, plus MCP tools for retrieval.

**Automatic Setup:**
```bash
btr setup --auto
```

This installs:
- 5 Skills to `.claude/skills/` (capture, query, curate, list, stats)
- Stop hooks for proactive capture (evaluates each response for capture-worthy content)
- MCP server configuration

**To skip hook installation:**
```bash
btr setup --auto --no-hooks
```

**Manual MCP Setup:**
```bash
# Using Claude Code CLI (recommended)
claude mcp add --transport stdio btr -- btr serve

# Verify installation
claude mcp list
```

**Available Skills:**

| Skill | Behavior |
|-------|----------|
| `btr-capture` | Proactively asks to save patterns after confirmed implementations |
| `btr-query` | Search contexts using natural language |
| `btr-curate` | Add contexts with AI-powered metadata extraction |
| `btr-list` | Browse the context tree structure |
| `btr-stats` | View usage analytics and ROI metrics |

### Cursor (MCP + Rules)

Cursor uses MCP tools guided by `.cursorrules` for context-aware behavior:

**Automatic Setup:**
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

The setup also installs `.cursorrules` which guides Cursor to query BTR for relevant context.

### Claude Desktop (MCP Only)

For Claude Desktop, add to your config file:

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

**Note:** Claude Desktop doesn't support Skills, so proactive capture suggestions are not available. Use the CLI or Claude Code for the full experience.

### Using BTR Across Projects

**Your knowledge isn't locked in one project.** BTR's global context tree means patterns saved anywhere are available everywhere.

BTR uses a **global context tree** shared across all projects, but **skills are installed per-project**.

| Component | Location | Scope |
|-----------|----------|-------|
| Context Tree | `~/.btr/tree/` | Global (shared across all projects) |
| Skills | `.claude/skills/` | Per-project (must be installed in each) |
| MCP Config | `~/.claude.json` | Global |

**Understanding the difference:**
- **Context Tree** (global): Save a pattern once, access it from any project forever
- **Skills** (per-project): Need to run `btr setup --auto` in each project to enable Claude's proactive "Save to BTR?" suggestions

**For a new project:**
```bash
cd /path/to/new-project

# Skills need to be installed (context tree already exists globally)
btr setup --auto

# Start a new Claude Code session for skills to load
```

**After updating skills:**
```bash
# Same project: Just start a new Claude Code session

# Different project: Re-run setup to copy updated skills
cd /path/to/other-project
btr setup --auto
```

**How `btr setup --auto` works:**

Skills are copied from **where BTR is installed**, not from your current project. This works the same whether you installed BTR from npm or are using a development version:

| Installation Method | Skills Copied From |
|---------------------|-------------------|
| `npm install -g btr` | The published npm package |
| `npm link` (development) | Your local BTR source directory |

This means `btr setup --auto` "just works" regardless of how BTR was installed. Users don't need to know the installation method—the command copies the bundled skills to the current project's `.claude/skills/` directory.

**Note:** `btr init` only needs to be run once ever (it creates `~/.btr/tree/`). For additional projects, just run `btr setup --auto` to install skills.

---

## Architecture

```
+-----------------------------------------------------------------------+
|                         Developer Workflow                             |
+-----------------------------------------------------------------------+
|                                                                        |
|   +--------------+    +--------------+    +--------------+            |
|   |  Claude Code |    |    Cursor    |    |   Terminal   |            |
|   |   (Skills)   |    |    (MCP)     |    |    (CLI)     |            |
|   +------+-------+    +------+-------+    +------+-------+            |
|          |                   |                   |                     |
|          |   Proactive       |     MCP           |     Direct          |
|          |   Capture         |     Tools         |     Commands        |
|          |                   |                   |                     |
|          +---------+---------+-------------------+                     |
|                    |                                                   |
|                    v                                                   |
|          +-------------------------------------+                       |
|          |        BTR Context Tree             |                       |
|          |        ~/.btr/tree/                 |                       |
|          |                                     |                       |
|          |   +--------+  +--------+  +------+  |                       |
|          |   | auth/  |  |  api/  |  |  db/ |  |                       |
|          |   | |-jwt  |  | |-rate |  | -pool|  |                       |
|          |   | +-oauth|  | +-error|  +------+  |                       |
|          |   +--------+  +--------+            |                       |
|          +-------------------------------------+                       |
|                                                                        |
+-----------------------------------------------------------------------+
```

**Key Design Decisions:**

- **File-based storage**: Simple JSON files, no database dependencies, fully portable
- **User-level storage**: `~/.btr/tree/` works across all projects on the machine
- **Platform-native integration**: Skills for Claude Code (proactive), MCP for all others (reactive)
- **AI-first search**: Natural language queries with relevance scoring, not just keyword matching

### Integration Architecture: Why Multi-Method?

BTR implements three integration strategies, each optimized for platform capabilities:

**Claude Code (Hooks + Skills + CLI)**
- **Stop hooks** enable proactive capture—fires after each Claude response, LLM evaluates if capture-worthy
- **Skills** provide explicit commands (`/btr-capture`, `/btr-query`, etc.) for user-initiated actions
- Both hooks and skills internally execute CLI commands (`btr query`, `btr curate`)
- Hooks enable automatic detection of valuable context; Skills enable explicit invocation when needed

**Cursor/Claude Desktop (MCP + CLI)**
- MCP provides structured tool interface via stdio protocol
- Tools include Zod schemas for type-safe validation
- `.cursorrules` guides Cursor on when to query context
- Falls back to bash execution of CLI commands

**Terminal (CLI)**
- Direct bash commands callable by any agent or user
- Commands: `btr query`, `btr curate`, `btr list`, `btr get`, etc.
- Universal access point—works with any AI assistant that can shell out

**All methods share the same underlying context tree** (`~/.btr/tree/`), ensuring consistency regardless of access method.

> **Note on ByteRover 3.0**: The production ByteRover 3.0 release (December 2024) optimized to a pure CLI approach where agents call bash commands directly (`brv query`, `brv curate`). Our implementation demonstrates the same capability—our CLI commands work identically—while also providing MCP integration for platforms that benefit from structured tool interfaces, and Skills for proactive capture behavior that pure bash alone cannot achieve. This multi-integration approach shows platform-appropriate optimization rather than one-size-fits-all.

---

## CLI Reference

### `btr init`

Initialize the context tree storage. If already initialized, prompts for confirmation before reinitializing (which removes existing contexts).

```bash
btr init              # First-time or reinitialize with confirmation
btr init --yes        # Skip confirmation (for scripts)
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

### `btr reset`

Reset the context tree (remove all contexts). Useful for starting fresh.

```bash
btr reset              # With confirmation prompt
btr reset --yes        # Skip confirmation
btr reset --stats      # Also reset usage statistics
btr reset --all        # Reset everything (contexts, stats, config)
```

**Options:**
- `-y, --yes` - Skip confirmation prompt
- `-s, --stats` - Also reset usage statistics
- `-a, --all` - Reset everything including configuration

---

## Measuring Value

BTR tracks usage to demonstrate concrete ROI:

```bash
$ btr stats

BTR Statistics
============================================
Total Contexts:     12
Total Domains:      4
Total Retrievals:   47

Estimated Time Saved: 11.75 hours
============================================

Top Retrieved Contexts:
  1. api/rate-limiting      (12 retrievals)
  2. api/error-handling     (9 retrievals)
  3. auth/jwt-refresh       (7 retrievals)
  4. database/transactions  (5 retrievals)

Most Used Tags:
  typescript    (8 contexts)
  express       (6 contexts)
  security      (4 contexts)
```

**How time saved is calculated:**

- Each context retrieval saves approximately 15 minutes of searching documentation, Stack Overflow, or reimplementing from memory
- 47 retrievals x 15 minutes = 11.75 hours saved
- At $100/hour developer rate, that's **$1,175 in recovered productivity**

---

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

This file-based approach means:
- No database to install or maintain
- Easy to backup, sync, or version control
- Portable across machines
- Human-readable for debugging

---

## Testing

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

---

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

### Project Structure

```
btr-cli/
|-- src/
|   |-- core/           # Context tree implementation
|   |   |-- context-tree.ts   # Main ContextTree class
|   |   |-- storage.ts        # JSON file storage adapter
|   |   |-- types.ts          # TypeScript interfaces
|   |   +-- errors.ts         # Custom error classes
|   |-- agent/          # AI agent with Anthropic SDK
|   |   |-- byterover-agent.ts # Agent implementation
|   |   +-- sessions.ts        # Session persistence
|   |-- mcp/            # MCP server and tools
|   |   |-- server.ts         # MCP server (stdio transport)
|   |   +-- tools.ts          # Tool definitions
|   +-- cli/            # CLI commands
|       |-- index.ts    # Main entry point
|       |-- init.ts     # btr init
|       |-- curate.ts   # btr curate
|       |-- query.ts    # btr query
|       |-- list.ts     # btr list
|       |-- get.ts      # btr get
|       |-- delete.ts   # btr delete
|       |-- stats.ts    # btr stats
|       |-- serve.ts    # btr serve
|       |-- setup.ts    # btr setup
|       |-- reset.ts    # btr reset
|       +-- agent.ts    # btr agent
|-- .claude/
|   +-- skills/         # Claude Code skills (5 files)
|-- .cursorrules        # Cursor integration protocol
|-- tests/              # 122 passing tests
|-- docs/
|   +-- INTEGRATION_GUIDE.md
+-- package.json
```

---

## License

MIT License - see [LICENSE](LICENSE) for details.

---

## Related Documentation

- [Integration Guide](docs/INTEGRATION_GUIDE.md) - Detailed setup instructions
- [Assignment Answers](assignment.md) - Design rationale and implementation details
