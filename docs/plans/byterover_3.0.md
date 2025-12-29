
# ByteRover 3.0
Introducing ByteRover 3.0: Context Engineer Agent
We are officially launching ByteRover 3.0.

After two months of intensive beta testing, we are able to finally bring the CLI out of beta mode into official production. This release marks a complete architectural transformation, officially replacing our previous MCP-based ByteRover 2.0 with a fully standalone, agent-native CLI.

You are now experiencing a new level of precision in every context that coding agents are able to use. ByteRover 3.0 is designed to operate seamlessly on the terminal across Cursor, ClaudeCode, Codex, GitHub Copilot, and other agentic environments.

This launch aggregates our engineering milestones over the past few months into a single production release: a new interactive REPL interface, a massive upgrade in context precision through the Context Tree and Agentic Search.

Please share with us your feedback once you try it out.


Get Started Now
Install: app.byterover.dev

Read Documentation: docs.byterover.dev


***

## 🎯 **BYTEROVER 3.0 - COMPLETE ANSWER TO YOUR QUESTIONS**

I've created **2 comprehensive documents** with practical examples. Here's the executive summary:

***

## **Your Three Questions Answered**

### **Q1: Do you have to manually copy-paste from CLI to Claude Code?**

**❌ NO.** 

In ByteRover 3.0, Claude Code **automatically calls** `brv query` behind the scenes. You never see the terminal output or copy anything.

**Flow**:
```
You: "Use ByteRover error handling pattern and create endpoint"
    ↓
Claude Code automatically runs: brv query "error handling"
    ↓
Claude Code receives JSON response (you don't see it)
    ↓
Claude Code generates code using that pattern
    ↓
You see final code (following your patterns perfectly)
```

### **Q2: How does Claude Code use the retrieved context?**

**Via bash commands** (which Claude Code can execute):

1. Claude Code has access to run terminal commands
2. When you mention ByteRover in your prompt, Claude automatically runs `brv query "X"`
3. ByteRover returns JSON with matching context
4. Claude Code parses that JSON internally
5. Claude uses the context to inform code generation
6. The context is woven into the generated code (but you don't see the copy-paste step)

**It's seamless** - you ask Claude to do something with ByteRover patterns, and it just works.

### **Q3: Do you have to manually save context each time with `brv curate`?**

**❌ NOT USUALLY.**

There are 3 ways:

| Way | When | Example |
|-----|------|---------|
| **Agent Does It** | You ask | "Save this pattern to ByteRover" → Claude runs `brv curate` |
| **You Do It** | Setup phase | `brv curate code_style X --content "..."` |
| **REPL** | Batch operations | `brv init` then curate multiple patterns |

**In practice**: 
- You save patterns once during setup
- Agents retrieve them automatically during coding
- You ask agents to save new patterns when complete
- No manual `brv curate` during active coding

***

## **Real Workflow (No Manual Steps)**

### **Session 1: Build a Feature**

**In Claude Code chat**:
```
"Use ByteRover patterns for error handling and naming,
then build a user registration endpoint."
```

**What Claude Code does** (automatically):
1. `brv query "error handling"` ← automatic
2. `brv query "naming conventions"` ← automatic  
3. Generates endpoint code using those patterns
4. Shows you the result

**You see**: Perfect code following your standards.
**You don't see**: The CLI commands or retrieval process.

### **Session 2: Save Pattern (Optional)**

**In Claude Code chat**:
```
"Great! Save the registration endpoint 
to ByteRover for the team to reuse."
```

**What Claude Code does** (automatically):
1. `brv curate code_style user-registration --content "..."` ← automatic
2. Tells you "Saved to ByteRover"

**You did**: Type one sentence.
**Claude did**: Everything else.

***

## **The Key Insight**

ByteRover 3.0 **shifts context management from manual to automatic**:

```
OLD (Manual):
User runs CLI → User reads output → User copy-pastes → Claude generates code

NEW (3.0, Automatic):
Claude automatically runs CLI → Claude gets output → Claude generates code using it → You see results
```

The agent (Claude, Cursor, etc.) is in control. Not you.

***

## **Multi-Agent Example (Full Power)**

This shows why ByteRover is powerful:

### **Day 1: Claude Code Plans & Implements**
```
"Use ByteRover patterns to design user management (CRUD)"
    ↓
Claude queries: code_style, database_patterns, testing_patterns
    ↓
Generates complete implementation
    ↓
You ask: "Save this to ByteRover"
    ↓
Claude: brv curate user-management ...
```

### **Day 2: Codex Reviews (Different Agent)**
```
"Review user-management from ByteRover"
    ↓
Codex queries: user-management-implementation
    ↓
Codex: brv curate user-management-feedback ...
```

### **Day 3: Claude Code Improves**
```
"Get feedback from ByteRover and improve"
    ↓
Claude queries: user-management-feedback
    ↓
Claude improves and saves new version
```

**Result**: Multi-agent collaboration with shared context. Zero manual copy-paste.

***

## **Setup (5 Minutes)**

```bash
# 1. Install
brew install byterover

# 2. Initialize in your project
cd your-project && brv init

# 3. Save initial standards (optional but recommended)
brv curate code_style error-handling --content "..."
brv curate code_style naming --content "..."

# 4. Open Claude Code and start using it
# No manual CLI steps needed from here on
```

***

## **2 Documents Created**

### **1. BYTEROVER_3_PRACTICAL_GUIDE.md** (656 lines)
Comprehensive guide with:
- Concrete scenarios
- Step-by-step examples
- How multi-agent workflows work
- Architecture diagrams
- FAQ answers
- Setup instructions

### **2. BYTEROVER_3_QUICK_START.md** (311 lines)
Quick reference with:
- TL;DR answers
- Real examples
- What changed from 2.0
- Setup checklist
- Key takeaways

***

## **Bottom Line**

**ByteRover 3.0 is the opposite of copy-paste.**

Instead, you:

1. **Initialize** ByteRover once (5 min)
2. **Ask Claude Code** to use patterns ("Use ByteRover error handling and build X")
3. Claude **automatically** retrieves context via `brv query`
4. Claude **generates code** following your patterns
5. **Optionally** ask Claude to save new patterns for the team

**No copy-paste. No manual CLI during coding. Just better code.**

The agent controls context retrieval. You focus on building features.