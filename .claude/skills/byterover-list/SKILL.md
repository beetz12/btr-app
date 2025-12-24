---
name: byterover-list
description: Browse and visualize the Byterover context tree structure, showing all domains and topics. Use when the user asks "what contexts do we have", "show all domains", "list topics in auth", or wants to explore available knowledge.
allowed-tools: Read, Glob, Bash
---

# Byterover List

Browse and visualize the context tree structure.

## Quick Start

```bash
# List all domains
byterover list

# List topics in a specific domain
byterover list <domain>

# Show full details
byterover list --verbose
```

## Instructions

1. Run the appropriate list command based on user request
2. Present the tree structure in a readable format
3. Offer to drill down into specific domains
4. Suggest relevant queries based on what's available

## Output Format

```
Byterover Context Tree
=======================
auth (3 topics)
  ├── jwt-validation
  ├── oauth-google
  └── session-management

api (2 topics)
  ├── rate-limiting
  └── error-responses

database (1 topic)
  └── connection-pooling

Total: 6 contexts across 3 domains
```

## Command Variations

### List All Domains

```bash
byterover list
```

Shows all domains with topic counts.

### List Topics in a Domain

```bash
byterover list auth
```

Shows all topics within the specified domain with their metadata.

### Verbose Listing

```bash
byterover list --verbose
```

Shows full details including:
- Topic descriptions
- Tags
- Creation date
- Last accessed date
- Retrieval count

### JSON Output

```bash
byterover list --format json
```

Outputs structured JSON for programmatic use.

## Example Workflows

### Explore Before Querying

1. List all domains to see what's available:
   ```bash
   byterover list
   ```

2. Drill into a relevant domain:
   ```bash
   byterover list auth
   ```

3. Query for specific content:
   ```bash
   byterover query "JWT refresh token flow" --domain auth
   ```

### Audit Context Coverage

Use verbose listing to identify gaps:

```bash
byterover list --verbose --format json | jq '.domains | map({name: .name, count: .topics | length})'
```

### Find Recently Added Contexts

```bash
byterover list --sort created --limit 10
```

## Tips

- Use `byterover list` regularly to stay aware of available context
- When a domain has many topics, use `--filter` to narrow down
- Combine with `byterover stats` to see which contexts are most valuable
