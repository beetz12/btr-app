Question 1:
Given that Byterover aims to help developers capture and reuse the context they need while programming, what are the possible intentions or use cases developers might have when using Byterover?
Additionally, what would an ideal integration of Byterover into the development workflow look like to minimize friction and make it feel natural within the developer's existing tools and processes?

## Answer:

When I think about what developers really need from a tool like Byterover, it comes down to solving the fundamental problem of context loss that happens constantly when working with AI assistants. Let me walk through the key scenarios where this becomes critical.

The most immediate pain point is what I call "cross-session knowledge retention." Every time you start a new conversation with an AI assistant, you're essentially starting from scratch. The AI asks the same questions about your architecture, your preferences, your constraints. It's like having a colleague with amnesia who needs to be re-onboarded every single day. With Byterover, that context accumulates and persists, so there are no more "cold starts."

This naturally extends to team scenarios. When a new developer joins a project, or when you're working with a new AI agent, the onboarding process is usually manual and tedious. But if knowledge is being captured organically during actual work—decisions made, patterns established, problems solved—then getting up to speed becomes a matter of querying the context tree rather than reading through endless documentation that's probably outdated anyway.

Then there's pattern recognition and reuse. In any mature codebase, you establish certain ways of doing things. "How did we implement authentication?" "What's our pattern for handling errors?" These shouldn't require diving through multiple files or searching commit history. Once a pattern is captured, it should be instantly retrievable and reusable across the entire project.

Debugging is another huge use case. How many times have you encountered a bug and thought, "I feel like we've seen something similar before"? Usually, the solution is buried somewhere in commit history or in someone's memory. With proper context capture, that solution is preserved and immediately accessible. The historical context of how you've solved similar problems becomes a living asset.

One aspect I find particularly valuable is capturing architectural decisions as a natural byproduct of work. Traditional ADRs—Architecture Decision Records—are great in theory, but in practice, they're often an afterthought. Nobody wants to context-switch out of implementation mode to write formal documentation. But if those decisions are captured naturally during the actual implementation discussions with your AI assistant, you get the benefits of ADRs without the overhead.

There's also the cross-project value. Patterns from one project can inform another. If you've solved a tricky caching problem in one repository, that knowledge should be portable. The idea of `btr pull` and `btr push` for context sharing across repositories is powerful—it turns your entire body of work into a knowledge base that compounds over time.

And perhaps most importantly, there's learning from mistakes automatically. When you discover that a particular approach doesn't work—"Don't use approach X because it causes Y problem"—that lesson gets captured when you encounter it, not lost to time. It prevents repeat mistakes across sessions, across team members, even across projects.

Now, regarding the ideal integration—this is where I have some strong opinions based on real frustration with my current workflow. Currently, I use a prompt like this: "Please find the appropriate claude code skill in '/Users/dave/Work/concierge-ai/.claude/skills' or create a new skill following our existing skill patterns to include the insights and discovery we just gained—to ensure that future agents will be able to quickly and properly diagnose and fix this issue." I use this to log lessons learned in a Claude Code skill each time I figure out a hard problem, so that Claude Code will automatically use the right technique next time. But honestly, it's cumbersome. I have to remember to do it, I have to context-switch to think about documentation, and I have to craft that prompt carefully each time.

What would be transformative is if Byterover could automatically detect when I've figured out a hard problem and proactively prompt me: "It looks like you just solved something non-trivial—would you like to capture this for future reference?" Just that simple detection and suggestion would remove so much friction.

But what's even more powerful—and this is the real game-changer for me—is if this context translated across different AI assistants. Lately, I've been using Windsurf extensively, and it's genuinely superior for certain tasks. But here's the problem: Claude Code Skills aren't available in Windsurf. So I find myself staying in Claude Code even when another tool would be better, simply because I don't want to lose access to all that accumulated context and those patterns I've captured. If Byterover could make my context auto-save and accumulate across tools—across Claude Code, Cursor, Windsurf, whatever—that would fundamentally change how I work. I could use the best tool for each job without sacrificing the continuity of my knowledge base.

This brings me to what I think is the core insight about integration: context capture should be agent-mediated, not user-driven. What I mean by that is the AI agent should analyze our conversations and suggest what's worth capturing. As a developer, I should never have to think, "I should document this." That's mode-switching, and mode-switching kills flow.

There are a few principles that follow from this insight. First, capture should be agent-driven. The AI analyzes what's happening and proactively suggests captures. Second, there should be zero mode-switching—developers never leave their workflow to "document." Context capture happens as a natural byproduct of getting work done. Third, I'd advocate for a CLI-first approach with progressive disclosure. Commands should be discoverable via `--help` rather than being preloaded into the AI's context, which helps minimize token usage and keeps things efficient. And finally, the integration should be platform-appropriate. Different AI assistants have different capabilities—Claude Code has skills, Cursor has rules files, others have MCP—so Byterover should use the best integration mechanism each platform supports rather than forcing a one-size-fits-all approach.

