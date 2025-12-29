/**
 * BTR CLI - Serve Command
 * Starts the MCP server for Claude Code, Cursor, and other MCP-compatible clients.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { info, error, handleError } from './utils.js';

interface ServeOptions {
  port?: string;
  verbose?: boolean;
}

/**
 * Handles the serve command.
 * This will start the MCP stdio server for Cursor integration.
 */
async function serveHandler(options: ServeOptions): Promise<void> {
  try {
    if (options.verbose) {
      info('Verbose mode enabled');
    }
    info('Starting BTR MCP server...');

    // Dynamic import to avoid loading MCP dependencies unless needed
    const { createStdioMcpServer } = await import('../mcp/server.js');

    // Start the server
    await createStdioMcpServer();
  } catch (err) {
    if (err instanceof Error && err.message.includes('Cannot find module')) {
      error('MCP server module not found.');
      console.log();
      console.log(chalk.dim('The MCP server will be available after Phase 2 implementation.'));
      console.log(chalk.dim('For now, you can use the CLI commands directly.'));
      console.log();
      console.log('Available commands:');
      console.log(`  ${chalk.cyan('btr init')}     - Initialize the context tree`);
      console.log(`  ${chalk.cyan('btr curate')}   - Add or update context`);
      console.log(`  ${chalk.cyan('btr query')}    - Search for contexts`);
      console.log(`  ${chalk.cyan('btr list')}     - List domains and topics`);
      console.log(`  ${chalk.cyan('btr get')}      - Get a specific context`);
      console.log(`  ${chalk.cyan('btr stats')}    - Show usage statistics`);
      process.exit(1);
    }
    handleError(err);
  }
}

/**
 * Creates the serve command.
 */
export function createServeCommand(): Command {
  const command = new Command('serve')
    .description('Start the MCP server for Claude Code, Cursor, and other MCP clients')
    .option('-v, --verbose', 'Enable verbose logging')
    .addHelpText('after', `
The MCP server provides integration with Claude Code, Cursor, and other MCP-compatible clients.

${chalk.bold('Quick Setup:')}

  ${chalk.dim('# Run btr setup to auto-configure all detected clients')}
  $ btr setup

${chalk.bold('Configuration for Claude Code (~/.claude.json):')}

  ${chalk.dim('{')}
    ${chalk.cyan('"mcpServers"')}: {
      ${chalk.cyan('"btr"')}: {
        ${chalk.cyan('"type"')}: "stdio",
        ${chalk.cyan('"command"')}: "btr",
        ${chalk.cyan('"args"')}: ["serve"]
      }
    }
  ${chalk.dim('}')}

  ${chalk.dim('# Or use the Claude CLI:')}
  $ claude mcp add --transport stdio btr -- btr serve

${chalk.bold('Configuration for Cursor (~/.cursor/mcp.json):')}

  ${chalk.dim('{')}
    ${chalk.cyan('"mcpServers"')}: {
      ${chalk.cyan('"btr"')}: {
        ${chalk.cyan('"command"')}: "btr",
        ${chalk.cyan('"args"')}: ["serve"]
      }
    }
  ${chalk.dim('}')}

${chalk.bold('Available MCP Tools:')}

  ${chalk.cyan('curate_context')}    - Add or update context
  ${chalk.cyan('query_context')}     - Search for contexts
  ${chalk.cyan('get_context')}       - Get a specific context
  ${chalk.cyan('list_contexts')}     - List domains and topics

${chalk.bold('Examples:')}

  ${chalk.dim('# Start the MCP server')}
  $ btr serve

  ${chalk.dim('# Start with verbose logging')}
  $ btr serve --verbose
`)
    .action(serveHandler);

  return command;
}
