# Byterover Prototype - Unified Implementation Plan (v2)

**Confidence Level: 92%** (increased due to better SDK choice)
**Analysis By: Multi-Agent Team (Explore, API Architect, Product Strategist)**
**Research Sources: Perplexity Deep, Claude Agent SDK Docs, Agent Skills Engineering Blog**
**Last Updated**: After reviewing CLAUDE_AGENT_SDK.md, CLAUDE_AGENT_TYPESCRIPT_SDK.md, CLAUDE_CODE_AGENT_SKILLS.md

---

## Executive Summary

This plan delivers a **production-ready Byterover prototype** using the **Claude Agent SDK** - Anthropic's official agent harness that powers Claude Code. This approach gives us:

1. **Context Capture Agent** - Built on Claude Agent SDK with built-in tools
2. **CLI Interface** - Terminal commands using Commander.js
3. **In-Process MCP Server** - Using `createSdkMcpServer()` for zero-friction integration
4. **5 Claude Code Skills** - With progressive disclosure and executable scripts
5. **Subagent Architecture** - Leveraging built-in Task tool for parallelization

**Key Differentiator**: By using Claude Agent SDK instead of raw SDK, we get the same agentic capabilities that power Claude Code - agent loop, tool execution, sessions, and MCP integration - out of the box.

## Why Claude Agent SDK?

| Feature | Raw SDK | Agent SDK | Benefit |
|---------|---------|-----------|---------|
| Agent loop | Manual | Built-in `query()` | 80% less code |
| Tool execution | Implement yourself | Built-in (Read, Edit, Bash, etc.) | Production-tested |
| MCP integration | Stdio transport | `createSdkMcpServer()` | In-process, simpler |
| Context management | Manual | Automatic compaction | No context overflow |
| Subagents | Build from scratch | Built-in Task tool | Parallelization ready |

---

## Part 1: Skills to Create

Based on Claude Code skill best practices and the Byterover use cases, we recommend **5 focused skills**:

### Skill 1: `byterover-capture`
```yaml
Location: .claude/skills/byterover-capture/SKILL.md
Purpose: Capture code snippets and context from current conversation
Trigger: "save this context", "remember this pattern", "capture this"
allowed-tools: Read, Write, Bash
```

**Why This Skill**: Makes context capture frictionless during development. When a developer discovers a useful pattern or solves a problem, they can immediately preserve it without leaving their workflow.

### Skill 2: `byterover-query`
```yaml
Location: .claude/skills/byterover-query/SKILL.md
Purpose: Search and retrieve relevant contexts using natural language
Trigger: "find context about", "what do we know about", "retrieve pattern for"
allowed-tools: Read, Grep, Glob, Bash
```

**Why This Skill**: The core value prop - instant retrieval of project-specific knowledge. Uses Claude's intelligence to understand intent and surface the most relevant contexts.

### Skill 3: `byterover-list`
```yaml
Location: .claude/skills/byterover-list/SKILL.md
Purpose: Browse and visualize the context tree structure
Trigger: "show all contexts", "list domains", "what contexts exist"
allowed-tools: Read, Glob, Bash
```

**Why This Skill**: Provides discoverability - developers need to know what knowledge is available before they can query it.

### Skill 4: `byterover-curate`
```yaml
Location: .claude/skills/byterover-curate/SKILL.md
Purpose: Add/update context with AI-powered metadata extraction
Trigger: "add to context tree", "store this in", "curate context"
allowed-tools: Read, Write, Bash
```

**Why This Skill**: Enhanced version of capture with intelligent metadata extraction (auto-tagging, domain suggestion, summary generation).

### Skill 5: `byterover-stats`
```yaml
Location: .claude/skills/byterover-stats/SKILL.md
Purpose: Show analytics, usage metrics, and ROI dashboard
Trigger: "context statistics", "how much time saved", "context usage"
allowed-tools: Read, Glob, Bash
```

**Why This Skill**: Demonstrates measurable value - interviewers love quantifiable impact metrics.

---

## Part 2: Technical Architecture

### Project Structure (Updated for Agent SDK)

