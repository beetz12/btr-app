# CLAUDE.md - Project Guidelines for AI Assistants

## ⚠️ BTR vs BRV - CRITICAL DISTINCTION

This project uses `btr` (local context tree tool), **NOT** `brv` (official ByteRover CLI).

| Aspect | BTR (This Project) | BRV (ByteRover) |
|--------|-------------------|-----------------|
| Command | `btr` | `brv` |
| Syntax | `btr curate <domain> <topic> --content "..."` | `brv curate "content"` |
| Auth Required | No | Yes |
| Storage | Local (`~/.btr/tree/`) | Cloud |
| MCP Tools | `mcp__btr__*` | None |

### When Saving Context

**ALWAYS use one of these:**
1. MCP tool: `mcp__btr__curate_context(domain, topic, content, tags)`
2. CLI: `btr curate <domain> <topic> --content "..." --tags tag1,tag2`

**NEVER use:** `brv curate` (different product, different syntax, will fail)

### Why This Matters

The `brv` CLI does NOT support `--content` or `--tags` flags. Using `brv` with BTR syntax causes:
```
Error: Nonexistent flags: --content, --tags
```
