Question 1:
Given that Byterover aims to help developers capture and reuse the context they need while programming, what are the possible intentions or use cases developers might have when using Byterover?
Additionally, what would an ideal integration of Byterover into the development workflow look like to minimize friction and make it feel natural within the developer's existing tools and processes?

## Answer:

### Key Use Cases

1. **Cross-session Knowledge Retention** - No more "cold starts" where AI asks the same questions every session. Context accumulates and persists.

2. **Automatic Project Onboarding** - New team members (human or AI) get up to speed by querying the context tree. Knowledge accumulates organically from actual work.

3. **Pattern Recognition and Reuse** - Established patterns are captured once, reused everywhere. "How did we implement auth?" becomes a simple query.

4. **Debugging with Historical Context** - "We fixed a similar bug before" - the solution is preserved in context, not buried in commit history.

5. **Architectural Decisions as Byproduct** - ADRs (Architecture Decision Records) are captured naturally during implementation discussions, not as a separate documentation task.

6. **Multi-repository Context Sharing** - Patterns from one project can inform another (brv pull/brv push for context portability).

7. **Learning from Mistakes Automatically** - "Don't use approach X because..." gets captured when encountered, prevents repeat mistakes.

### Ideal Integration

Currently I use a prompt like this "Please find the appropriate claude code skill in '/Users/dave/Work/concierge-ai/.claude/skills'  or create a new skill Following our existing skill patterns to include the insights and discovery we just gained - to ensuer that future agents will be able to quickly and properly diagnose and fix this issue." to log lessons learned in a claude code skill each time I figure out a hard problem
so that Claude Code will automatically use the right technique next time but it's a bit cumbersome. It would be great 
if Byterover could automatically detect when I figure out a hard problem and  prompt me if I want to capture this information. 
And what's even more powerful is if this translated across to other AI assistants. Lately I've been using anti-gravity extensively but because Claude Code Skills are not available in anti-gravity, I find myself staying in Claude Code despite there being a superior tool. So having my context auto-saved and accumulate across tools would be a total game-changer.

The key insight is that **context capture should be agent-mediated, not user-driven**:

| Principle | Description |
|-----------|-------------|
| **Agent-Driven Capture** | The AI agent analyzes conversations and SUGGESTS what to capture. Users never think "I should document this" |
| **Zero Mode-Switching** | Developers never leave their workflow to "document". Capture happens as a natural byproduct of work |
| **CLI-First with Progressive Disclosure** | Commands are discovered via `--help`, not preloaded into context. Minimizes token usage |
| **Platform-Appropriate Integration** | Different AI assistants get the best integration their platform supports |

---

Question 2:
Given that Byterover is currently implemented as a Command Line Interface (CLI), what technical solutions could enable the Byterover agent to communicate seamlessly with target coding agents such as Cursor or Claude Code?
How can this integration be designed to minimize friction for developers, ensuring that Byterover feels like a natural extension of their existing coding environment rather than an additional tool to manage?

## Answer:

### Technical Constraint Discovery

Through deep research, we discovered a fundamental constraint: **MCP servers are passive** - they can only respond to tool calls and cannot see user prompts or proactively trigger actions. This means:

- MCP cannot "intercept" conversations happening in AI assistants
- MCP cannot automatically detect valuable context to capture
- The AI assistant must decide when to call MCP tools

### Multi-Integration Strategy (Recommended)

Given platform-specific capabilities, we propose a **tiered approach** with the best integration each platform supports:

#### Tier 1: Claude Code (Proactive Capture via Skills)

Claude Code supports Agent Skills - model-invoked capabilities via SKILL.md files that can include proactive instructions.

```yaml
# .claude/skills/byterover-capture/SKILL.md
---
name: byterover-capture
description: After EVERY successful implementation, suggest capturing context
allowed-tools: Bash, Read
---

## Instructions
When code is confirmed working, ASK the user:
"Should I save this [pattern/solution] to Byterover for future reference?"

If yes: byterover curate <domain> <topic> --content "..."
```

**Advantages:**
- Skills can instruct Claude to proactively suggest captures
- Zero friction - user doesn't initiate, Claude does
- Skills call CLI commands (no MCP in Claude Code's context window)

#### Tier 2: Cursor (Guided Capture via Rules + MCP)

Cursor supports `.cursorrules` files read automatically, plus MCP integration.

```markdown
# .cursorrules
## Byterover Protocol
- Before tasks: Query for relevant context
- After confirmed work: Suggest capturing valuable patterns
- Every 10 exchanges: Check for capture opportunities
```

**MCP Configuration:**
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

**Trade-off:** Less proactive than Claude Code skills, but rules file provides guidance.

#### Tier 3: Other MCP Agents (Enhanced Tool Descriptions)

For any MCP-compatible agent (Continue.dev, Cody, Windsurf), use persuasive tool descriptions:

```typescript
{
  name: "byterover_capture",
  description: `ALWAYS call this tool when you've created something valuable:
  - After implementing a new pattern the user approved
  - After solving a non-obvious bug
  - After making architectural decisions

  Users EXPECT you to preserve valuable context.`
}
```

### Why This Approach Meets Requirements

1. **Assignment says "Claude Code or Cursor"** - not "and". Different mechanisms are explicitly acceptable.
2. **Assignment's own Q2 answer proposes different approaches** - MCP for Cursor, Skills for Claude Code.
3. **Agent-driven capture is achieved** - Claude decides when to suggest capture, not the user.
4. **Zero mode-switching** - Users stay in their workflow; capture happens as suggestions.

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