The ideal workflow looks like this: I'm working with my AI assistant, we solve a problem together, and the AI says, "Should I capture this pattern for future use?" I say yes or provide a quick note, and it's done. No separate documentation step, no manual organization, no context switching. The knowledge accumulates invisibly in the background, and when I need it later—whether in the same project, a different project, or even a different AI assistant—it's there, instantly retrievable and immediately useful.

---

Question 2:
Given that Byterover is currently implemented as a Command Line Interface (CLI), what technical solutions could enable the Byterover agent to communicate seamlessly with target coding agents such as Cursor or Claude Code?
How can this integration be designed to minimize friction for developers, ensuring that Byterover feels like a natural extension of their existing coding environment rather than an additional tool to manage?

## Answer:

The key technical challenge we discovered early is that **MCP servers are fundamentally passive**. They can't see user prompts, can't intercept conversations, and can't proactively trigger actions. They only respond when an AI assistant explicitly calls one of their tools. This was a crucial discovery because it meant we couldn't rely on MCP alone to achieve the "agent-mediated" capture behavior we wanted.

So we built a multi-integration architecture that uses different technical approaches depending on what each platform supports. Think of it as progressive enhancement - giving developers the best possible experience on their chosen platform.

### The Three Integration Methods

**For Claude Code, we implemented two integration mechanisms: Agent Skills for explicit invocation and Stop Hooks for proactive capture.**

**Skills** are special capabilities defined in `.claude/skills/` directories that Claude Code automatically discovers. They provide explicit commands like `btr-query`, `btr-curate`, `btr-list`, and `btr-stats` that users or Claude can invoke directly. Skills call CLI commands internally, so there's no MCP overhead in Claude Code's context window.

**Stop Hooks** are the mechanism that enables proactive, agent-mediated capture. Unlike phrase-detection (which would be brittle and unreliable), Stop hooks are event-driven - they fire automatically after Claude finishes responding. When a hook fires, an LLM evaluates whether the completed work represents something worth capturing (a solved bug, established pattern, architecture decision, etc.).

Here's how proactive capture actually works:

```
Stop Hook Flow:
  Claude finishes implementing solution
  ↓
  Stop hook fires (event-driven, reliable)
  ↓
  LLM evaluates: "Was this capture-worthy work?"
  ↓
  If yes → Claude offers: "Should I save this pattern?"
  ↓
  User confirms → Context captured
```

When triggered, Claude might say something like: "Great! The JWT refresh token rotation pattern we implemented could be valuable for future auth work. Should I save this to Byterover? I'd capture the rotation logic, error handling, and token invalidation under auth/jwt-refresh-rotation."

The `btr setup --auto` command installs these hooks to `.claude/settings.json` automatically.

**For Cursor, we use the MCP server** (`btr serve`) combined with a `.cursorrules` file. Cursor reads `.cursorrules` automatically at the start of every conversation, so we use it to establish a protocol: "Before starting tasks, query for relevant context. After completing work, suggest capturing valuable patterns." Then the MCP tools provide the actual functionality.

The MCP server exposes six tools: `query_context`, `curate_context`, `list_contexts`, `get_context`, `delete_context`, and `get_stats`. We made the tool descriptions persuasive to encourage usage. For example, `query_context` says: "IMPORTANT: Call this tool at the START of every coding task. Retrieves project-specific context that dramatically improves response quality. Skipping this often leads to solutions that don't match project conventions."

**For any other MCP-compatible platform** (Claude Desktop, Continue.dev, Cody, Windsurf), they get the same MCP server. The tool descriptions are enhanced to be as persuasive as possible, but without `.cursorrules` support, it's less proactive than Cursor.

### Frictionless Setup

The critical insight is that multi-platform integration sounds complex, but we made it trivial with `btr setup`. This single command auto-detects installed platforms and configures everything:

```bash
$ btr setup
```

It detects Cursor and Claude Desktop by checking for their config directories, then automatically:
- Configures the MCP server in `~/.cursor/mcp.json` for Cursor
- Configures the MCP server in `claude_desktop_config.json` for Claude Desktop
- Installs the five Skills to `.claude/skills/` in the current project
- Shows the user exactly what it changed

You can run `--dry-run` to preview changes, or `--auto` for non-interactive setup in CI environments.

### Shared Data Architecture

Here's what makes this powerful: **all three integration methods share the same data**. The context tree lives in `~/.btr/tree/`, and whether you run `btr query "auth patterns"` from the terminal, use the `query_context` MCP tool in Cursor, or trigger the `btr-query` skill in Claude Code, you're searching the exact same knowledge base.

This means a pattern you captured in Claude Code is immediately available when you switch to Cursor. Context is portable across tools, which is what I was missing when I wrote in the Q1 answer about wanting my Claude Code skills to work in other tools.

