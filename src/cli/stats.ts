/**
 * Byterover CLI - Stats Command
 * Shows statistics about the context tree.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import {
  handleError,
  outputJson,
  header,
  formatHours,
  sectionHeader,
} from './utils.js';

interface StatsOptions {
  json?: boolean;
  format?: 'table' | 'json';
}

// Estimated time saved per context retrieval (in minutes)
const MINUTES_PER_RETRIEVAL = 15;

/**
 * Calculates estimated time saved.
 */
function calculateTimeSaved(totalRetrievals: number): number {
  return (totalRetrievals * MINUTES_PER_RETRIEVAL) / 60; // Return hours
}

/**
 * Gets top retrieved contexts.
 */
async function getTopRetrieved(
  tree: ReturnType<typeof createContextTree>,
  limit: number = 5
): Promise<Array<{ domain: string; topic: string; usageCount: number }>> {
  const allContexts = await tree.listAll();

  return allContexts
    .filter((c) => c.metadata.usageCount > 0)
    .sort((a, b) => b.metadata.usageCount - a.metadata.usageCount)
    .slice(0, limit)
    .map((c) => ({
      domain: c.domain,
      topic: c.topic,
      usageCount: c.metadata.usageCount,
    }));
}

/**
 * Gets domain statistics with retrieval counts.
 */
async function getDomainStats(
  tree: ReturnType<typeof createContextTree>
): Promise<Array<{ domain: string; contexts: number; retrievals: number }>> {
  const allContexts = await tree.listAll();
  const domainMap = new Map<string, { contexts: number; retrievals: number }>();

  for (const context of allContexts) {
    const existing = domainMap.get(context.domain) || { contexts: 0, retrievals: 0 };
    existing.contexts++;
    existing.retrievals += context.metadata.usageCount;
    domainMap.set(context.domain, existing);
  }

  return Array.from(domainMap.entries())
    .map(([domain, stats]) => ({
      domain,
      contexts: stats.contexts,
      retrievals: stats.retrievals,
    }))
    .sort((a, b) => b.retrievals - a.retrievals);
}

/**
 * Formats stats for display.
 */
async function formatStats(tree: ReturnType<typeof createContextTree>): Promise<void> {
  const stats = await tree.getStats();
  const timeSaved = calculateTimeSaved(stats.totalRetrievals);
  const topRetrieved = await getTopRetrieved(tree, 5);
  const domainStats = await getDomainStats(tree);

  header('Byterover Statistics');

  // Overview
  console.log(chalk.dim('  Total Contexts:    '), chalk.bold(String(stats.totalContexts)));
  console.log(chalk.dim('  Total Domains:     '), chalk.bold(String(stats.totalDomains)));
  console.log(chalk.dim('  Total Retrievals:  '), chalk.bold(String(stats.totalRetrievals)));
  console.log();
  console.log(
    chalk.dim('  Estimated Time Saved: '),
    chalk.green.bold(formatHours(timeSaved))
  );

  // Contexts by domain
  if (domainStats.length > 0) {
    sectionHeader('Contexts by Domain');
    console.log();

    for (const { domain, contexts, retrievals } of domainStats) {
      const contextStr = `${contexts} context${contexts !== 1 ? 's' : ''}`;
      const retrievalStr = `${retrievals} retrieval${retrievals !== 1 ? 's' : ''}`;
      console.log(
        `  ${chalk.cyan(domain.padEnd(16))} ${chalk.dim(contextStr.padEnd(14))} ${chalk.dim(`(${retrievalStr})`)}`
      );
    }
  }

  // Top retrieved contexts
  if (topRetrieved.length > 0) {
    sectionHeader('Top Retrieved Contexts');
    console.log();

    for (let i = 0; i < topRetrieved.length; i++) {
      const { domain, topic, usageCount } = topRetrieved[i];
      const position = (i + 1).toString().padStart(2, ' ');
      const path = `${domain}/${topic}`;
      const uses = `${usageCount} use${usageCount !== 1 ? 's' : ''}`;

      console.log(
        `  ${chalk.dim(position + '.')} ${chalk.cyan(path.padEnd(30))} ${chalk.dim(uses)}`
      );
    }
  }

  // Top tags
  if (stats.topTags.length > 0) {
    sectionHeader('Most Used Tags');
    console.log();

    for (const { tag, count } of stats.topTags.slice(0, 8)) {
      console.log(`  ${chalk.cyan(tag.padEnd(20))} ${chalk.dim(`${count} context${count !== 1 ? 's' : ''}`)}`);
    }
  }

  console.log();
}

/**
 * Formats stats as JSON.
 */
async function formatStatsJson(tree: ReturnType<typeof createContextTree>): Promise<void> {
  const stats = await tree.getStats();
  const timeSaved = calculateTimeSaved(stats.totalRetrievals);
  const topRetrieved = await getTopRetrieved(tree, 10);
  const domainStats = await getDomainStats(tree);

  outputJson({
    overview: {
      totalContexts: stats.totalContexts,
      totalDomains: stats.totalDomains,
      totalRetrievals: stats.totalRetrievals,
      estimatedTimeSavedHours: parseFloat(timeSaved.toFixed(2)),
    },
    domainStats: domainStats.map((d) => ({
      domain: d.domain,
      contexts: d.contexts,
      retrievals: d.retrievals,
    })),
    topRetrieved,
    topTags: stats.topTags,
  });
}

/**
 * Handles the stats command.
 */
async function statsHandler(options: StatsOptions): Promise<void> {
  try {
    const tree = createContextTree();
    await tree.initialize();

    const useJson = options.json || options.format === 'json';

    if (useJson) {
      await formatStatsJson(tree);
    } else {
      await formatStats(tree);
    }
  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the stats command.
 */
export function createStatsCommand(): Command {
  const command = new Command('stats')
    .description('Show statistics about the context tree')
    .option('-j, --json', 'Output as JSON')
    .option('-f, --format <format>', 'Output format (table|json)', 'table')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Show statistics')}
  $ byterover stats

  ${chalk.dim('# Output as JSON')}
  $ byterover stats --json
`)
    .action(statsHandler);

  return command;
}
