#!/usr/bin/env node
/**
 * Byterover CLI - Main Entry Point
 * Context Intelligence for AI-Assisted Development
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { createInitCommand } from './init.js';
import { createCurateCommand } from './curate.js';
import { createQueryCommand } from './query.js';
import { createListCommand } from './list.js';
import { createGetCommand } from './get.js';
import { createDeleteCommand } from './delete.js';
import { createStatsCommand } from './stats.js';
import { createServeCommand } from './serve.js';
import { createSetupCommand } from './setup.js';
import { createAgentCommand } from './agent.js';

// Package version - updated manually or via build process
const VERSION = '1.0.0';

/**
 * Creates and configures the main CLI program.
 */
function createProgram(): Command {
  const program = new Command();

  program
    .name('byterover')
    .description('Context Intelligence for AI-Assisted Development')
    .version(VERSION, '-V, --version', 'Output the version number')
    .addHelpText('beforeAll', `
${chalk.bold.cyan('Byterover')} - Context Intelligence for AI-Assisted Development
`)
    .addHelpText('afterAll', `
${chalk.bold('Quick Start:')}

  ${chalk.dim('1.')} Initialize Byterover:
     ${chalk.cyan('$ byterover init')}

  ${chalk.dim('2.')} Add your first context:
     ${chalk.cyan('$ byterover curate auth jwt-flow --content "Your JWT implementation..."')}

  ${chalk.dim('3.')} Search your contexts:
     ${chalk.cyan('$ byterover query "authentication"')}

${chalk.bold('Learn More:')}

  Documentation: ${chalk.cyan('https://github.com/byterover/byterover')}
  Report Issues: ${chalk.cyan('https://github.com/byterover/byterover/issues')}
`);

  // Register all commands
  program.addCommand(createInitCommand());
  program.addCommand(createCurateCommand());
  program.addCommand(createQueryCommand());
  program.addCommand(createListCommand());
  program.addCommand(createGetCommand());
  program.addCommand(createDeleteCommand());
  program.addCommand(createStatsCommand());
  program.addCommand(createServeCommand());
  program.addCommand(createSetupCommand());
  program.addCommand(createAgentCommand());

  return program;
}

/**
 * Main entry point.
 */
async function main(): Promise<void> {
  const program = createProgram();

  // Handle no arguments - show help
  if (process.argv.length <= 2) {
    program.outputHelp();
    return;
  }

  try {
    await program.parseAsync(process.argv);
  } catch (err) {
    // Commander handles most errors, but catch any uncaught ones
    if (err instanceof Error) {
      console.error(chalk.red('Error:'), err.message);
      if (process.env.DEBUG) {
        console.error(chalk.dim(err.stack));
      }
    }
    process.exit(1);
  }
}

// Run the CLI
main().catch((err) => {
  console.error(chalk.red('Unexpected error:'), err);
  process.exit(1);
});