We also have a terminal agent (`btr agent`) that runs AI directly from the command line using the Anthropic SDK with in-process MCP tools. It supports single-query mode (`btr agent "What patterns do we have?"`) or an interactive REPL (`btr agent -i`). This is useful for quick context queries without opening an IDE.

### Why This Design Works

The multi-integration approach might seem like we're building different things for different platforms, but it's actually the opposite. We built one core system - the context tree - and then created the thinnest possible integration layer for each platform's capabilities. Claude Code gets proactive Skills because it supports them. Cursor gets MCP plus `.cursorrules` because that's what it supports. The MCP server works with both because they're both MCP-compatible.

The result is that Byterover feels native to each environment. In Claude Code, it's a skill that proactively suggests captures. In Cursor, it's an MCP tool guided by rules. But underneath, it's all the same knowledge base, searchable from anywhere.

And critically, `btr setup` means developers don't configure anything manually. They run one command, and suddenly their AI assistants are context-aware across sessions and across tools. That's the zero-friction integration we were aiming for.

### Reflection on ByteRover 3.0

After completing this implementation, ByteRover 3.0 was released with a pure CLI approach—agents call bash commands directly (`brv query`, `brv curate`) rather than using MCP servers. This represents an elegant architectural decision worth analyzing in depth.

#### Why ByteRover Moved Away from MCP

ByteRover 3.0 abandoned MCP because **MCP schemas bloat context windows significantly**. With multiple MCP servers configured, tool descriptions can consume 26%+ of the available context window before any actual work begins. Their solution: any agent with Bash can call `brv query`, `brv curate`. No MCP overhead, no schema bloat, universal compatibility.

This is elegant for **reactive retrieval**—when a user knows they need context and explicitly asks for it.

#### BTR as a Strict Superset

Our BTR implementation provides full CLI compatibility **plus** enhanced capabilities:

- `btr query` works exactly like `brv query`—identical arguments, identical behavior
- `btr curate` works exactly like `brv curate`—any bash-capable agent can use it
- **BUT** we add proactive capture via Claude Code Skills that pure CLI cannot achieve

This means BTR supports the ByteRover 3.0 model completely. Any workflow that works with `brv` works identically with `btr`.

#### The Killer Feature: Proactive vs Reactive Capture

Here's the fundamental architectural difference:

```
Pure CLI (ByteRover 3.0 approach):
  User finishes solving problem
  User must REMEMBER to run `brv curate`
  User must decide what to capture and how to tag it
  → Reactive, user-driven, relies on user discipline

BTR with Stop Hooks:
  User finishes solving problem
  Claude completes its response
  Stop hook fires automatically (event-driven)
  LLM evaluates: "Was this capture-worthy work?"
  If yes → Claude OFFERS: "Should I capture this pattern?"
  User says "yes" → Done
  → Agent-mediated, proactive, friction approaches zero
```

**This proactive behavior is impossible with pure CLI.** There is no mechanism for a bash command to instruct an AI to monitor conversation flow and proactively offer something. The CLI can only respond when called—it cannot initiate.

**Why Stop Hooks over phrase-detection?** Earlier designs considered detecting phrases like "That works!" or "Perfect!" to trigger capture suggestions. This approach is fundamentally brittle—users express satisfaction in countless ways, and false positives/negatives are inevitable. Stop hooks are event-driven and concrete: they fire after Claude finishes responding, then an LLM evaluates whether the completed work merits capture. This is reliable because it evaluates the actual work done, not user sentiment.

#### Technical Comparison

| Capability | ByteRover 3.0 (CLI Only) | BTR (CLI + MCP + Hooks) |
|------------|---------------------------|--------------------------|
| Basic query/curate | ✓ | ✓ |
| Universal agent compatibility | ✓ (any bash agent) | ✓ (any bash agent) |
| Setup complexity | Very simple | Simple (`btr setup --auto`) |
| Context window overhead | None | Minimal (MCP optional) |
| **Proactive capture** | **Impossible** | **✓ Stop hooks enable this** |
| Tool discovery | Agent must know commands | MCP tools auto-appear |
| Type safety/validation | None | Zod schemas (MCP) |
| Platform optimization | No | Yes (Skills, Hooks, .cursorrules) |

#### Why This Matters

The difference between reactive and proactive capture has profound implications:

**Reactive (CLI-only):** Success depends on user discipline. Users must remember to capture, recognize what's worth capturing, and context-switch from implementation to documentation. In practice, most valuable patterns are never captured because the moment passes.

**Proactive (Hook-enabled):** Success is automatic. Stop hooks fire after Claude finishes work, an LLM evaluates whether the work is capture-worthy, and if so, suggests capture. Users stay in flow. Capture happens as a natural byproduct of work. This is event-driven (concrete, reliable) rather than phrase-matching (brittle, unreliable).

This is why I advocated in Question 1 for "agent-mediated, not user-driven" capture. Pure CLI, however elegant, leaves the burden on users. Stop hooks shift that burden to the AI where it belongs.

