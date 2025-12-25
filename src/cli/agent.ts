/**
 * Byterover CLI - Agent Command
 * Runs the Byterover AI agent for intelligent context search.
 */

import { Command } from 'commander';
import chalk from 'chalk';
import { error, info, success, handleError, formatDuration } from './utils.js';

interface AgentOptions {
  interactive?: boolean;
  verbose?: boolean;
  model?: string;
  maxTokens?: string;
  sessionId?: string;
}

/**
 * Checks if the ANTHROPIC_API_KEY environment variable is set.
 * Returns true if set, false otherwise.
 */
function checkApiKey(): boolean {
  if (!process.env.ANTHROPIC_API_KEY) {
    error('ANTHROPIC_API_KEY environment variable is not set.');
    console.log();
    console.log(chalk.dim('To use the Byterover agent, set your Anthropic API key:'));
    console.log();
    console.log(`  ${chalk.cyan('export ANTHROPIC_API_KEY="your-api-key"')}`);
    console.log();
    console.log(chalk.dim('Get an API key at: https://console.anthropic.com/'));
    return false;
  }
  return true;
}

/**
 * Handles the agent command.
 */
async function agentHandler(promptParts: string[], options: AgentOptions): Promise<void> {
  try {
    // Check for API key
    if (!checkApiKey()) {
      process.exit(1);
    }

    // Dynamic import to avoid loading agent dependencies unless needed
    const { runByteroverAgent, runInteractiveAgent } = await import('../agent/byterover-agent.js');

    // Build agent options
    const agentOptions: {
      verbose?: boolean;
      model?: string;
      maxTokens?: number;
      sessionId?: string;
    } = {};

    if (options.verbose) {
      agentOptions.verbose = true;
    }

    if (options.model) {
      agentOptions.model = options.model;
    }

    if (options.maxTokens) {
      const tokens = parseInt(options.maxTokens, 10);
      if (isNaN(tokens) || tokens < 1) {
        throw new Error('maxTokens must be a positive number');
      }
      agentOptions.maxTokens = tokens;
    }

    if (options.sessionId) {
      agentOptions.sessionId = options.sessionId;
    }

    // Interactive mode
    if (options.interactive) {
      info('Starting interactive agent session...');
      console.log();
      await runInteractiveAgent(agentOptions);
      return;
    }

    // Single prompt mode
    const prompt = promptParts.join(' ').trim();

    if (!prompt) {
      error('Please provide a prompt or use --interactive mode.');
      console.log();
      console.log(chalk.dim('Examples:'));
      console.log(`  ${chalk.cyan('byterover agent "How does authentication work?"')}`);
      console.log(`  ${chalk.cyan('byterover agent --interactive')}`);
      process.exit(1);
    }

    if (options.verbose) {
      info(`Running agent with prompt: "${prompt}"`);
      console.log();
    }

    const result = await runByteroverAgent(prompt, agentOptions);

    // Display the response
    console.log();
    console.log(chalk.bold('Response:'));
    console.log(chalk.dim('\u2500'.repeat(40)));
    console.log();
    console.log(result.response);
    console.log();

    // Display metadata
    const duration = formatDuration(result.durationMs);
    const toolCalls = result.toolCallCount;
    const contexts = result.contextIds.length;

    success(
      `Completed in ${duration} | ${toolCalls} tool call${toolCalls !== 1 ? 's' : ''} | ${contexts} context${contexts !== 1 ? 's' : ''} retrieved`
    );

    if (result.contextIds.length > 0 && options.verbose) {
      console.log();
      console.log(chalk.dim('Context IDs:'));
      for (const id of result.contextIds) {
        console.log(chalk.dim(`  - ${id}`));
      }
    }
  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the agent command.
 */
export function createAgentCommand(): Command {
  const command = new Command('agent')
    .description('Run the Byterover AI agent for intelligent context search')
    .argument('[prompt...]', 'The prompt to send to the agent')
    .option('-i, --interactive', 'Run in interactive REPL mode')
    .option('-v, --verbose', 'Enable verbose logging')
    .option('-m, --model <model>', 'Model to use (default: claude-sonnet-4-20250514)')
    .option('-t, --max-tokens <number>', 'Maximum tokens in response (default: 4096)')
    .option('-s, --session <id>', 'Session ID to continue a conversation')
    .addHelpText('after', `
${chalk.bold('Environment Variables:')}

  ${chalk.cyan('ANTHROPIC_API_KEY')}  Your Anthropic API key (required)

${chalk.bold('Examples:')}

  ${chalk.dim('# Ask a question')}
  $ byterover agent "How does authentication work in this project?"

  ${chalk.dim('# Multi-word prompts')}
  $ byterover agent What are the API endpoints for user management

  ${chalk.dim('# Interactive mode for multi-turn conversations')}
  $ byterover agent --interactive

  ${chalk.dim('# With verbose logging')}
  $ byterover agent "Show me database patterns" --verbose

  ${chalk.dim('# Continue a previous session')}
  $ byterover agent --interactive --session abc123

  ${chalk.dim('# Use a specific model')}
  $ byterover agent "Explain the caching strategy" --model claude-sonnet-4-20250514

${chalk.bold('Interactive Commands:')}

  When in interactive mode, you can use these commands:

  ${chalk.cyan('help')}     - Show available commands
  ${chalk.cyan('clear')}    - Clear conversation history
  ${chalk.cyan('session')}  - Show current session info
  ${chalk.cyan('exit')}     - Exit the interactive session
`)
    .action(agentHandler);

  return command;
}