```
byterover/
├── package.json
├── tsconfig.json
├── .env.example
├── README.md
│
├── src/
│   ├── index.ts                    # Main CLI entry
│   │
│   ├── core/                       # Core domain logic
│   │   ├── types.ts                # All TypeScript interfaces
│   │   ├── context-tree.ts         # ContextTree class (storage + retrieval)
│   │   ├── storage.ts              # JSON file persistence
│   │   └── errors.ts               # Custom error classes
│   │
│   ├── cli/                        # CLI commands (Commander.js)
│   │   ├── index.ts                # CLI entry point
│   │   ├── init.ts                 # byterover init (initialize tree)
│   │   ├── curate.ts               # byterover curate <domain> <topic>
│   │   ├── query.ts                # byterover query <prompt>
│   │   ├── list.ts                 # byterover list [domain]
│   │   ├── delete.ts               # byterover delete <domain> <topic>
│   │   ├── stats.ts                # byterover stats (usage metrics)
│   │   ├── agent.ts                # byterover agent (interactive mode)
│   │   └── serve.ts                # byterover serve (stdio MCP for Cursor)
│   │
│   ├── mcp/                        # In-Process MCP Server
│   │   ├── server.ts               # createSdkMcpServer() setup
│   │   └── tools.ts                # All tool() definitions in one file
│   │
│   └── agent/                      # Agent SDK integration
│       ├── byterover-agent.ts      # Main agent using query()
│       ├── subagents.ts            # AgentDefinition for search, curate
│       └── hooks.ts                # Lifecycle hooks (PostToolUse logging)
│
├── .claude/                        # Claude Code Skills (Progressive Disclosure)
│   └── skills/
│       ├── byterover-capture/
│       │   ├── SKILL.md            # Level 1-2: Metadata + instructions
│       │   └── examples.md         # Level 3: Additional examples
│       ├── byterover-query/
│       │   ├── SKILL.md
│       │   └── advanced-queries.md
│       ├── byterover-list/
│       │   └── SKILL.md
│       ├── byterover-curate/
│       │   ├── SKILL.md
│       │   └── scripts/
│       │       └── extract-metadata.py  # Executable script
│       └── byterover-stats/
│           ├── SKILL.md
│           └── scripts/
│               └── calculate-roi.py     # ROI calculation script
│
├── tests/
│   ├── context-tree.test.ts
│   ├── mcp-server.test.ts
│   └── agent.test.ts
│
└── examples/
    ├── sample-contexts/            # Pre-populated demo contexts
    │   ├── auth/
    │   │   ├── jwt-flow.json
    │   │   └── oauth-integration.json
    │   └── api/
    │       └── rate-limiting.json
    └── demo-script.sh
```

### Technology Stack (Updated)

| Component | Technology | Why |
|-----------|------------|-----|
| Language | TypeScript 5.6+ | Type safety, interview requirement |
| Runtime | Node.js 20+ | ESM support, modern features |
| **Agent SDK** | **@anthropic-ai/claude-agent-sdk** | **Powers Claude Code, built-in tools** |
| Schema Validation | Zod 3.23+ | Used by Agent SDK for tool schemas |
| CLI Framework | Commander.js 12+ | Simple, lightweight |
| Output Styling | Chalk 5+ | Clean CLI output |
| Testing | Vitest 2+ | Fast, TypeScript native |

**Note**: We no longer need `@modelcontextprotocol/sdk` separately - the Agent SDK provides `createSdkMcpServer()` for in-process MCP servers.

### Core Implementation Pattern

```typescript
// src/mcp/server.ts - In-process MCP server
import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { ContextTree } from "../core/context-tree";

export function createByteroverMcpServer(contextTree: ContextTree) {
  return createSdkMcpServer({
    name: "byterover",
    version: "1.0.0",
    tools: [
      tool(
        "query_context",
        "Search the Byterover context tree for relevant project knowledge",
        {
          query: z.string().describe("Natural language search query"),
          domains: z.array(z.string()).optional(),
          limit: z.number().default(5)
        },
        async (args) => {
          const results = await contextTree.search(args.query, {
            domains: args.domains,
            limit: args.limit
          });
          return { content: [{ type: "text", text: JSON.stringify(results) }] };
        }
      ),
      tool(
        "curate_context",
        "Add or update context in the Byterover tree",
        {
          domain: z.string(),
          topic: z.string(),
          content: z.string(),
          tags: z.array(z.string()).optional()
        },
        async (args) => {
          const result = await contextTree.curate(args);
          return { content: [{ type: "text", text: JSON.stringify(result) }] };
        }
      ),
      // Additional tools...
    ]
  });
}
```

```typescript
// src/agent/byterover-agent.ts - Agent using SDK
import { query } from "@anthropic-ai/claude-agent-sdk";
import { createByteroverMcpServer } from "../mcp/server";
import { ContextTree } from "../core/context-tree";

export async function runByteroverAgent(prompt: string) {
  const contextTree = new ContextTree();
  await contextTree.initialize();

  const byteroverServer = createByteroverMcpServer(contextTree);

  for await (const message of query({
    prompt,
    options: {
      mcpServers: { byterover: byteroverServer },
      allowedTools: [
        "Read", "Glob", "Grep",  // Built-in tools
        "mcp__byterover__query_context",
        "mcp__byterover__curate_context"
      ],
      permissionMode: "bypassPermissions"
    }
  })) {
    if (message.type === "result" && message.subtype === "success") {
      return message.result;
    }
  }
}
```

### Core Data Model