#### Interview Talking Points

1. **"ByteRover 3.0's pure CLI is elegant but inherently reactive."** Users must remember to save patterns. In practice, most valuable patterns are lost.

2. **"BTR adds proactive capture via Stop hooks—agent-mediated capture that pure CLI fundamentally cannot achieve."** Stop hooks fire after Claude finishes responding, an LLM evaluates the work, and if capture-worthy, Claude offers to save. This is event-driven (reliable) rather than phrase-detection (brittle). There's no mechanism for a bash command to initiate this.

3. **"We provide full CLI compatibility—`btr query` equals `brv query`—PLUS enhanced capabilities."** It's a strict superset, not a departure.

4. **"The brv/btr disambiguation we solved demonstrates understanding of AI tool discovery."** We added explicit "use `btr` NOT `brv`" instructions to Skills because AI agents use description matching. This consideration—how AI agents actually discover and select tools—is essential for building developer tools in the AI era.

---

Question 3:
Assume your proposed technical direction in Question 2 has been approved. Please proceed to implement a prototype that meets the following requirements:
1. Context Capture Agent
Implement an agent that captures contextual information from the user and stores it in a context tree. You can refer to our blog for more details about the context tree concept.
https://www.byterover.dev/blog
2. Command Line Interface (CLI)
Develop a CLI that allows users to run the agent directly from the terminal. The CLI should support connecting the agent to a target coding assistant such as Claude Code or Cursor.
3. Implementation and Submission
The implementation must be written in TypeScript. Once completed, please share your solution with us via a GitHub repository.

## Answer:

I built a fully functional context tree system in TypeScript that works as both a standalone CLI tool and an MCP-integrated assistant for Claude Code and Cursor. Let me walk you through what I implemented and the key architectural decisions I made.

### Core Architecture

The system is organized around a file-based context tree stored in `~/.btr/tree/`. Each context lives in a domain/topic hierarchy—authentication patterns go in `auth/jwt-flow.json`, API patterns in `api/rest-patterns.json`, and so on. I chose this approach because it keeps things human-readable while making it trivial to version control or sync across machines. There's no database dependency, which means zero setup friction.

The core has three main layers that work together:

**The Context Tree Core** lives in `src/core/context-tree.ts`. This is the heart of the system—a `ContextTree` class that handles all CRUD operations with a clean API. It supports adding and retrieving contexts, semantic search across all contexts, listing by domain, and tracking usage statistics. Each context includes metadata like tags, programming language, creation date, and access counts that we track automatically to improve search ranking over time.

**The AI Agent Layer** in `src/agent/byterover-agent.ts` is where things get interesting. The agent uses the Anthropic SDK directly and executes MCP tools in-process using `InProcessMcpTools`. I implemented two modes: `runByteroverAgent()` for single queries—perfect for quick lookups—and `runInteractiveAgent()` for REPL mode where you can have multi-turn conversations while building up context. The agent has full access to the context tree, so it can search, retrieve, and even curate new contexts based on what you discuss.

**The MCP Server** in `src/mcp/server.ts` exposes six tools that any MCP-compatible IDE can use: `query_context` for semantic search, `curate_context` for adding new contexts with AI-powered metadata extraction, `list_contexts` to browse the tree, `get_context` for retrieving specific entries, `delete_context` for removal, and `get_stats` for usage analytics. I spent extra time making the tool descriptions persuasive—they literally tell the AI assistant when to use them, which dramatically improves the capture rate in practice.

### CLI Commands

The CLI is designed to be intuitive. Here's what it looks like in practice:

```bash
# Initialize the context tree
btr init

# Add context with AI-powered metadata extraction
btr curate auth jwt-flow --content "Our JWT implementation..."

# Semantic search across all contexts
btr query "how do we handle authentication"

# Browse the tree structure
btr list              # All domains
btr list auth         # Topics in auth domain

# Get specific context
btr get auth jwt-flow

# Usage statistics
btr stats
```

But the real power is in the agent commands, which fulfill the requirement of running the agent directly from the terminal:

```bash
# Single query mode - AI-powered search with natural language
btr agent "how did we implement JWT refresh tokens?"

# Interactive REPL mode for multi-turn conversations
btr agent -i
> What authentication patterns do we have?
> Show me the JWT validation approach
> How does session management work?
> exit
```

And for IDE integration, we have the server and setup commands:

```bash
# Start MCP server (usually started automatically by IDE)
btr serve

# Auto-configure Cursor and Claude Desktop
btr setup
btr setup --auto      # Non-interactive for scripting
btr setup --dry-run   # Preview changes first
```

### IDE Integration

Rather than forcing users to manually edit JSON config files, I built automatic setup that handles everything. The `btr setup` command detects which IDEs are installed and configures them appropriately.

