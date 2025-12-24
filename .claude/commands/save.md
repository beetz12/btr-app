# /save $CONTENT_DESCRIPTION

Save documentation, plans, or research to the appropriate location in the Byterover project.

## Default Save Location

**Primary**: `/Users/dave/Work/byterover-app/docs/plans/`

## Save Directories

| Type | Directory |
|------|-----------|
| Implementation Plans | `/Users/dave/Work/byterover-app/docs/plans/` |
| Architecture Decisions | `/Users/dave/Work/byterover-app/docs/architecture/` |
| Research & Analysis | `/Users/dave/Work/byterover-app/docs/research/` |
| API Specifications | `/Users/dave/Work/byterover-app/docs/api/` |
| Skills Documentation | `/Users/dave/Work/byterover-app/docs/skills/` |

## File Naming Convention

Use `UPPERCASE_WITH_UNDERSCORES.md` format with type prefix:

| Prefix | Purpose |
|--------|---------|
| `FEATURE_` | New feature plans |
| `SKILL_` | Claude Code skill documentation |
| `MCP_TOOL_` | MCP tool specifications |
| `CLI_` | CLI command documentation |
| `AGENT_` | Agent SDK integration docs |
| `CORE_` | Core logic documentation |
| `FIX_` | Bug fix documentation |
| `REFACTOR_` | Code refactoring plans |
| `RESEARCH_` | Research and analysis |
| `TEST_` | Testing strategies |
| `API_` | API design documentation |

## Examples

```bash
# Feature implementation plan
/save FEATURE_CONTEXT_SEARCH
→ Saves to: /Users/dave/Work/byterover-app/docs/plans/FEATURE_CONTEXT_SEARCH.md

# Skill specification
/save SKILL_BYTEROVER_CAPTURE
→ Saves to: /Users/dave/Work/byterover-app/docs/skills/SKILL_BYTEROVER_CAPTURE.md

# MCP tool design
/save MCP_TOOL_QUERY_CONTEXT
→ Saves to: /Users/dave/Work/byterover-app/docs/api/MCP_TOOL_QUERY_CONTEXT.md

# Architecture decision
/save docs/architecture/DECISION_STORAGE_FORMAT
→ Saves to: /Users/dave/Work/byterover-app/docs/architecture/DECISION_STORAGE_FORMAT.md

# CLI command specification
/save CLI_CURATE_COMMAND
→ Saves to: /Users/dave/Work/byterover-app/docs/plans/CLI_CURATE_COMMAND.md
```

## Document Structure

### Required Header
```markdown
# [Document Title]

**Date**: YYYY-MM-DD
**Author**: Claude AI
**Status**: Draft | In Progress | Complete
**Type**: [Feature/Skill/MCP Tool/CLI/Agent/etc.]
```

### For Longer Documents
```markdown
## Table of Contents
- [Section 1](#section-1)
- [Section 2](#section-2)
```

### Required Footer
```markdown
---
## Document Metadata

**Last Updated**: YYYY-MM-DD
**Implementation Status**: Not Started | In Progress | Complete
**Related Documents**:
- [Link to related doc]

**Change Log**:
- [Date] - Initial creation
```

## Byterover-Specific Templates

### For MCP Tool Documentation
```markdown
# MCP Tool: [Tool Name]

**Date**: YYYY-MM-DD
**Status**: Draft
**Type**: MCP Tool

## Overview
[What this tool does]

## Zod Schema
```typescript
{
  param1: z.string().describe("Description"),
  param2: z.number().optional()
}
```

## Handler Logic
[What the handler does]

## Response Format
```json
{
  "content": [{ "type": "text", "text": "..." }]
}
```

## Error Cases
[List error scenarios and responses]

## Example Usage
```bash
# From CLI
byterover query "search term"

# From Agent SDK
mcp__byterover__tool_name
```
```

### For Skill Documentation
```markdown
# Skill: [Skill Name]

**Date**: YYYY-MM-DD
**Status**: Draft
**Type**: Claude Code Skill

## Overview
[What this skill enables]

## Trigger Phrases
- "save this context"
- "remember this pattern"
- "capture this"

## SKILL.md Structure
```yaml
---
name: byterover-[name]
description: [One-line description]
allowed-tools: [Tools]
---
```

## Progressive Disclosure Files
- `SKILL.md` - Level 1-2 (frontmatter + instructions)
- `examples.md` - Level 3 (additional examples)
- `scripts/` - Executable helpers

## Integration Points
[How skill connects to CLI/MCP/Agent]
```

### For CLI Command Documentation
```markdown
# CLI Command: [Command Name]

**Date**: YYYY-MM-DD
**Status**: Draft
**Type**: CLI Command

## Synopsis
```bash
byterover [command] [options] [arguments]
```

## Options
| Option | Type | Description |
|--------|------|-------------|
| `--format` | string | Output format (json/table) |

## Examples
```bash
byterover query "auth patterns" --limit 5
byterover curate auth jwt-flow --tags security,tokens
```

## Implementation Notes
[Commander.js patterns, async handling, etc.]
```

## Quality Checklist

Before saving, verify:

### Content
- [ ] Clear, descriptive title
- [ ] No placeholder text remaining
- [ ] No sensitive information (API keys, passwords)

### Technical Accuracy
- [ ] File paths are correct (`/Users/dave/Work/byterover-app/...`)
- [ ] TypeScript/Zod examples are valid
- [ ] Dependencies listed correctly

### Formatting
- [ ] Consistent markdown formatting
- [ ] Code blocks have language tags
- [ ] Tables properly formatted

## Save Process

1. **Determine filename** from $CONTENT_DESCRIPTION
2. **Select directory** based on content type:
   - Skills → `docs/skills/`
   - MCP Tools → `docs/api/`
   - Features → `docs/plans/`
   - Architecture → `docs/architecture/`
   - Research → `docs/research/`
3. **Create file** with proper structure
4. **Confirm**: `Saved to /Users/dave/Work/byterover-app/docs/[subdir]/FILENAME.md`

## Important Notes

- **Never overwrite** existing files without confirmation
- **Always use absolute paths** in confirmation messages
- **Include timestamps** in documents
- **Use relative paths** for internal document references
- **Create directories** if they don't exist:
  ```bash
  mkdir -p /Users/dave/Work/byterover-app/docs/{plans,architecture,research,api,skills}
  ```