```typescript
// Context Node - The fundamental unit
interface ContextNode {
  id: string;                    // UUID
  domain: string;                // e.g., "auth", "api", "database"
  topic: string;                 // e.g., "jwt-flow", "rate-limiting"
  content: string;               // Markdown content
  summary?: string;              // AI-generated summary
  metadata: {
    tags: string[];              // User + auto-generated tags
    sourceFile?: string;         // Original file path
    language?: string;           // Programming language
    createdAt: string;           // ISO timestamp
    updatedAt: string;           // ISO timestamp
    version: number;             // For conflict resolution
    contentHash: string;         // SHA-256 for deduplication
    usageCount: number;          // Times retrieved (for stats)
  };
  relatedContexts?: string[];    // Related context IDs
}

// Storage Structure (~/.byterover/tree/)
// domain/topic.json pattern for easy navigation
```

### MCP Tools Exposed

| Tool | Purpose | Input | Output |
|------|---------|-------|--------|
| `query_context` | Search with natural language | query, domains?, tags?, limit? | results[], totalMatches |
| `curate_context` | Add/update context | domain, topic, content, tags? | success, contextId |
| `list_contexts` | Browse tree structure | domain?, includeSummaries? | domains[], totalContexts |
| `get_context` | Retrieve specific context | domain, topic | found, context? |
| `delete_context` | Remove context | domain, topic, confirm | success, message |

---

## Part 3: Implementation Phases (Streamlined with Agent SDK)

### Phase 1: Core Foundation (Day 1-2)
**Goal**: Working context tree with storage

- [ ] Project setup with Agent SDK: `npm install @anthropic-ai/claude-agent-sdk commander chalk zod`
- [ ] Core types (ContextNode, SearchQuery, etc.)
- [ ] ContextTree class with CRUD operations
- [ ] JSON file storage (~/.byterover/tree/)
- [ ] Basic error handling

**Deliverable**: Can programmatically create, read, update, delete contexts

### Phase 2: In-Process MCP Server (Day 3-4)
**Goal**: MCP server using Agent SDK's `createSdkMcpServer()`

- [ ] Create MCP server with `createSdkMcpServer()`
- [ ] Define tools using `tool()` helper with Zod schemas:
  - `query_context` - Search context tree
  - `curate_context` - Add/update context
  - `list_contexts` - Browse tree
  - `get_context` - Retrieve specific context
- [ ] Test with Agent SDK's `query()` function

**Deliverable**: Working in-process MCP server with all tools

### Phase 3: CLI Interface (Day 5-6)
**Goal**: Usable terminal commands

- [ ] Commander.js setup with subcommands
- [ ] `byterover curate <domain> <topic>` - Uses MCP server
- [ ] `byterover query <prompt>` - Calls agent with MCP
- [ ] `byterover list [domain]` - Browse tree
- [ ] `byterover agent` - Interactive agent mode
- [ ] Pretty output with Chalk

**Deliverable**: Full CLI workflow using Agent SDK under the hood

### Phase 4: Claude Code Skills (Day 7-8)
**Goal**: Auto-discoverable capabilities with progressive disclosure

- [ ] `byterover-capture/SKILL.md` + `examples.md`
- [ ] `byterover-query/SKILL.md` + `advanced-queries.md`
- [ ] `byterover-list/SKILL.md`
- [ ] `byterover-curate/SKILL.md` + `scripts/extract-metadata.py`
- [ ] `byterover-stats/SKILL.md` + `scripts/calculate-roi.py`

**Skills use progressive disclosure:**
- Level 1: name + description (loaded at startup)
- Level 2: Full SKILL.md (loaded when triggered)
- Level 3: Linked files and scripts (loaded as needed)

**Deliverable**: 5 working skills with executable scripts

### Phase 5: Advanced Features (Day 9-10)
**Goal**: Leverage Agent SDK capabilities

- [ ] Subagent definitions for specialized tasks:
  ```typescript
  agents: {
    "context-searcher": {
      description: "Expert at finding relevant context",
      tools: ["mcp__byterover__query_context", "Grep"],
      prompt: "Search thoroughly and rank by relevance"
    }
  }
  ```
- [ ] Hooks for usage tracking (PostToolUse logging)
- [ ] Session persistence for multi-turn interactions
- [ ] Keyword search fallback when API unavailable

**Deliverable**: Full agentic capabilities with subagents

### Phase 6: Demo & Polish (Day 11-12)
**Goal**: Impressive demonstration

- [ ] Pre-populate sample contexts (auth, api patterns)
- [ ] Demo script showing full workflow
- [ ] Usage analytics in `byterover stats`
- [ ] ROI calculations (time saved estimates)
- [ ] Comprehensive README with GIFs
- [ ] Unit tests for core logic

**Deliverable**: Demo-ready prototype with compelling narrative

### Timeline Summary (Reduced from 8 weeks to 12 days!)