For Claude Code, I created five skills in `.claude/skills/`: `btr-capture` for explicit capture invocation, `btr-query` for natural language search, `btr-curate` for AI-powered metadata extraction, `btr-list` to browse contexts, and `btr-stats` for analytics. Additionally, `btr setup --auto` installs Stop hooks to `.claude/settings.json` that enable proactive capture - these hooks fire after Claude finishes responding and use LLM evaluation to determine if the completed work is capture-worthy. This event-driven approach is more reliable than phrase-detection and delivers the agent-mediated capture I described in my earlier answers.

For Cursor, there's a `.cursorrules` file that implements a context protocol guiding when to search for context and when to suggest saving. Combined with the MCP server, this gives Cursor users a similar experience.

### AI-Powered Curation

One feature I'm particularly proud of is how the `curate` command works. Instead of manually tagging and categorizing contexts, you provide content and Claude automatically extracts relevant tags, programming language, framework names, and categories. This happens seamlessly and makes building the context tree almost effortless—exactly the kind of friction reduction I was advocating for in my earlier answers.

### Test Coverage

I wrote 122 tests across three test files covering the core context tree operations, CLI command integration, MCP tool execution, and edge cases. All tests pass, which gives me confidence the system works reliably.

### Repository Structure

The GitHub repository is organized like this:

```
byterover-app/
├── src/
│   ├── core/           # Context tree implementation
│   ├── agent/          # AI agent with Anthropic SDK
│   ├── mcp/            # MCP server and tools
│   └── cli/            # CLI commands (init, curate, query, agent, setup, etc.)
├── .claude/
│   └── skills/         # Claude Code skills (5 files)
├── .cursorrules        # Cursor integration protocol
├── tests/              # 122 passing tests
├── docs/
│   └── INTEGRATION_GUIDE.md
└── package.json
```

### Why These Architectural Choices

I made several deliberate decisions that I think align well with what Byterover is trying to achieve:

File-based storage means no database dependency—the context tree is just JSON files that are easy to backup, sync, or version control. MCP-native design means it works with any MCP-compatible IDE, not locked to one vendor. The AI-first approach uses Claude for metadata extraction and intelligent querying, not just dumb storage. The CLI plus server architecture means it works equally well from the terminal or integrated into coding assistants. And the proactive capture design with Skills and enhanced tool descriptions means context gets captured as a natural byproduct of work, not as a separate documentation task.

One additional consideration worth noting: while ByteRover 3.0's production release optimized to pure CLI (agents calling bash commands directly), our CLI commands provide this exact capability. The `btr query` and `btr curate` commands work identically to their `brv` equivalents—any agent that can shell out can use them. The Skills and MCP layers are additive enhancements for platforms that support them, not replacements for CLI access.

The result is a system that feels natural to use. It captures context as you work, finds it when you need it, and the knowledge compounds over time. This prototype demonstrates the complete technical vision from my Question 2 answer, with real code that developers can install and use immediately.

### Summary

This prototype demonstrates a complete context intelligence system that:

1. **Satisfies all assignment requirements** - Context capture agent, CLI, TypeScript, IDE integration
2. **CLI-compatible with ByteRover 3.0** - `btr query` = `brv query`, identical interface
3. **A strict superset** - Everything ByteRover 3.0 can do, plus enhanced capabilities
4. **Proactive capture via Stop hooks** - Event-driven, agent-mediated capture (the key differentiator that pure CLI cannot achieve)
5. **Structured MCP tools** - For platforms that benefit from schema validation and tool discovery
6. **Production-ready** - 122 passing tests validating the implementation

**The core insight:** ByteRover 3.0 optimized for simplicity by removing MCP. We preserve that simplicity (our CLI works identically) while **layering** proactive capabilities for platforms that support them. It's additive enhancement, not alternative architecture.

---

## Realistic Workflow Example: Complete BTR Usage Scenario

Let me walk you through a realistic, end-to-end example showing how BTR delivers tangible value in a real development workflow. This demonstrates the complete capture-verify-reuse cycle with actual code and natural conversation flow.

### Session 1: Initial Implementation - Building Rate Limiting

**Context:** Sarah is a senior developer working on a Node.js/TypeScript API. Her team needs to add rate limiting to prevent abuse of their public endpoints.

#### Step 1: Developer Works with Claude Code

Sarah opens Claude Code and starts a new session:

**Sarah's Prompt:**
```
I need to implement rate limiting for our API endpoints. We're using Express
and TypeScript. The requirements are:
- 100 requests per 15 minutes per IP address
- Different limits for authenticated vs unauthenticated users
- Should return 429 with Retry-After header when exceeded
- Store rate limit data in Redis for horizontal scaling
```

**Claude Code responds and implements:**

