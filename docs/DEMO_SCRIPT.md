# BTR Demo Video Script
## ByteRover Interview Assignment Presentation

**Total Runtime:** 4 minutes 20 seconds
**Format:** Screen recording with voiceover
**Audience:** ByteRover engineering team / hiring managers

---

## PRE-RECORDING CHECKLIST

Before recording, prepare your environment:

```bash
# 1. Clean slate - reset BTR for demo
rm -rf ~/.btr/tree/*

# 2. Initialize fresh
btr init

# 3. Pre-load example contexts for the retrieval demo
cat examples/rate-limiting-context.md | btr curate api rate-limiting --tags redis,express,middleware,distributed-systems --language typescript

cat examples/env-validation-context.md | btr curate config env-validation --tags typescript,zod,configuration

cat examples/api-response-context.md | btr curate api response-format --tags api,typescript,patterns

# 4. Verify setup
btr list

# 5. Set up Claude Code with fresh session (installs Skills + Stop hooks)
btr setup --auto
```

**Note:** `btr setup --auto` now automatically installs Stop hooks that enable proactive capture behavior.

---

## SECTION 1: OPENING HOOK
**[0:00 - 0:20] - 20 seconds**

### Visual
Screen shows a split: left side has a Claude Code conversation, right side shows frustration emoji or red X.

### Script

> "Every AI coding session starts from zero.
>
> You spend an hour solving a complex problem with Claude. Three weeks later, you're solving the exact same problem again—from scratch. Different session, different context, knowledge gone.
>
> What if your AI assistant could remember every pattern you establish?"

### Transition
Screen wipes to clean terminal.

---

## SECTION 2: SOLUTION INTRODUCTION
**[0:20 - 0:50] - 30 seconds**

### Visual
Terminal showing `btr --help` output briefly, then the architecture diagram from README.

### Script

> "This is BTR—a context intelligence CLI for AI-assisted development.
>
> BTR captures patterns as you work and makes them retrievable across any AI coding assistant—Claude Code, Cursor, or terminal.
>
> The key insight: context capture should be agent-mediated, not user-driven. The AI suggests what's worth saving. You just confirm."

### Commands to Show
```bash
btr --help
```

Show output briefly (1-2 seconds), then cut to architecture visual:

```
┌─────────────────────────────────────┐
│   Claude Code │ Cursor │ Terminal   │
│    (Skills)   │ (MCP)  │   (CLI)    │
└───────────────┴────────┴────────────┘
                    │
             ~/.btr/tree/
         (Shared Context Storage)
```

### Transition

> "Let me show you how this works in practice."

---

## SECTION 3: PROACTIVE CAPTURE DEMO
**[0:50 - 2:00] - 70 seconds**

### Visual
Claude Code IDE with fresh session.

### Part 3A: The Implementation [40 seconds]

### Script

> "I'm in Claude Code with BTR Skills and Stop hooks installed. Watch what happens after we solve a problem together."

### Type in Claude Code
```
Help me implement Redis-based rate limiting for our API.
Requirements:
- 100 requests per 15 minutes for public endpoints
- 1000 requests per 15 minutes for authenticated users
- Fail-open if Redis is unavailable
- Standard rate limit headers
```

### Script (while Claude responds)

> "Claude implements the solution—Redis atomic operations with INCR, fail-open error handling, smart identifier selection between user ID and IP address..."

*[Speed up the Claude response to 2x, showing code scrolling by]*

### Script

> "I test it quickly and confirm it works..."

### Type in Claude Code
```
Works great, thanks!
```

### Claude Response (implementation complete)
```
Done! I've added the Redis-based rate limiting middleware with:
- Atomic INCR operations for distributed limiting
- Fail-open error handling for high availability
- Smart user ID vs IP identification
- Standard rate limit headers
```

### Part 3B: The Magic Moment [30 seconds]

*[PAUSE 1 second - Stop hook fires after Claude finishes]*

### Claude's Proactive Response (show this appearing)
```
I implemented a Redis-based rate limiting pattern that could be valuable
for future API work. Would you like me to save this to BTR?

I'd capture under api/rate-limiting:
- Redis atomic INCR operations for distributed limiting
- Fail-open error handling strategy
- User ID vs IP-based identification logic
- Standard rate limit headers (X-RateLimit-Limit, Retry-After)
```

### Script

> "Notice: I didn't ask Claude to document this. The Stop hook fired after Claude finished the implementation, evaluated the session, and proactively offered to save the pattern.
>
> This is agent-mediated capture—the AI handles the cognitive overhead of deciding what's worth preserving."

### Type in Claude Code
```
Yes, save it
```

### Claude Response
```
✓ Saved to BTR: api/rate-limiting
  Tags: redis, express, middleware, distributed-systems
  Language: TypeScript

This pattern is now available in all future sessions.
```