| Phase | Days | Deliverable |
|-------|------|-------------|
| Core Foundation | 1-2 | ContextTree with storage |
| MCP Server | 3-4 | In-process server with tools |
| CLI Interface | 5-6 | Full terminal commands |
| Skills | 7-8 | 5 auto-discoverable skills |
| Advanced | 9-10 | Subagents, hooks, sessions |
| Demo | 11-12 | Polished demo-ready prototype |

**Why faster?** Agent SDK eliminates 80% of boilerplate - agent loop, tool execution, MCP transport all built-in.

---

## Part 4: Demo Scenarios & Demo Script

### Demo Script: `demo.sh`

```bash
#!/bin/bash
# ============================================================
# BYTEROVER DEMO SCRIPT
# Run this to demonstrate the full Byterover prototype
# ============================================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║           BYTEROVER CONTEXT INTELLIGENCE DEMO              ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""

# ============================================================
# STEP 0: Check prerequisites
# ============================================================
echo -e "${YELLOW}[Step 0] Checking prerequisites...${NC}"

if ! command -v byterover &> /dev/null; then
    echo -e "${RED}Error: byterover CLI not found. Run 'npm install -g .' first${NC}"
    exit 1
fi

echo -e "${GREEN}✓ byterover CLI installed${NC}"
echo ""

# ============================================================
# STEP 1: Initialize context tree (if needed)
# ============================================================
echo -e "${YELLOW}[Step 1] Initializing context tree...${NC}"

byterover init --force 2>/dev/null || true
echo -e "${GREEN}✓ Context tree initialized at ~/.byterover/tree${NC}"
echo ""

# ============================================================
# STEP 2: Populate with sample contexts
# ============================================================
echo -e "${YELLOW}[Step 2] Populating sample contexts...${NC}"

# Auth domain - JWT implementation
echo -e "  Adding ${BLUE}auth/jwt-validation${NC}..."
byterover curate auth jwt-validation \
  --content "## JWT Token Validation Pattern

\`\`\`typescript
import jwt from 'jsonwebtoken';

interface TokenPayload {
  userId: string;
  role: 'admin' | 'user';
  exp: number;
}

export function validateToken(token: string): TokenPayload {
  const secret = process.env.JWT_SECRET!;

  try {
    const decoded = jwt.verify(token, secret) as TokenPayload;

    // Check expiration
    if (decoded.exp < Date.now() / 1000) {
      throw new Error('Token expired');
    }

    return decoded;
  } catch (error) {
    throw new Error('Invalid token');
  }
}

// Middleware usage
export const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });

  try {
    req.user = validateToken(token);
    next();
  } catch (err) {
    res.status(401).json({ error: err.message });
  }
};
\`\`\`

**Key decisions:**
- Using RS256 for production (asymmetric)
- Token expiry: 15 minutes for access, 7 days for refresh
- Always validate on every request (no caching)" \
  --tags "security,authentication,jwt,middleware"

# Auth domain - OAuth integration
echo -e "  Adding ${BLUE}auth/oauth-google${NC}..."
byterover curate auth oauth-google \
  --content "## Google OAuth Integration

\`\`\`typescript
import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client({
  clientId: process.env.GOOGLE_CLIENT_ID,
  clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  redirectUri: process.env.GOOGLE_REDIRECT_URI
});

// Generate auth URL
export function getAuthUrl(): string {
  return client.generateAuthUrl({
    access_type: 'offline',
    scope: ['email', 'profile'],
    prompt: 'consent'
  });
}

// Exchange code for tokens
export async function handleCallback(code: string) {
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  const ticket = await client.verifyIdToken({
    idToken: tokens.id_token!,
    audience: process.env.GOOGLE_CLIENT_ID!
  });

  const payload = ticket.getPayload()!;
  return {
    googleId: payload.sub,
    email: payload.email,
    name: payload.name,
    picture: payload.picture
  };
}
\`\`\`

**Implementation notes:**
- Store refresh_token in DB (encrypted)
- Handle token refresh automatically
- Link Google account to existing user if email matches" \
  --tags "oauth,google,social-login,authentication"

# API domain - Rate limiting
echo -e "  Adding ${BLUE}api/rate-limiting${NC}..."
byterover curate api rate-limiting \
  --content "## Rate Limiting with Redis

\`\`\`typescript
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

interface RateLimitConfig {
  windowMs: number;    // Time window in ms
  maxRequests: number; // Max requests per window
}

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const now = Date.now();
  const windowKey = \`ratelimit:\${key}:\${Math.floor(now / config.windowMs)}\`;

  const multi = redis.multi();
  multi.incr(windowKey);
  multi.pexpire(windowKey, config.windowMs);

  const [[, count]] = await multi.exec() as [[null, number], [null, number]];

  const remaining = Math.max(0, config.maxRequests - count);
  const resetAt = (Math.floor(now / config.windowMs) + 1) * config.windowMs;

  return {
    allowed: count <= config.maxRequests,
    remaining,
    resetAt
  };
}

// Express middleware
export function rateLimitMiddleware(config: RateLimitConfig) {
  return async (req, res, next) => {
    const key = req.ip || req.headers['x-forwarded-for'];
    const result = await checkRateLimit(key, config);

    res.set('X-RateLimit-Remaining', result.remaining.toString());
    res.set('X-RateLimit-Reset', result.resetAt.toString());

    if (!result.allowed) {
      return res.status(429).json({ error: 'Too many requests' });
    }
    next();
  };
}
\`\`\`

**Config used:**
- API endpoints: 100 req/min per IP
- Auth endpoints: 5 req/min per IP
- Webhooks: 1000 req/min per API key" \
  --tags "api,rate-limiting,redis,middleware"

# Database domain - Connection pooling
echo -e "  Adding ${BLUE}database/connection-pooling${NC}..."
byterover curate database connection-pooling \
  --content "## PostgreSQL Connection Pooling with Prisma

\`\`\`typescript
import { PrismaClient } from '@prisma/client';

// Singleton pattern for connection reuse
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development'
    ? ['query', 'error', 'warn']
    : ['error'],
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

// Connection pool settings in DATABASE_URL:
// postgresql://user:pass@host:5432/db?connection_limit=20&pool_timeout=10

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.\$disconnect();
});
\`\`\`

**Pool settings:**
- connection_limit: 20 (per instance)
- pool_timeout: 10s
- For serverless: use @prisma/client/edge with connection pooler (PgBouncer)" \
  --tags "database,prisma,postgresql,pooling"

echo -e "${GREEN}✓ 4 sample contexts added${NC}"
echo ""

# ============================================================
# STEP 3: Demonstrate CLI commands
# ============================================================
echo -e "${YELLOW}[Step 3] Demonstrating CLI commands...${NC}"
echo ""

echo -e "${BLUE}>>> byterover list${NC}"
byterover list
echo ""

echo -e "${BLUE}>>> byterover list auth${NC}"
byterover list auth
echo ""

# ============================================================
# STEP 4: Demonstrate natural language query
# ============================================================
echo -e "${YELLOW}[Step 4] Natural language query demo...${NC}"
echo ""

echo -e "${BLUE}>>> byterover query \"How do we handle authentication with JWT?\"${NC}"
echo -e "${YELLOW}(This uses Claude to intelligently search the context tree)${NC}"
echo ""
byterover query "How do we handle authentication with JWT?"
echo ""

# ============================================================
# STEP 5: Demonstrate agent mode
# ============================================================
echo -e "${YELLOW}[Step 5] Interactive agent mode demo...${NC}"
echo ""

echo -e "${BLUE}>>> byterover agent \"I need to add rate limiting to a new API endpoint. What patterns do we use?\"${NC}"
echo ""
byterover agent "I need to add rate limiting to a new API endpoint. What patterns do we use?"
echo ""

# ============================================================
# STEP 6: Show statistics
# ============================================================
echo -e "${YELLOW}[Step 6] Usage statistics...${NC}"
echo ""

echo -e "${BLUE}>>> byterover stats${NC}"
byterover stats
echo ""

# ============================================================
# STEP 7: Claude Code Skills demo instructions
# ============================================================
echo -e "${YELLOW}[Step 7] Claude Code Skills Demo...${NC}"
echo ""
echo -e "${GREEN}To test skills in Claude Code:${NC}"
echo ""
echo "  1. Open this project in Claude Code"
echo "  2. Skills are auto-loaded from .claude/skills/"
echo "  3. Try these prompts:"
echo ""
echo -e "     ${BLUE}\"What contexts do we have in Byterover?\"${NC}"
echo "     → Triggers byterover-list skill"
echo ""
echo -e "     ${BLUE}\"Find our authentication patterns\"${NC}"
echo "     → Triggers byterover-query skill"
echo ""
echo -e "     ${BLUE}\"Save this error handling pattern for future use\"${NC}"
echo "     → Triggers byterover-capture skill"
echo ""
echo -e "     ${BLUE}\"How much time has Byterover saved us?\"${NC}"
echo "     → Triggers byterover-stats skill"
echo ""

# ============================================================
# STEP 8: Cursor MCP integration demo
# ============================================================
echo -e "${YELLOW}[Step 8] Cursor MCP Integration...${NC}"
echo ""
echo -e "${GREEN}To use with Cursor:${NC}"
echo ""
echo "  1. Start the MCP server:"
echo -e "     ${BLUE}byterover serve${NC}"
echo ""
echo "  2. Add to Cursor settings (~/.cursor/mcp.json):"
echo '     {'
echo '       "mcpServers": {'
echo '         "byterover": {'
echo '           "command": "byterover",'
echo '           "args": ["serve"]'
echo '         }'
echo '       }'
echo '     }'
echo ""
echo "  3. Restart Cursor"
echo "  4. Use @byterover in chat to access context tools"
echo ""

# ============================================================
# DONE
# ============================================================
echo -e "${BLUE}╔════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║                    DEMO COMPLETE! 🎉                       ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Key takeaways:${NC}"
echo "  • Context tree stores domain-specific knowledge"
echo "  • Natural language queries powered by Claude"
echo "  • Skills auto-trigger based on user intent"
echo "  • MCP server enables Cursor/IDE integration"
echo "  • ROI tracking shows quantifiable value"
echo ""
```