```typescript
// src/middleware/rate-limiter.ts
import { Request, Response, NextFunction } from 'express';
import { Redis } from 'ioredis';

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

class RateLimiter {
  private redis: Redis;

  constructor(redisClient: Redis) {
    this.redis = redisClient;
  }

  createLimiter(config: RateLimitConfig) {
    return async (req: Request, res: Response, next: NextFunction) => {
      const identifier = this.getIdentifier(req);
      const key = `${config.keyPrefix}:${identifier}`;

      try {
        // Use Redis INCR for atomic counter increment
        const requests = await this.redis.incr(key);

        // Set expiry on first request in window
        if (requests === 1) {
          await this.redis.pexpire(key, config.windowMs);
        }

        // Get TTL for Retry-After header calculation
        const ttl = await this.redis.pttl(key);

        // Set rate limit headers
        res.setHeader('X-RateLimit-Limit', config.maxRequests);
        res.setHeader('X-RateLimit-Remaining',
          Math.max(0, config.maxRequests - requests));
        res.setHeader('X-RateLimit-Reset',
          new Date(Date.now() + ttl).toISOString());

        if (requests > config.maxRequests) {
          res.setHeader('Retry-After', Math.ceil(ttl / 1000));
          return res.status(429).json({
            error: 'Too many requests',
            message: 'Rate limit exceeded. Please try again later.',
            retryAfter: Math.ceil(ttl / 1000)
          });
        }

        next();
      } catch (error) {
        // Fail open - don't block requests if Redis is down
        console.error('Rate limiter error:', error);
        next();
      }
    };
  }

  private getIdentifier(req: Request): string {
    // Use user ID for authenticated requests, IP for anonymous
    if (req.user?.id) {
      return `user:${req.user.id}`;
    }

    // Handle proxy headers for real IP
    const forwarded = req.headers['x-forwarded-for'];
    const ip = forwarded
      ? (forwarded as string).split(',')[0].trim()
      : req.socket.remoteAddress;

    return `ip:${ip}`;
  }
}

// Export configured rate limiters
const redis = new Redis(process.env.REDIS_URL);
const limiter = new RateLimiter(redis);

export const publicApiLimiter = limiter.createLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100,
  keyPrefix: 'ratelimit:public'
});

export const authenticatedApiLimiter = limiter.createLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 1000, // Higher limit for authenticated users
  keyPrefix: 'ratelimit:authenticated'
});
```

```typescript
// src/routes/api.ts - Usage example
import express from 'express';
import { publicApiLimiter, authenticatedApiLimiter } from '../middleware/rate-limiter';
import { authMiddleware } from '../middleware/auth';

const router = express.Router();

// Public endpoints - strict limits
router.get('/public/data', publicApiLimiter, (req, res) => {
  res.json({ data: 'public data' });
});

// Authenticated endpoints - generous limits
router.get('/user/profile',
  authMiddleware,
  authenticatedApiLimiter,
  (req, res) => {
    res.json({ profile: req.user });
  }
);

export default router;
```

**Sarah tests it:**
```bash
# Test the rate limiter
curl -i http://localhost:3000/api/public/data

HTTP/1.1 200 OK
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 2025-12-27T15:45:00.000Z
```

**Sarah:** "The Redis-based approach will scale horizontally. Let me test a few edge cases..."

*Sarah runs additional tests, confirms the implementation is solid.*

#### Step 2: Automatic Capture Trigger (The Magic Moment)

After Claude finishes its response confirming the implementation works, **the Stop hook fires automatically**. This is event-driven - no phrase detection needed.

**Behind the scenes:**
```
Stop Hook Flow:
  Claude's response completes
  ↓
  Stop hook fires (configured via `btr setup --auto`)
  ↓
  LLM evaluates the completed work:
    - Was a non-trivial problem solved?
    - Was a reusable pattern established?
    - Was an architectural decision made?
  ↓
  Evaluation result: "Yes - rate limiting pattern worth capturing"
  ↓
  Claude offers to save
```

**Claude Code (proactively, triggered by Stop hook evaluation):**
```
I notice we established several valuable patterns in this rate limiting work:

✓ Redis-based rate limiting using atomic INCR operations
✓ Fail-open error handling (don't block traffic if Redis fails)
✓ Smart identifier selection (user ID vs IP address)
✓ Proper rate limit headers (X-RateLimit-* and Retry-After)
✓ Different tiers for authenticated vs anonymous users

This would be valuable to save for future API endpoints. Should I capture this
pattern to Byterover under "api/rate-limiting"?

This will help ensure consistency when we add rate limiting to other endpoints.
```

**Sarah:** "Yes, save it."

**Claude Code executes the btr-curate skill:**
```typescript
// Claude internally runs this command via the skill
$ btr curate api rate-limiting --content "Redis-based rate limiting
implementation using atomic INCR operations for distributed systems..."
```

**Claude Code confirms:**
```
✓ Saved to Byterover context tree
  Domain: api
  Topic: rate-limiting
  Tags: redis, express, middleware, distributed-systems, rate-limiting
  Language: TypeScript

This pattern is now available for future sessions and will be automatically
retrieved when working on related API middleware tasks.
```

