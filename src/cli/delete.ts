/**
 * Byterover CLI - Delete Command
 * Deletes a context from the tree.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import { ContextNotFoundError } from '../core/errors.js';
import {
  success,
  warn,
  info,
  handleError,
  confirm,
} from './utils.js';

interface DeleteOptions {
  yes?: boolean;
}

/**
 * Handles the delete command.
 */
async function deleteHandler(
  domain: string,
  topic: string,
  options: DeleteOptions
): Promise<void> {
  try {
    const tree = createContextTree();
    await tree.initialize();

    // Check if context exists first
    const context = await tree.get(domain, topic);

    if (!context) {
      throw new ContextNotFoundError(domain, topic);
    }

    // Ask for confirmation unless --yes flag is provided
    if (!options.yes) {
      console.log();
      console.log(chalk.bold('About to delete:'));
      console.log(chalk.dim('  Domain: '), chalk.cyan(context.domain));
      console.log(chalk.dim('  Topic:  '), chalk.cyan(context.topic));
      console.log(chalk.dim('  ID:     '), context.id);
      console.log(chalk.dim('  Uses:   '), context.metadata.usageCount);

      if (context.metadata.tags.length > 0) {
        console.log(chalk.dim('  Tags:   '), context.metadata.tags.join(', '));
      }

      console.log();

      const confirmed = await confirm(
        chalk.yellow('Are you sure you want to delete this context?')
      );

      if (!confirmed) {
        info('Deletion cancelled.');
        return;
      }
    }

    // Perform deletion
    const deleted = await tree.delete(domain, topic);

    if (deleted) {
      console.log();
      success(`Deleted context: ${chalk.cyan(domain)}/${chalk.cyan(topic)}`);
    } else {
      warn('Context was not found (may have been deleted already).');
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
 * Creates the delete command.
 */
export function createDeleteCommand(): Command {
  const command = new Command('delete')
    .description('Delete a context from the tree')
    .argument('<domain>', 'Domain of the context')
    .argument('<topic>', 'Topic of the context')
    .option('-y, --yes', 'Skip confirmation prompt')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Delete with confirmation')}
  $ byterover delete auth jwt-flow

  ${chalk.dim('# Delete without confirmation')}
  $ byterover delete auth jwt-flow --yes
`)
    .action(deleteHandler);

  return command;
}