### TypeScript Demo Alternative: `demo.ts`

For programmatic demonstration:

```typescript
// examples/demo.ts
import { ContextTree } from '../src/core/context-tree';
import { runByteroverAgent } from '../src/agent/byterover-agent';

async function runDemo() {
  console.log('🚀 Byterover Demo\n');

  // Initialize context tree
  const tree = new ContextTree();
  await tree.initialize();

  // 1. Add sample contexts
  console.log('📝 Adding sample contexts...\n');

  await tree.curate({
    domain: 'demo',
    topic: 'greeting',
    content: 'Always greet users with their name if available',
    tags: ['ux', 'best-practice']
  });

  // 2. List contexts
  console.log('📋 Listing contexts...\n');
  const domains = await tree.listDomains();
  console.log('Domains:', domains);

  // 3. Query with agent
  console.log('\n🤖 Running agent query...\n');
  const result = await runByteroverAgent(
    'What best practices do we have documented?'
  );
  console.log('Agent response:', result);

  // 4. Show stats
  console.log('\n📊 Statistics:');
  const stats = await tree.getStats();
  console.log(stats);
}

runDemo().catch(console.error);
```

### Primary Demo: "The Authentication Pattern" (5 min)

**Setup**: Run `./demo.sh` to pre-populate context tree