---

## SECTION 4: VERIFICATION
**[2:00 - 2:30] - 30 seconds**

### Visual
Switch to terminal.

### Script

> "Let's verify what was captured."

### Commands
```bash
btr list
```

### Expected Output
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BTR Context Tree
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

api (2 topics)
├── rate-limiting
└── response-format

config (1 topic)
└── env-validation

Total: 3 contexts across 2 domains
```

### Script

> "The context tree organizes patterns by domain and topic. Now let's query it with natural language."

### Commands
```bash
btr agent "What rate limiting patterns do we have?"
```

### Expected Output (AI agent response)
```
Based on your context tree (api/rate-limiting):

Your rate limiting implementation uses:
• Redis-based with atomic INCR operations
• Fail-open error handling for high availability
• Smart identifier selection (user ID for authenticated, IP for anonymous)
• Standard headers: X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After

Configuration tiers:
• Public: 100 requests / 15 minutes
• Authenticated: 1000 requests / 15 minutes
```

### Script

> "The agent retrieves the full pattern—implementation details, design decisions, code examples—all ready to reuse."

---

## SECTION 5: CROSS-SESSION REUSE
**[2:30 - 3:15] - 45 seconds**

### Visual
New Claude Code session (show "New Session" indicator).

### Script

> "Now the real value. Two weeks later, different developer, new endpoint."

### Type in Claude Code
```
Add strict rate limiting to POST /api/auth/register
- 5 attempts per hour to block bot abuse
```

### Script (while Claude responds)

> "Watch how Claude automatically uses our established pattern..."

### Claude Response
```
I'll add registration rate limiting using our established Redis-based pattern.

Based on our existing implementation (api/rate-limiting):
✓ Same RateLimiter class
✓ IP-based identification (user not authenticated yet)
✓ Strict 5/hour limit as specified
✓ Same standard headers for client handling

[Shows generated code using identical pattern]
```

### Script

> "The developer didn't research anything. Claude automatically queried BTR, found the rate limiting pattern, and applied it.
>
> Result: 30 seconds instead of 3 hours. Perfect consistency with the original implementation."

### Visual
Show side-by-side comparison overlay:

```
Without BTR           With BTR
───────────          ─────────
2-3 hours research   30 seconds
Inconsistent impl    100% consistent
Code review issues   Production-ready
```

---

## SECTION 6: CROSS-PLATFORM ACCESS
**[3:15 - 3:45] - 30 seconds**

### Visual
Terminal showing setup and multi-platform access.

### Script

> "BTR's context lives in ~/.btr/tree/—user-level, not project-level. This enables cross-tool access."

### Commands
```bash
btr setup --auto
```

### Expected Output
```
✓ Detected Claude Code
✓ Installed 5 Skills to .claude/skills/
  - btr-capture (proactive context capture)
  - btr-query (natural language search)
  - btr-curate (add contexts with AI metadata)
  - btr-list (browse tree structure)
  - btr-stats (usage analytics)

✓ Detected Cursor
✓ Configured MCP server in ~/.cursor/mcp.json
✓ Installed .cursorrules

Setup complete! BTR is now available in all your AI coding tools.
```

### Script

> "One command configures everything. The same context works in Claude Code via Skills, in Cursor via MCP, and in terminal via CLI.
>
> Knowledge compounds across tools, sessions, and your entire team."

---

## SECTION 7: ROI MEASUREMENT
**[3:45 - 4:05] - 20 seconds**

### Visual
Terminal showing stats.

### Commands
```bash
btr stats
```

### Expected Output
```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
BTR Statistics
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  Total Contexts:     7
  Total Domains:      3
  Total Retrievals:   23

  Estimated Time Saved: 5.75 hours

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Top Retrieved Contexts
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

   1. api/rate-limiting              8 uses
   2. api/response-format            6 uses
   3. config/env-validation          5 uses

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Most Used Tags
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  typescript           5 contexts
  api                  4 contexts
  redis                2 contexts
