/**
 * Byterover CLI - Get Command
 * Retrieves and displays a specific context.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import type { ContextNode } from '../core/types.js';
import { ContextNotFoundError } from '../core/errors.js';
import {
  warn,
  info,
  handleError,
  outputJson,
  header,
} from './utils.js';

interface GetOptions {
  json?: boolean;
  raw?: boolean;
}

/**
 * Formats context for display.
 */
function formatContext(context: ContextNode): void {
  header(`${context.domain}/${context.topic}`);

  // Metadata section
  console.log(chalk.dim('  ID:        '), context.id);
  console.log(chalk.dim('  Version:   '), context.metadata.version);
  console.log(chalk.dim('  Created:   '), new Date(context.metadata.createdAt).toLocaleString());
  console.log(chalk.dim('  Updated:   '), new Date(context.metadata.updatedAt).toLocaleString());
  console.log(chalk.dim('  Uses:      '), context.metadata.usageCount);

  if (context.metadata.tags.length > 0) {
    console.log(
      chalk.dim('  Tags:      '),
      context.metadata.tags.map((t) => chalk.cyan(t)).join(', ')
    );
  }

  if (context.metadata.language) {
    console.log(chalk.dim('  Language:  '), context.metadata.language);
  }

  if (context.metadata.sourceFile) {
    console.log(chalk.dim('  Source:    '), context.metadata.sourceFile);
  }

  // Content section
  console.log();
  console.log(chalk.bold('Content'));
  console.log(chalk.dim('\u2500'.repeat(40)));
  console.log();

  // Display content with basic formatting
  const lines = context.content.split('\n');
  for (const line of lines) {
    // Highlight code blocks
    if (line.startsWith('```')) {
      console.log(chalk.dim(line));
    } else if (line.startsWith('#')) {
      // Highlight headers
      console.log(chalk.bold(line));
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      // Highlight list items
      console.log(chalk.dim('\u2022') + line.slice(1));
    } else {
      console.log(line);
    }
  }

  console.log();

  // Related contexts
  if (context.relatedContexts && context.relatedContexts.length > 0) {
    console.log(chalk.bold('Related Contexts'));
    console.log(chalk.dim('\u2500'.repeat(40)));
    for (const relatedId of context.relatedContexts) {
      console.log(`  - ${relatedId}`);
    }
    console.log();
  }
}

/**
 * Formats context as JSON.
 */
function formatContextJson(context: ContextNode): void {
  outputJson({
    id: context.id,
    domain: context.domain,
    topic: context.topic,
    content: context.content,
    summary: context.summary,
    metadata: {
      tags: context.metadata.tags,
      language: context.metadata.language,
      sourceFile: context.metadata.sourceFile,
      createdAt: context.metadata.createdAt,
      updatedAt: context.metadata.updatedAt,
      version: context.metadata.version,
      usageCount: context.metadata.usageCount,
    },
    relatedContexts: context.relatedContexts,
  });
}

/**
 * Handles the get command.
 */
async function getHandler(
  domain: string,
  topic: string,
  options: GetOptions
): Promise<void> {
  try {
    const tree = createContextTree();
    await tree.initialize();

    const context = await tree.get(domain, topic);

    if (!context) {
      throw new ContextNotFoundError(domain, topic);
    }

    // Increment usage count
    await tree.incrementUsage(domain, topic);

    // Output based on format
    if (options.raw) {
      // Raw output - just the content
      console.log(context.content);
    } else if (options.json) {
      formatContextJson(context);
    } else {
      formatContext(context);
    }
  } catch (err) {
    if (err instanceof ContextNotFoundError) {
      warn(`Context not found: ${err.domain}/${err.topic}`);
      console.log();
      info('List available contexts with: byterover list');
      process.exit(1);
    }
    handleError(err);
  }
}

/**
 * Creates the get command.
 */
export function createGetCommand(): Command {
  const command = new Command('get')
    .description('Get a specific context from the tree')
    .argument('<domain>', 'Domain of the context')
    .argument('<topic>', 'Topic of the context')
    .option('-j, --json', 'Output as JSON')
    .option('-r, --raw', 'Output only the raw content')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Get a context')}
  $ byterover get auth jwt-flow

  ${chalk.dim('# Output as JSON')}
  $ byterover get auth jwt-flow --json

  ${chalk.dim('# Get raw content only')}
  $ byterover get auth jwt-flow --raw > jwt-flow.md
`)
    .action(getHandler);

  return command;
}