**Flow**:
1. Show task: "Need to add OAuth to new service"
2. Run: `byterover query "authentication oauth pattern"`
3. Claude retrieves relevant context with full implementation
4. Inject into conversation, generate new OAuth code
5. **Impact**: 10-minute task in 2 minutes

### Secondary Demo: "Context Discovery" (2 min)

**Flow**:
1. Ask Claude: "What contexts do we have?"
2. Skill auto-triggers, shows tree visualization
3. Navigate to specific domain
4. Demonstrate search within domain

### Metrics Demo: "ROI Dashboard" (1 min)

**Flow**:
1. Run: `byterover stats`
2. Show: Total contexts, usage frequency, estimated time saved
3. **Impact**: Quantifiable value demonstration

---

## Part 4.5: Frequently Asked Questions

### Q1: Do I need to run a local MCP server?

**It depends on which integration you're using:**

| Use Case | Run Server? | Command |
|----------|-------------|---------|
| **CLI commands** (`byterover query`) | No | Just run the command |
| **Claude Code Skills** | No | Skills auto-loaded from `.claude/skills/` |
| **Cursor IDE** | **Yes** | `byterover serve` |

**Why?**
- **CLI & Skills**: Use in-process MCP via Agent SDK's `createSdkMcpServer()` - no external server needed
- **Cursor**: Requires stdio transport, so we expose `byterover serve` command

```bash
# For Cursor - add to ~/.cursor/mcp.json
{
  "mcpServers": {
    "byterover": {
      "command": "byterover",
      "args": ["serve"]
    }
  }
}
```

### Q2: What's the best way to test?

**4-Layer Testing Strategy:**

```
┌─────────────────────────────────────────────────────────────┐
│ Layer 1: Unit Tests (npm test)                              │
│ • ContextTree CRUD operations                               │
│ • Storage serialization                                     │
│ • Search/ranking algorithms                                 │
├─────────────────────────────────────────────────────────────┤
│ Layer 2: CLI Manual Testing                                 │
│ • byterover curate auth test-topic --content "test"         │
│ • byterover list                                            │
│ • byterover query "test"                                    │
├─────────────────────────────────────────────────────────────┤
│ Layer 3: Skill Integration (in Claude Code)                 │
│ • "What contexts do we have?" → triggers byterover-list     │
│ • "Find auth patterns" → triggers byterover-query           │
├─────────────────────────────────────────────────────────────┤
│ Layer 4: End-to-End Demo (./demo.sh)                        │
│ • Full automated workflow                                   │
│ • Pre-populates contexts, runs queries, shows stats         │
└─────────────────────────────────────────────────────────────┘
```

**Quick validation after each phase:**
```bash
npm test                     # Phase 1: Core works
byterover list               # Phase 3: CLI works
# In Claude Code:
"List all Byterover contexts" # Phase 4: Skills work
./demo.sh                    # Phase 6: Full demo works
```

### Q3: Will Claude Code automatically use skills?