```

### Script

> "7 patterns captured, 23 retrievals—each saving about 15 minutes. That's nearly 6 hours of recovered productivity.
>
> The knowledge compounds over time."

---

## SECTION 8: CLOSING
**[4:05 - 4:20] - 15 seconds**

### Visual
Return to clean terminal, then show comparison slide.

### Script

> "BTR is a strict superset of ByteRover 3.0. Our CLI commands—`btr query`, `btr curate`—work exactly like `brv` commands. Any workflow that works with ByteRover works with BTR.
>
> But here's what pure CLI can't do: proactive capture. The Stop hook fired after Claude finished, evaluated the session, and offered to save the pattern. That's agent-mediated capture—the AI handles the cognitive overhead. Pure CLI can only respond when called. Stop hooks enable the AI to evaluate *after* responding, not just during.
>
> Context intelligence that compounds, with zero friction."

### Visual
Show quick comparison:
```
ByteRover 3.0 (CLI)    BTR (CLI + Skills)
─────────────────      ─────────────────
✓ Universal            ✓ Universal
✓ Simple               ✓ Simple
✗ Reactive only        ✓ PROACTIVE capture
```

### Visual
GitHub URL appears:
```
github.com/[your-username]/btr-cli
```

### Script

> "That's BTR. Thank you."

*[Hold 2 seconds on GitHub URL]*

---

## RECORDING TIPS

### Technical Setup
- **Terminal font:** 16pt minimum, high contrast theme
- **Claude Code:** Use dark theme for visual consistency
- **Screen resolution:** 1920x1080 or 2560x1440
- **Recording software:** OBS, ScreenFlow, or Loom

### Audio
- Record voice separately if possible (cleaner audio)
- Speak slightly slower than natural conversation
- Leave 0.5 second pauses at section transitions

### Pacing Guide
| Section | Duration | Cumulative |
|---------|----------|------------|
| Opening Hook | 0:20 | 0:20 |
| Solution Intro | 0:30 | 0:50 |
| Proactive Capture | 1:10 | 2:00 |
| Verification | 0:30 | 2:30 |
| Cross-Session Reuse | 0:45 | 3:15 |
| Cross-Platform | 0:30 | 3:45 |
| ROI Stats | 0:20 | 4:05 |
| Closing (w/ differentiation) | 0:15 | 4:20 |

### Key Moments to Emphasize
1. **[1:30]** The Stop hook firing - pause after Claude finishes, before the proactive offer
2. **[2:45]** The automatic pattern retrieval - this is the ROI moment
3. **[3:30]** "One command configures everything"
4. **[4:00]** The stats showing quantified value

### Backup Plan
If live demo fails:
- Have pre-recorded segments ready
- Keep example outputs in a text file to paste
- The `examples/` directory has full context files to show

---

## ALTERNATIVE 3-MINUTE VERSION

If you need a shorter version, cut:
- Section 4 (Verification) - 30 seconds saved
- Reduce Section 6 (Cross-Platform) to 15 seconds - 15 seconds saved

This gives you a 3:30 version while keeping the core narrative intact.

---

## KEY DIFFERENTIATORS TO EMPHASIZE

Throughout the demo, these points should come through clearly:

1. **Stop Hook Capture**: "I didn't ask Claude to document this—the Stop hook fired, evaluated the session, and offered to save it."

2. **Zero Friction**: "5 seconds to save, hours saved on every reuse."

3. **Cross-Tool Consistency**: "Same pattern works in Claude Code, Cursor, and terminal."

4. **ByteRover 3.0 Alignment**: "Our CLI commands work exactly like `brv`—this is additive, not different."

5. **Proactive Hooks**: "Stop hooks fire after Claude responds, evaluate work, and suggest capture. Pure CLI can't do this."

---

## COMPETITIVE DIFFERENTIATION: BTR vs ByteRover 3.0

**Why ByteRover 3.0 moved to pure CLI:**
- MCP schemas bloat context windows (26%+ for multiple servers)
- CLI is universal—any agent with Bash can use it
- Elegant simplification for production

**Why our approach is a STRICT SUPERSET:**

| Capability | ByteRover 3.0 | BTR |
|------------|---------------|-----|
| CLI commands | `brv query/curate` | `btr query/curate` (identical) |
| Any bash agent | ✓ | ✓ |
| **Proactive capture** | **Impossible** | **✓ via Stop hooks** |
| Tool discovery | Agent must know | MCP auto-discovery |
| Type safety | None | Zod schemas |

**The killer talking point:**

> "ByteRover 3.0's pure CLI is elegant but **reactive**—users must remember to save patterns. BTR adds **proactive** capture via Stop hooks: after Claude finishes, the hook fires, evaluates the session, and offers to save valuable patterns. This behavior is **impossible with pure CLI**—there's no mechanism for a bash command to instruct an AI to proactively offer something after responding."

**For the interview:**

1. "We support the ByteRover 3.0 model completely—`btr query` equals `brv query`"
2. "We ADD proactive capture that pure CLI cannot achieve"
3. "It's a strict superset, not a departure"
4. "The brv/btr disambiguation we solved shows understanding of how AI agents discover tools"

---

## POST-RECORDING CHECKLIST

- [ ] Verify all commands executed correctly in recording
- [ ] Check audio levels are consistent
- [ ] Confirm GitHub URL is visible and correct
- [ ] Total runtime is between 3:30 and 4:30 (target: 4:20)
- [ ] Export at 1080p minimum
- [ ] Test playback on different devices
