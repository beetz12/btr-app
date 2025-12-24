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
3. Optionally filter by domain for more focused results
4. Run the CLI command
5. Present results with relevance context
6. Offer to retrieve full content if summary shown

## Examples

### Find authentication patterns
```bash
byterover query "how do we handle JWT authentication"
```

### Search within a specific domain
```bash
byterover query "rate limiting implementation" --domain api
```

### Get more results
```bash
byterover query "error handling" --limit 10
```

For advanced query patterns, see [advanced-queries.md](advanced-queries.md).