**YES - Skills are model-invoked (automatic)**, not user-invoked.

**How it works:**

```
1. STARTUP: Claude Code scans .claude/skills/ directories
   └── Reads YAML frontmatter (name, description) from each SKILL.md
   └── Loads metadata into system prompt

2. USER MESSAGE: "Find our authentication patterns"
   └── Claude sees this matches byterover-query description
   └── Claude reads full SKILL.md into context

3. SKILL EXECUTION: Claude follows SKILL.md instructions
   └── Runs: byterover query "authentication patterns"
   └── Returns results to user
```

**One-time setup required:**
```bash
# 1. Install CLI globally (so skills can call it)
npm install -g .

# 2. Skills already exist in .claude/skills/ from this project

# 3. Restart Claude Code (to detect new skills)
```

**That's it!** No registration, no config files, no server.

### Q4: How does the demo script work?

The demo script (`demo.sh`) demonstrates the complete workflow:

```
┌────────────────────────────────────────────────────────────┐
│  ./demo.sh                                                 │
├────────────────────────────────────────────────────────────┤
│  Step 0: Check prerequisites (byterover CLI installed)    │
│  Step 1: Initialize context tree (~/.byterover/tree)      │
│  Step 2: Populate 4 sample contexts:                      │
│          • auth/jwt-validation                            │
│          • auth/oauth-google                              │
│          • api/rate-limiting                              │
│          • database/connection-pooling                    │
│  Step 3: Demo CLI commands (list, list auth)              │
│  Step 4: Demo natural language query                      │
│  Step 5: Demo agent mode                                  │
│  Step 6: Show usage statistics                            │
│  Step 7: Instructions for Claude Code Skills testing      │
│  Step 8: Instructions for Cursor MCP integration          │
└────────────────────────────────────────────────────────────┘
```

**Usage:**
```bash
# After implementation is complete:
chmod +x demo.sh
./demo.sh
```

---

## Part 5: Success Criteria (92% Confidence)

### Must Have (Non-negotiable)
- [ ] Context tree with domain/topic hierarchy (JSON storage)
- [ ] In-process MCP server using `createSdkMcpServer()`
- [ ] CLI with curate, query, list, agent commands
- [ ] Agent using SDK's `query()` function
- [ ] At least 3 working Claude Code skills with SKILL.md
- [ ] Demo with pre-populated contexts

### Should Have (Differentiators)
- [ ] All 5 skills with progressive disclosure (linked files)
- [ ] Executable scripts in skills (Python helpers)
- [ ] Subagent definitions for specialized search
- [ ] PostToolUse hooks for usage tracking
- [ ] Unit tests for core logic

### Nice to Have (If Time Permits)
- [ ] Session persistence across CLI invocations
- [ ] Tree visualization (ASCII art)
- [ ] ROI calculation script
- [ ] Video demo recording
- [ ] Related contexts suggestions

---

## Part 6: Risk Mitigation

| Risk | Mitigation |
|------|------------|
| MCP SDK complexity | Start with minimal tools, expand incrementally |
| Claude API rate limits | Implement fallback keyword search |
| Scope creep | Strict phase boundaries, MVP focus |
| Integration issues | Test Cursor/Claude Code integration early (Day 7) |
| Demo failures | Pre-record backup demo, have manual fallback |

---

## Part 7: Confidence Breakdown

| Component | Confidence | Reasoning |
|-----------|------------|-----------|
| Core TypeScript architecture | 95% | Well-documented patterns, clear requirements |
| CLI implementation | 95% | Commander.js is battle-tested |
| MCP Server | 85% | SDK available but less documentation |
| Agentic Search | 90% | Claude SDK tool_use is mature |
| Claude Code Skills | 85% | Clear docs, but auto-discovery timing varies |
| Demo scenarios | 95% | Fully controlled environment |

**Overall Confidence: 90%**

---

## Next Steps (Awaiting Approval)

1. **Approve this plan** - Confirm architecture and skill definitions
2. **Create project scaffolding** - package.json, tsconfig, folders
3. **Implement Phase 1** - Core foundation
4. **Iterate through phases** - Daily check-ins recommended

---

## Appendix: Skill SKILL.md Templates (Following Progressive Disclosure)

### byterover-capture/SKILL.md
```yaml
---
name: byterover-capture
description: Capture code snippets, patterns, and context from the current conversation and store them in the Byterover context tree. Use when the user says "save this", "remember this pattern", "capture this context", or wants to preserve knowledge for later reuse.
allowed-tools: Read, Write, Bash
---

# Byterover Capture

Capture and store valuable context for future retrieval.

## Quick Start

```bash
byterover curate <domain> <topic> --content "<content>" [--tags tag1,tag2]
```

## Instructions

1. Identify the content to capture (code, explanation, pattern)
2. Determine appropriate domain (e.g., auth, api, database)
3. Generate a descriptive topic name (kebab-case)
4. Extract or ask for relevant tags
5. Run the CLI command above
6. Confirm successful capture to user

For more examples, see [examples.md](examples.md).
```