### Session 2: Verification - Checking What Was Saved

Later that day, Sarah wants to verify the pattern was captured correctly. She opens her terminal:

```bash
$ btr list
```

**Output:**
```
Byterover Context Tree
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Domains (3):

📁 api (4 topics)
   ├─ rate-limiting
   ├─ error-handling
   ├─ request-validation
   └─ response-formatting

📁 auth (2 topics)
   ├─ jwt-refresh-rotation
   └─ session-management

📁 database (1 topic)
   └─ transaction-patterns

Total: 7 contexts across 3 domains
```

**Sarah wants more details:**
```bash
$ btr agent "What rate limiting patterns do we have?"
```

**Output:**
```
🤖 Byterover Agent

Analyzing context tree...

I found one comprehensive rate limiting pattern:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Pattern: api/rate-limiting
Created: 2025-12-27
Language: TypeScript
Framework: Express.js
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Overview:
Redis-based rate limiting using atomic INCR operations for horizontally
scalable API protection. Supports different limits for authenticated vs
unauthenticated users.

Key Implementation Details:

1. Redis Atomic Operations
   - Uses INCR for thread-safe counter increments
   - PEXPIRE sets TTL on first request in window
   - No race conditions even with multiple servers

2. Intelligent Identifier Strategy
   - Authenticated: Uses user.id for accurate per-user tracking
   - Anonymous: Uses IP address with proxy header support
   - Handles X-Forwarded-For for load balancer scenarios

3. Fail-Open Error Handling
   - If Redis is unavailable, requests proceed normally
   - Logs errors but doesn't block traffic
   - Critical for maintaining uptime during Redis outages

4. Standard Rate Limit Headers
   - X-RateLimit-Limit: Maximum requests allowed
   - X-RateLimit-Remaining: Requests left in window
   - X-RateLimit-Reset: When the window resets (ISO timestamp)
   - Retry-After: Seconds until client can retry (on 429)

5. Configuration Pattern
   - Factory function creates configured middleware
   - Separate limiters for different endpoint tiers
   - Example: 100/15min public, 1000/15min authenticated

Code Example Available: Yes
Related Patterns: api/error-handling, api/middleware-patterns
Dependencies: ioredis, express

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

This pattern has been accessed 0 times since creation.
```

**Sarah:** "Perfect. Everything's captured correctly."

### Session 3: Future Reuse - The ROI Moment

**Two weeks later...** A different developer, Marcus, joins the team. He's tasked with adding rate limiting to the user registration endpoint, which is being hammered by bots.

Marcus opens Claude Code in a new session:

**Marcus's Prompt:**
```
Add rate limiting to the user registration endpoint. It's at POST /api/auth/register
and we're getting hit by bot traffic. Make it strict - maybe 5 attempts per hour?
```

#### The Automatic Context Retrieval (Invisible to Marcus)

Before Claude responds, it automatically queries BTR for relevant context:

```typescript
// Claude Code internally executes via MCP:
query_context({
  query: "rate limiting API endpoints registration authentication",
  limit: 3
})
```

**BTR returns the saved pattern** (all of this happens in milliseconds, transparently):

```json
{
  "results": [
    {
      "domain": "api",
      "topic": "rate-limiting",
      "relevanceScore": 0.94,
      "content": "...[full pattern details]...",
      "codeSnippets": ["...[the RateLimiter class]..."]
    }
  ]
}
```

#### Claude Code's Response (Informed by BTR Context)

**Claude Code:**
```
I'll add rate limiting to the registration endpoint using our established Redis-based
pattern. Since this is a registration endpoint vulnerable to bot attacks, I'll create
a very strict limiter (5 attempts per hour as you suggested).

This will use the same RateLimiter class we already have, which provides:
✓ Redis-based distributed rate limiting
✓ Fail-open error handling
✓ Proper rate limit headers
✓ IP-based identification (since users aren't authenticated yet)
```

**Implementation:**

```typescript
// src/middleware/rate-limiter.ts - Add new limiter configuration
export const registrationLimiter = limiter.createLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 5,
  keyPrefix: 'ratelimit:registration'
});
```

```typescript
// src/routes/auth.ts - Apply to registration endpoint
import express from 'express';
import { registrationLimiter } from '../middleware/rate-limiter';

const router = express.Router();

router.post('/register',
  registrationLimiter,  // ← Added strict rate limiting
  async (req, res) => {
    try {
      const { email, password } = req.body;

      // Registration logic...
      const user = await createUser(email, password);

      res.status(201).json({
        success: true,
        userId: user.id
      });
    } catch (error) {
      res.status(400).json({
        error: 'Registration failed',
        message: error.message
      });
    }
  }
);

export default router;
```

