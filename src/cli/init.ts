/**
 * BTR CLI - Init Command
 * Initializes the context tree storage directory.
 */

import { Command } from 'commander';
import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import chalk from 'chalk';
import { success, info, warn, handleError, confirm } from './utils.js';

const BTR_DIR = join(homedir(), '.btr');
const TREE_DIR = join(BTR_DIR, 'tree');
const CONFIG_FILE = join(BTR_DIR, 'config.json');

interface InitOptions {
  yes?: boolean;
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
 * Counts existing contexts in the tree directory.
 */
async function countExistingContexts(): Promise<{ domains: number; contexts: number }> {
  try {
    const entries = await fs.readdir(TREE_DIR, { withFileTypes: true });
    const domainDirs = entries.filter(e => e.isDirectory());
    let contextCount = 0;

    for (const domain of domainDirs) {
      const domainPath = join(TREE_DIR, domain.name);
      const files = await fs.readdir(domainPath);
      contextCount += files.filter(f => f.endsWith('.json')).length;
    }

    return { domains: domainDirs.length, contexts: contextCount };
  } catch {
    return { domains: 0, contexts: 0 };
  }
}

/**
 * Removes the BTR directory and all its contents.
 */
async function removeExistingData(): Promise<void> {
  await fs.rm(BTR_DIR, { recursive: true, force: true });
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
    const exists = await directoryExists(BTR_DIR);

    if (exists) {
      // Check for existing contexts
      const { domains, contexts } = await countExistingContexts();

      console.log();
      warn('BTR is already initialized.');
      console.log();

      if (contexts > 0) {
        console.log(chalk.dim('  Existing data:'), chalk.yellow(`${contexts} contexts in ${domains} domains`));
      } else {
        console.log(chalk.dim('  Existing data:'), chalk.dim('No contexts found'));
      }
      console.log(chalk.dim('  Storage path:'), chalk.cyan(TREE_DIR));
      console.log();

      // Ask for confirmation unless --yes is provided
      if (!options.yes) {
        const message = contexts > 0
          ? chalk.red.bold('Reinitializing will DELETE all existing contexts. Continue?')
          : chalk.yellow('Reinitialize BTR? This will reset the configuration.');

        const confirmed = await confirm(message);

        if (!confirmed) {
          info('Initialization cancelled.');
          return;
        }
      }

      console.log();
      info('Reinitializing BTR...');

      // Remove existing data
      await removeExistingData();
    }

    // Create directories
    await fs.mkdir(TREE_DIR, { recursive: true });

    // Create fresh config file
    await createDefaultConfig();

    console.log();
    success('BTR initialized successfully!');
    console.log();
    console.log(chalk.dim('  Storage path:'), chalk.cyan(TREE_DIR));
    console.log(chalk.dim('  Config path: '), chalk.cyan(CONFIG_FILE));
    console.log();
    console.log(chalk.bold('Next steps:'));
    console.log(`  ${chalk.dim('1.')} Add your first context:`);
    console.log(`     ${chalk.cyan('btr curate auth jwt-flow --content "Your JWT implementation details..."')}`);
    console.log();
    console.log(`  ${chalk.dim('2.')} Or pipe content from a file:`);
    console.log(`     ${chalk.cyan('cat README.md | btr curate docs readme')}`);
    console.log();
    console.log(`  ${chalk.dim('3.')} Search your contexts:`);
    console.log(`     ${chalk.cyan('btr query "authentication"')}`);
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
    .description('Initialize the BTR context tree')
    .option('-y, --yes', 'Skip confirmation prompt when reinitializing')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# First-time initialization')}
  $ btr init

  ${chalk.dim('# Reinitialize (will prompt for confirmation)')}
  $ btr init

  ${chalk.dim('# Reinitialize without confirmation (for scripts)')}
  $ btr init --yes
`)
    .action(initHandler);

  return command;
}