### byterover-capture/examples.md (Level 3 - Loaded on demand)
```markdown
# Capture Examples

## Code Pattern
User: "Save this JWT validation pattern"
```bash
byterover curate auth jwt-validation --content "..." --tags security,tokens
```

## Design Decision
User: "Remember why we chose Redis for caching"
```bash
byterover curate architecture caching-decision --content "..." --tags redis,decisions
```

## Error Handling
User: "Save this error handling approach"
```bash
byterover curate api error-handling --content "..." --tags errors,best-practices
```
```

### byterover-query/SKILL.md
```yaml
---
name: byterover-query
description: Search and retrieve relevant contexts from the Byterover context tree using natural language queries. Use when the user asks "how did we implement", "what's our pattern for", "find context about", or needs project-specific knowledge.
allowed-tools: Read, Grep, Glob, Bash
---

# Byterover Query

Find and retrieve relevant context using intelligent search.

## Quick Start

```bash
byterover query "<natural language query>" [--domain <domain>] [--limit <n>]
```

## Instructions

1. Understand the user's information need
2. Formulate a natural language query
3. Run the CLI command above
4. Present results with relevance context
5. Offer to retrieve full content if needed

For advanced query patterns, see [advanced-queries.md](advanced-queries.md).
```

### byterover-stats/SKILL.md (With Executable Script)
```yaml
---
name: byterover-stats
description: Display usage statistics, analytics, and ROI metrics for the Byterover context tree. Use when the user asks "how much time saved", "context statistics", "usage metrics", or wants to see the value of their context library.
allowed-tools: Read, Bash
---

# Byterover Stats

Show analytics and ROI metrics for your context library.

## Quick Start

```bash
byterover stats [--format json|table]
```

## Metrics Displayed

- Total contexts captured
- Contexts by domain
- Most frequently retrieved contexts
- Estimated time saved (based on usage count × avg retrieval time)

## Advanced ROI Calculation

For detailed ROI analysis, run the Python script:

```bash
python .claude/skills/byterover-stats/scripts/calculate-roi.py
```
```

### byterover-stats/scripts/calculate-roi.py (Executable Script)
```python
#!/usr/bin/env python3
"""
Calculate ROI metrics for Byterover context tree.
Claude can execute this script to provide detailed analytics.
"""
import json
import os
from pathlib import Path

TREE_PATH = Path.home() / ".byterover" / "tree"
AVG_RETRIEVAL_MINUTES_SAVED = 15  # Estimated minutes saved per retrieval

def calculate_roi():
    total_contexts = 0
    total_usage = 0
    domains = {}

    if not TREE_PATH.exists():
        print("No context tree found at ~/.byterover/tree")
        return

    for domain_dir in TREE_PATH.iterdir():
        if domain_dir.is_dir() and not domain_dir.name.startswith('_'):
            domain_name = domain_dir.name
            domains[domain_name] = {"contexts": 0, "usage": 0}

            for context_file in domain_dir.glob("*.json"):
                with open(context_file) as f:
                    data = json.load(f)
                    total_contexts += 1
                    usage = data.get("metadata", {}).get("usageCount", 0)
                    total_usage += usage
                    domains[domain_name]["contexts"] += 1
                    domains[domain_name]["usage"] += usage

    hours_saved = (total_usage * AVG_RETRIEVAL_MINUTES_SAVED) / 60

    print(f"=== Byterover ROI Report ===")
    print(f"Total Contexts: {total_contexts}")
    print(f"Total Retrievals: {total_usage}")
    print(f"Estimated Hours Saved: {hours_saved:.1f}")
    print(f"\n--- By Domain ---")
    for domain, stats in sorted(domains.items(), key=lambda x: x[1]["usage"], reverse=True):
        print(f"  {domain}: {stats['contexts']} contexts, {stats['usage']} retrievals")

if __name__ == "__main__":
    calculate_roi()
```

---

## Key Changes from Original Plan

| Aspect | Original Plan | Updated Plan |
|--------|--------------|--------------|
| SDK | `@anthropic-ai/sdk` (raw) | `@anthropic-ai/claude-agent-sdk` |
| MCP Server | Stdio transport | In-process `createSdkMcpServer()` |
| Agent Loop | Manual implementation | Built-in `query()` |
| Tool Execution | Implement from scratch | Built-in Read, Edit, Bash, etc. |
| Timeline | 8 weeks | 12 days |
| Skills | Basic SKILL.md | Progressive disclosure + scripts |

---

**Plan Created**: December 24, 2024
**Plan Updated**: December 24, 2024 (v2 - Agent SDK approach)
**Confidence Level**: 92%
**Ready for Implementation**: Awaiting user approval
