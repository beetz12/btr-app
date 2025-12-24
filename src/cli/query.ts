/**
 * Byterover CLI - Query Command
 * Searches the context tree with natural language queries.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import type { SearchResult } from '../core/types.js';
import {
  success,
  info,
  warn,
  handleError,
  truncate,
  formatRelevanceScore,
  outputJson,
  header,
} from './utils.js';

interface QueryOptions {
  domain?: string;
  limit?: string;
  json?: boolean;
}

/**
 * Formats search results for display.
 */
function formatSearchResults(results: SearchResult[], query: string, durationMs: number): void {
  header(`Search Results for "${query}"`);

  if (results.length === 0) {
    warn('No results found.');
    console.log();
    info('Try a different query or check available contexts with: byterover list');
    return;
  }

  for (let i = 0; i < results.length; i++) {
    const { context, score, matchedTerms } = results[i];
    const position = i + 1;

    // Header line with position, path, and score
    console.log(
      `  ${chalk.bold(String(position) + '.')} ${chalk.cyan(context.domain)}/${chalk.cyan(context.topic)} ${chalk.dim(`(score: ${formatRelevanceScore(score)})`)}`
    );

    // Content preview
    const preview = context.content
      .replace(/\n/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    console.log(`     ${chalk.dim(truncate(preview, 60))}`);

    // Tags
    if (context.metadata.tags.length > 0) {
      const tagDisplay = context.metadata.tags
        .map((tag) => {
          // Highlight matched tags
          if (matchedTerms.some((term) => tag.toLowerCase().includes(term.toLowerCase()))) {
            return chalk.cyan(tag);
          }
          return chalk.dim(tag);
        })
        .join(', ');
      console.log(`     ${chalk.dim('Tags:')} ${tagDisplay}`);
    }

    console.log();
  }

  const durationStr = durationMs < 1000
    ? `${durationMs.toFixed(0)}ms`
    : `${(durationMs / 1000).toFixed(3)}s`;

  success(`Found ${results.length} result${results.length !== 1 ? 's' : ''} in ${durationStr}`);
}

/**
 * Formats search results as JSON.
 */
function formatSearchResultsJson(results: SearchResult[], query: string, durationMs: number): void {
  const output = {
    query,
    results: results.map((r) => ({
      domain: r.context.domain,
      topic: r.context.topic,
      id: r.context.id,
      score: parseFloat(formatRelevanceScore(r.score)),
      matchedTerms: r.matchedTerms,
      content: r.context.content,
      tags: r.context.metadata.tags,
      language: r.context.metadata.language,
      usageCount: r.context.metadata.usageCount,
    })),
    meta: {
      count: results.length,
      durationMs,
    },
  };

  outputJson(output);
}

/**
 * Handles the query command.
 */
async function queryHandler(prompt: string, options: QueryOptions): Promise<void> {
  try {
    const startTime = performance.now();

    // Initialize context tree
    const tree = createContextTree();
    await tree.initialize();

    // Parse options
    const limit = options.limit ? parseInt(options.limit, 10) : 5;
    const domains = options.domain ? [options.domain] : undefined;

    if (isNaN(limit) || limit < 1) {
      throw new Error('Limit must be a positive number');
    }

    // Perform search
    const results = await tree.search({
      query: prompt,
      domains,
      limit,
    });

    const durationMs = performance.now() - startTime;

    // Increment usage counts for top results
    for (const result of results.slice(0, 3)) {
      await tree.incrementUsage(result.context.domain, result.context.topic);
    }

    // Output results
    if (options.json) {
      formatSearchResultsJson(results, prompt, durationMs);
    } else {
      formatSearchResults(results, prompt, durationMs);
    }
  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the query command.
 */
export function createQueryCommand(): Command {
  const command = new Command('query')
    .description('Search for contexts using natural language')
    .argument('<prompt>', 'Search query')
    .option('-d, --domain <domain>', 'Filter by domain')
    .option('-l, --limit <number>', 'Maximum results (default: 5)')
    .option('-j, --json', 'Output as JSON')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Basic search')}
  $ byterover query "authentication flow"

  ${chalk.dim('# Search within a domain')}
  $ byterover query "token validation" --domain auth

  ${chalk.dim('# Get more results')}
  $ byterover query "database" --limit 10

  ${chalk.dim('# Output as JSON for scripting')}
  $ byterover query "api rate limiting" --json
`)
    .action(queryHandler);

  return command;
}