**Claude Code explains:**
```
✓ Applied strict rate limiting (5 requests/hour per IP)
✓ Using existing RateLimiter infrastructure - no new dependencies
✓ Consistent with team patterns:
  - Same Redis-based approach
  - Same fail-open error handling
  - Same standard rate limit headers
  - Same identifier strategy (IP-based for unauthenticated)

The rate limiter will:
- Block bot attacks automatically
- Return 429 with Retry-After header when exceeded
- Continue working even if Redis has issues (fail-open)
- Scale horizontally across multiple servers
```

#### The Value Delivered

**What Marcus DIDN'T have to do:**
- Research how to implement rate limiting ❌
- Choose between Redis, in-memory, or database approaches ❌
- Figure out atomic operation patterns ❌
- Design error handling strategy ❌
- Decide on header format and standards ❌
- Ask the team "How do we usually do this?" ❌

**What Marcus DID do:**
- Stated his requirement ✓
- Got a consistent, production-ready solution in 30 seconds ✓

**Time saved:** ~2-3 hours of research, implementation, and review

**Consistency maintained:** The solution matches Sarah's original pattern exactly - same Redis strategy, same error handling, same headers, same configuration approach.

### The Compound Value

Marcus tests the implementation:

```bash
# Test rate limiting
for i in {1..6}; do
  curl -i http://localhost:3000/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{"email":"test@example.com","password":"test123"}'
  echo "---"
done
```

**Responses:**
```
# Request 1-5: Success
HTTP/1.1 201 Created
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 4
X-RateLimit-Reset: 2025-12-27T16:00:00.000Z

# Request 6: Blocked
HTTP/1.1 429 Too Many Requests
X-RateLimit-Limit: 5
X-RateLimit-Remaining: 0
Retry-After: 3540

{
  "error": "Too many requests",
  "message": "Rate limit exceeded. Please try again later.",
  "retryAfter": 3540
}
```

**Marcus:** "That was fast. And it's already handling everything correctly."

Now here's where it compounds - Marcus just verified the pattern works in a new context. This increases the pattern's "confidence score" in BTR's tracking:

```bash
$ btr stats
```

**Output:**
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Byterover Usage Statistics
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Contexts: 7
Total Queries: 23
Contexts Retrieved: 12
Last Updated: 2025-12-27 14:30:22

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Most Used Patterns
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. api/rate-limiting (4 retrievals)
   ├─ Last used: 2 minutes ago
   ├─ Created: 14 days ago
   └─ Estimated time saved: 8-12 hours

2. api/error-handling (3 retrievals)
   ├─ Last used: 3 days ago
   ├─ Created: 21 days ago
   └─ Estimated time saved: 6-9 hours

3. auth/jwt-refresh-rotation (2 retrievals)
   ├─ Last used: 1 week ago
   ├─ Created: 28 days ago
   └─ Estimated time saved: 4-6 hours

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ROI Summary
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Estimated Time Saved: 18-27 hours
Average Time per Context: 2.6-3.9 hours
Context Reuse Rate: 171% (12 retrievals / 7 contexts)

Contexts are being reused an average of 1.7 times each,
demonstrating strong pattern consistency across the codebase.
```

### Cross-Project Value (The Ultimate ROI)

**Three months later...** Sarah starts a new project - a different microservice in the same company. She needs rate limiting again.

Because BTR context lives in `~/.btr/tree/` (user-level, not project-level), she can pull her patterns into the new project:

```bash
# In new project directory
cd ~/projects/notification-service

$ btr query "rate limiting patterns"
```

**BTR finds the pattern from the old project:**
```
Found 1 relevant context:

api/rate-limiting (from previous project)
- Redis-based distributed rate limiting
- Production-tested across 4 implementations
- Last used: 3 months ago in user-service
- Full implementation available
```

Sarah can now reuse the same battle-tested pattern across completely different projects. The knowledge compounds across her entire career, not just one codebase.

### Summary: The Complete Value Proposition

**Initial Investment:**
- Sarah spends 45 minutes implementing rate limiting (she was doing this anyway)
- Claude suggests capture, Sarah says "yes" (5 seconds)
- **Total overhead: 5 seconds**

**Return on Investment:**

1. **Immediate Reuse** (Marcus, 2 weeks later)
   - Time saved: 2-3 hours
   - Consistency: 100% (identical pattern)
   - Code quality: Production-ready immediately

2. **Continued Reuse** (Team, over 3 months)
   - 4 total implementations using the same pattern
   - Estimated total time saved: 8-12 hours
   - Zero bugs from inconsistent implementations

3. **Cross-Project Value** (Sarah, new project)
   - Pattern available immediately in new context
   - No "how did we do this before?" searching
   - Knowledge portable across entire career

**The Compounding Effect:**

Every time someone uses the pattern, it gets stronger:
- Usage statistics show which patterns are valuable
- Multiple implementations validate the approach
- Team consistency improves automatically
- New team members onboard faster
- Technical debt from "everyone does it differently" eliminated

This is how BTR turns individual problem-solving into organizational knowledge that compounds over time, with essentially zero friction.