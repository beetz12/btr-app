/**
 * Byterover CLI - List Command
 * Lists domains and topics in the context tree.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import { DomainNotFoundError } from '../core/errors.js';
import {
  warn,
  info,
  handleError,
  outputJson,
  formatDomainTree,
  header,
} from './utils.js';

interface ListOptions {
  verbose?: boolean;
  json?: boolean;
}

/**
 * Formats list output for all domains.
 */
async function formatAllDomains(
  tree: ReturnType<typeof createContextTree>,
  options: ListOptions
): Promise<void> {
  const domains = await tree.listDomains();

  if (domains.length === 0) {
    warn('No contexts found.');
    console.log();
    info('Add your first context with: byterover curate <domain> <topic> --content "..."');
    return;
  }

  // Build domain -> topics map
  const domainTopics = new Map<string, string[]>();
  let totalContexts = 0;

  for (const domain of domains) {
    const topics = await tree.listTopics(domain);
    domainTopics.set(domain, topics);
    totalContexts += topics.length;
  }

  if (options.json) {
    const output: Record<string, string[]> = {};
    for (const [domain, topics] of domainTopics) {
      output[domain] = topics;
    }
    outputJson({
      domains: output,
      totalDomains: domains.length,
      totalContexts,
    });
    return;
  }

  // Display tree
  header('Byterover Context Tree');
  console.log(formatDomainTree(domainTopics));

  // Summary
  console.log(
    chalk.dim(`Total: ${chalk.white(String(totalContexts))} context${totalContexts !== 1 ? 's' : ''} across ${chalk.white(String(domains.length))} domain${domains.length !== 1 ? 's' : ''}`)
  );
  console.log();
}

/**
 * Formats list output for a specific domain.
 */
async function formatDomainTopics(
  tree: ReturnType<typeof createContextTree>,
  domain: string,
  options: ListOptions
): Promise<void> {
  const topics = await tree.listTopics(domain);

  if (options.json) {
    const contexts = [];

    for (const topic of topics) {
      const context = await tree.get(domain, topic);
      if (context) {
        if (options.verbose) {
          contexts.push({
            topic,
            id: context.id,
            tags: context.metadata.tags,
            language: context.metadata.language,
            usageCount: context.metadata.usageCount,
            createdAt: context.metadata.createdAt,
            updatedAt: context.metadata.updatedAt,
            version: context.metadata.version,
          });
        } else {
          contexts.push({
            topic,
            tags: context.metadata.tags,
            usageCount: context.metadata.usageCount,
          });
        }
      }
    }

    outputJson({
      domain,
      topics: contexts,
      count: topics.length,
    });
    return;
  }

  header(`Domain: ${domain}`);

  if (topics.length === 0) {
    warn('No topics in this domain.');
    return;
  }

  for (let i = 0; i < topics.length; i++) {
    const topic = topics[i];
    const isLast = i === topics.length - 1;
    const connector = isLast ? '\u2514\u2500\u2500' : '\u251C\u2500\u2500';

    const context = await tree.get(domain, topic);

    if (context) {
      let line = `  ${connector} ${chalk.cyan(topic)}`;

      if (options.verbose) {
        const tags = context.metadata.tags.length > 0
          ? context.metadata.tags.slice(0, 3).join(', ')
          : '';
        const language = context.metadata.language || '';
        const uses = context.metadata.usageCount;

        const parts: string[] = [];
        if (tags) parts.push(`tags: ${tags}`);
        if (language) parts.push(`lang: ${language}`);
        if (uses > 0) parts.push(`uses: ${uses}`);

        if (parts.length > 0) {
          line += chalk.dim(` [${parts.join(', ')}]`);
        }
      }

      console.log(line);
    } else {
      console.log(`  ${connector} ${topic}`);
    }
  }

  console.log();
  console.log(chalk.dim(`${topics.length} topic${topics.length !== 1 ? 's' : ''} in ${domain}`));
  console.log();
}

/**
 * Handles the list command.
 */
async function listHandler(domain: string | undefined, options: ListOptions): Promise<void> {
  try {
    const tree = createContextTree();
    await tree.initialize();

    if (domain) {
      await formatDomainTopics(tree, domain, options);
    } else {
      await formatAllDomains(tree, options);
    }
  } catch (err) {
    if (err instanceof DomainNotFoundError) {
      warn(`Domain not found: ${err.domain}`);
      console.log();
      info('List all domains with: byterover list');
      process.exit(1);
    }
    handleError(err);
  }
}

/**
 * Creates the list command.
 */
export function createListCommand(): Command {
  const command = new Command('list')
    .description('List domains or topics in the context tree')
    .argument('[domain]', 'Optional domain to list topics from')
    .option('-v, --verbose', 'Show additional details for each topic')
    .option('-j, --json', 'Output as JSON')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# List all domains')}
  $ byterover list

  ${chalk.dim('# List topics in a domain')}
  $ byterover list auth

  ${chalk.dim('# Verbose output with details')}
  $ byterover list auth --verbose

  ${chalk.dim('# Output as JSON')}
  $ byterover list --json
`)
    .action(listHandler);

  return command;
}
