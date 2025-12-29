/**
 * BTR CLI - Reset Command
 * Resets the context tree by removing all contexts.
 */

import { Command } from 'commander';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import {
  success,
  warn,
  info,
  handleError,
  confirm,
} from './utils.js';

const BTR_DIR = join(homedir(), '.btr');
const TREE_DIR = join(BTR_DIR, 'tree');
const CONFIG_FILE = join(BTR_DIR, 'config.json');

interface ResetOptions {
  yes?: boolean;
  stats?: boolean;
  all?: boolean;
}

/**
 * Counts contexts in the tree.
 */
async function countContexts(): Promise<{ domains: number; contexts: number }> {
  try {
    const tree = createContextTree();
    await tree.initialize();
    const allContexts = await tree.listAll();

    const domains = new Set(allContexts.map((c: { domain: string }) => c.domain)).size;
    return { domains, contexts: allContexts.length };
  } catch {
    return { domains: 0, contexts: 0 };
  }
}

/**
 * Recursively removes a directory and its contents.
 */
async function removeDirectory(dirPath: string): Promise<void> {
  try {
    await fs.rm(dirPath, { recursive: true, force: true });
  } catch (err) {
    // Ignore if directory doesn't exist
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw err;
    }
  }
}

/**
 * Resets the config file to default values (clears stats).
 */
async function resetConfig(): Promise<void> {
  const defaultConfig = {
    version: '1.0.0',
    createdAt: new Date().toISOString(),
    settings: {
      defaultLimit: 10,
      estimatedMinutesPerContext: 15,
    },
  };

  await fs.writeFile(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf-8');
}

/**
 * Handles the reset command.
 */
async function resetHandler(options: ResetOptions): Promise<void> {
  try {
    // Check if BTR is initialized
    try {
      await fs.access(BTR_DIR);
    } catch {
      warn('BTR is not initialized. Nothing to reset.');
      info('Run `btr init` to initialize BTR.');
      return;
    }

    // Count existing contexts
    const { domains, contexts } = await countContexts();

    if (contexts === 0 && !options.stats && !options.all) {
      info('No contexts found. Nothing to reset.');
      return;
    }

    // Show what will be deleted
    console.log();
    console.log(chalk.bold('About to reset:'));

    if (contexts > 0) {
      console.log(chalk.dim('  Contexts: '), chalk.yellow(`${contexts} contexts in ${domains} domains`));
    }

    if (options.stats || options.all) {
      console.log(chalk.dim('  Stats:    '), chalk.yellow('Usage statistics will be reset'));
    }

    if (options.all) {
      console.log(chalk.dim('  Config:   '), chalk.yellow('Configuration will be reset to defaults'));
    }

    console.log();

    // Ask for confirmation unless --yes flag is provided
    if (!options.yes) {
      const message = options.all
        ? chalk.red.bold('Are you sure you want to reset EVERYTHING? This cannot be undone!')
        : chalk.yellow('Are you sure you want to reset? This cannot be undone!');

      const confirmed = await confirm(message);

      if (!confirmed) {
        info('Reset cancelled.');
        return;
      }
    }

    // Perform reset
    console.log();
    info('Resetting...');

    // Always remove the tree directory (contexts)
    await removeDirectory(TREE_DIR);

    // Recreate the tree directory
    await fs.mkdir(TREE_DIR, { recursive: true });

    // Reset stats/config if requested
    if (options.stats || options.all) {
      await resetConfig();
    }

    console.log();
    success('BTR has been reset successfully!');
    console.log();

    if (contexts > 0) {
      console.log(chalk.dim('  ✓ Removed'), chalk.cyan(`${contexts} contexts`));
    }

    if (options.stats || options.all) {
      console.log(chalk.dim('  ✓ Reset'), chalk.cyan('usage statistics'));
    }

    if (options.all) {
      console.log(chalk.dim('  ✓ Reset'), chalk.cyan('configuration to defaults'));
    }

    console.log();
    console.log(chalk.bold('Next steps:'));
    console.log(`  ${chalk.dim('•')} Add new contexts: ${chalk.cyan('btr curate <domain> <topic> --content "..."')}`);
    console.log(`  ${chalk.dim('•')} Or start fresh:   ${chalk.cyan('btr init')}`);
    console.log();

  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the reset command.
 */
export function createResetCommand(): Command {
  const command = new Command('reset')
    .description('Reset the context tree (remove all contexts)')
    .option('-y, --yes', 'Skip confirmation prompt')
    .option('-s, --stats', 'Also reset usage statistics')
    .option('-a, --all', 'Reset everything (contexts, stats, and config)')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Reset with confirmation')}
  $ btr reset

  ${chalk.dim('# Reset without confirmation')}
  $ btr reset --yes

  ${chalk.dim('# Reset contexts and statistics')}
  $ btr reset --stats

  ${chalk.dim('# Reset everything (contexts, stats, config)')}
  $ btr reset --all --yes
`)
    .action(resetHandler);

  return command;
}
