/**
 * Byterover CLI - Init Command
 * Initializes the context tree storage directory.
 */

import { Command } from 'commander';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import chalk from 'chalk';
import { success, info, warn, handleError } from './utils.js';

const BYTEROVER_DIR = join(homedir(), '.byterover');
const TREE_DIR = join(BYTEROVER_DIR, 'tree');
const CONFIG_FILE = join(BYTEROVER_DIR, 'config.json');

interface InitOptions {
  force?: boolean;
}

/**
 * Checks if the byterover directory already exists.
 */
async function directoryExists(path: string): Promise<boolean> {
  try {
    const stat = await fs.stat(path);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

/**
 * Creates the default configuration file.
 */
async function createDefaultConfig(): Promise<void> {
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
 * Handles the init command.
 */
async function initHandler(options: InitOptions): Promise<void> {
  try {
    const exists = await directoryExists(BYTEROVER_DIR);

    if (exists && !options.force) {
      warn('Byterover is already initialized.');
      info(`Storage path: ${chalk.cyan(TREE_DIR)}`);
      info('Use --force to reinitialize (this will not delete existing data).');
      return;
    }

    if (exists && options.force) {
      info('Reinitializing Byterover...');
    }

    // Create directories
    await fs.mkdir(TREE_DIR, { recursive: true });

    // Create config file if it doesn't exist
    try {
      await fs.access(CONFIG_FILE);
    } catch {
      await createDefaultConfig();
    }

    console.log();
    success('Byterover initialized successfully!');
    console.log();
    console.log(chalk.dim('  Storage path:'), chalk.cyan(TREE_DIR));
    console.log(chalk.dim('  Config path: '), chalk.cyan(CONFIG_FILE));
    console.log();
    console.log(chalk.bold('Next steps:'));
    console.log(`  ${chalk.dim('1.')} Add your first context:`);
    console.log(`     ${chalk.cyan('byterover curate auth jwt-flow --content "Your JWT implementation details..."')}`);
    console.log();
    console.log(`  ${chalk.dim('2.')} Or pipe content from a file:`);
    console.log(`     ${chalk.cyan('cat README.md | byterover curate docs readme')}`);
    console.log();
    console.log(`  ${chalk.dim('3.')} Search your contexts:`);
    console.log(`     ${chalk.cyan('byterover query "authentication"')}`);
    console.log();
  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the init command.
 */
export function createInitCommand(): Command {
  const command = new Command('init')
    .description('Initialize the Byterover context tree')
    .option('-f, --force', 'Reinitialize even if already exists')
    .action(initHandler);

  return command;
}
