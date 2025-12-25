/**
 * Byterover CLI - Setup Command
 * Auto-configures Byterover integrations for Cursor and Claude Code.
 */

import { Command } from 'commander';
import {
  accessSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  copyFileSync,
} from 'node:fs';
import { homedir, platform } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import chalk from 'chalk';
import { success, info, warn, confirm } from './utils.js';

// ESM __dirname equivalent
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ============================================================================
// Types
// ============================================================================

interface SetupOptions {
  auto?: boolean;
  dryRun?: boolean;
  noCursor?: boolean;
  noClaude?: boolean;
  noSkills?: boolean;
}

interface McpConfig {
  mcpServers?: Record<string, McpServerConfig>;
  [key: string]: unknown;
}

interface McpServerConfig {
  command: string;
  args: string[];
  [key: string]: unknown;
}

interface SetupResult {
  name: string;
  status: 'success' | 'skipped' | 'error';
  message: string;
}

// ============================================================================
// Configuration Paths
// ============================================================================

/**
 * Gets the Cursor MCP configuration path.
 * Same for all platforms: ~/.cursor/mcp.json
 */
function getCursorConfigPath(): string {
  return join(homedir(), '.cursor', 'mcp.json');
}

/**
 * Gets the Claude Desktop configuration path.
 * Platform-specific paths.
 */
function getClaudeConfigPath(): string {
  const currentPlatform = platform();

  switch (currentPlatform) {
    case 'darwin':
      return join(
        homedir(),
        'Library',
        'Application Support',
        'Claude',
        'claude_desktop_config.json'
      );
    case 'linux':
      return join(homedir(), '.config', 'Claude', 'claude_desktop_config.json');
    case 'win32': {
      const appData = process.env.APPDATA || join(homedir(), 'AppData', 'Roaming');
      return join(appData, 'Claude', 'claude_desktop_config.json');
    }
    default:
      // Fallback to Linux path for unknown platforms
      return join(homedir(), '.config', 'Claude', 'claude_desktop_config.json');
  }
}

/**
 * Gets the skills source directory (bundled with byterover).
 */
function getSkillsSourcePath(): string {
  // __dirname equivalent for ESM - go up from dist/cli to find .claude/skills
  return join(__dirname, '..', '..', '.claude', 'skills');
}

/**
 * Gets the skills destination directory (current project).
 */
function getSkillsDestPath(): string {
  return join(process.cwd(), '.claude', 'skills');
}

// ============================================================================
// Detection Functions
// ============================================================================

/**
 * Checks if a file or directory exists.
 */
function exists(filePath: string): boolean {
  try {
    accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks if Cursor is installed by looking for config directory.
 */
function detectCursor(): { installed: boolean; configPath: string } {
  const configPath = getCursorConfigPath();
  const cursorDir = dirname(configPath);
  const installed = exists(cursorDir);
  return { installed, configPath };
}

/**
 * Checks if Claude Desktop is installed by looking for config directory.
 */
function detectClaude(): { installed: boolean; configPath: string } {
  const configPath = getClaudeConfigPath();
  const claudeDir = dirname(configPath);
  const installed = exists(claudeDir);
  return { installed, configPath };
}

// ============================================================================
// Configuration Functions
// ============================================================================

/**
 * The MCP server configuration to add.
 */
const BYTEROVER_MCP_CONFIG: McpServerConfig = {
  command: 'byterover',
  args: ['serve'],
};

/**
 * Reads an existing MCP config file, or returns an empty config.
 */
function readMcpConfig(configPath: string): McpConfig {
  try {
    if (exists(configPath)) {
      const content = readFileSync(configPath, 'utf-8');
      return JSON.parse(content) as McpConfig;
    }
  } catch {
    // If parsing fails, we'll start fresh
    warn(`Could not parse existing config at ${configPath}, will create new config`);
  }
  return {};
}

/**
 * Writes MCP config to a file.
 */
function writeMcpConfig(configPath: string, config: McpConfig): void {
  const dir = dirname(configPath);
  if (!exists(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * Adds Byterover MCP server to a config.
 */
function addByteroverToConfig(config: McpConfig): { config: McpConfig; alreadyExists: boolean } {
  const mcpServers = config.mcpServers || {};

  if (mcpServers.byterover) {
    return { config, alreadyExists: true };
  }

  return {
    config: {
      ...config,
      mcpServers: {
        ...mcpServers,
        byterover: BYTEROVER_MCP_CONFIG,
      },
    },
    alreadyExists: false,
  };
}

/**
 * Configures an MCP client (Cursor or Claude).
 */
function configureMcpClient(
  name: string,
  configPath: string,
  dryRun: boolean
): SetupResult {
  try {
    const existingConfig = readMcpConfig(configPath);
    const { config: newConfig, alreadyExists } = addByteroverToConfig(existingConfig);

    if (alreadyExists) {
      return {
        name,
        status: 'skipped',
        message: 'Byterover already configured',
      };
    }

    if (dryRun) {
      return {
        name,
        status: 'success',
        message: `Would add Byterover to ${configPath}`,
      };
    }

    writeMcpConfig(configPath, newConfig);
    return {
      name,
      status: 'success',
      message: `Added Byterover to ${configPath}`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      name,
      status: 'error',
      message: `Failed to configure: ${message}`,
    };
  }
}

// ============================================================================
// Skills Installation
// ============================================================================

/**
 * Copies a directory recursively.
 */
function copyDirSync(src: string, dest: string): void {
  // Create destination directory
  if (!exists(dest)) {
    mkdirSync(dest, { recursive: true });
  }

  const entries = readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Installs Claude Code skills to the current project.
 */
function installSkills(dryRun: boolean): SetupResult {
  try {
    const srcPath = getSkillsSourcePath();
    const destPath = getSkillsDestPath();

    if (!exists(srcPath)) {
      return {
        name: 'Claude Code Skills',
        status: 'error',
        message: `Skills source not found at ${srcPath}`,
      };
    }

    if (dryRun) {
      const skills = readdirSync(srcPath);
      return {
        name: 'Claude Code Skills',
        status: 'success',
        message: `Would install ${skills.length} skills to ${destPath}`,
      };
    }

    copyDirSync(srcPath, destPath);

    const skills = readdirSync(srcPath);
    return {
      name: 'Claude Code Skills',
      status: 'success',
      message: `Installed ${skills.length} skills to ${destPath}`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      name: 'Claude Code Skills',
      status: 'error',
      message: `Failed to install skills: ${message}`,
    };
  }
}

// ============================================================================
// Setup Handler
// ============================================================================

/**
 * Prints a result with appropriate styling.
 */
function printResult(result: SetupResult): void {
  const icon = result.status === 'success' ? chalk.green('OK') :
               result.status === 'skipped' ? chalk.yellow('SKIP') :
               chalk.red('ERR');
  const message = result.status === 'error' ? chalk.red(result.message) :
                  result.status === 'skipped' ? chalk.yellow(result.message) :
                  chalk.green(result.message);

  console.log(`  [${icon}] ${chalk.bold(result.name)}: ${message}`);
}

/**
 * Main setup handler.
 */
async function setupHandler(options: SetupOptions): Promise<void> {
  console.log();
  console.log(chalk.bold.cyan('Byterover Setup'));
  console.log(chalk.dim('Auto-configuring integrations...'));
  console.log();

  if (options.dryRun) {
    info('Dry run mode - no changes will be made');
    console.log();
  }

  const results: SetupResult[] = [];

  // Detect installations
  const cursor = detectCursor();
  const claude = detectClaude();

  // Show detection results
  console.log(chalk.bold('Detection:'));
  console.log(`  Cursor:       ${cursor.installed ? chalk.green('Found') : chalk.dim('Not found')}`);
  console.log(`  Claude Code:  ${claude.installed ? chalk.green('Found') : chalk.dim('Not found')}`);
  console.log();

  // Interactive confirmation (unless --auto)
  if (!options.auto && !options.dryRun) {
    const actions: string[] = [];
    if (cursor.installed && !options.noCursor) {
      actions.push('Configure Cursor MCP');
    }
    if (claude.installed && !options.noClaude) {
      actions.push('Configure Claude Desktop MCP');
    }
    if (!options.noSkills) {
      actions.push('Install Claude Code Skills');
    }

    if (actions.length === 0) {
      warn('No actions to perform. Use --help to see available options.');
      return;
    }

    console.log(chalk.bold('Actions to perform:'));
    for (const action of actions) {
      console.log(`  ${chalk.dim('-')} ${action}`);
    }
    console.log();

    const proceed = await confirm('Proceed with setup?');
    if (!proceed) {
      info('Setup cancelled.');
      return;
    }
    console.log();
  }

  // Configure Cursor
  if (!options.noCursor) {
    if (cursor.installed) {
      const result = configureMcpClient('Cursor', cursor.configPath, options.dryRun || false);
      results.push(result);
    } else {
      results.push({
        name: 'Cursor',
        status: 'skipped',
        message: 'Not installed',
      });
    }
  }

  // Configure Claude Desktop
  if (!options.noClaude) {
    if (claude.installed) {
      const result = configureMcpClient('Claude Desktop', claude.configPath, options.dryRun || false);
      results.push(result);
    } else {
      results.push({
        name: 'Claude Desktop',
        status: 'skipped',
        message: 'Not installed',
      });
    }
  }

  // Install skills
  if (!options.noSkills) {
    const result = installSkills(options.dryRun || false);
    results.push(result);
  }

  // Print results
  console.log(chalk.bold('Results:'));
  for (const result of results) {
    printResult(result);
  }
  console.log();

  // Summary
  const successCount = results.filter((r) => r.status === 'success').length;
  const errorCount = results.filter((r) => r.status === 'error').length;

  if (errorCount > 0) {
    warn(`Setup completed with ${errorCount} error(s).`);
  } else if (successCount > 0) {
    success('Setup completed successfully!');
  } else {
    info('No changes made.');
  }

  // Next steps
  if (successCount > 0 && !options.dryRun) {
    console.log();
    console.log(chalk.bold('Next steps:'));
    console.log(`  ${chalk.dim('1.')} Restart Cursor and/or Claude Desktop to apply changes`);
    console.log(`  ${chalk.dim('2.')} Use the Byterover MCP tools in your AI assistant`);
    console.log();
  }
}

// ============================================================================
// Command Export
// ============================================================================

/**
 * Creates the setup command.
 */
export function createSetupCommand(): Command {
  const command = new Command('setup')
    .description('Auto-configure Byterover integrations')
    .option('--auto', 'Run non-interactively (no prompts)')
    .option('--dry-run', 'Preview changes without applying them')
    .option('--no-cursor', 'Skip Cursor configuration')
    .option('--no-claude', 'Skip Claude Desktop configuration')
    .option('--no-skills', 'Skip Claude Code skills installation')
    .addHelpText('after', `
${chalk.bold('Examples:')}

  ${chalk.dim('# Interactive setup')}
  $ byterover setup

  ${chalk.dim('# Non-interactive setup')}
  $ byterover setup --auto

  ${chalk.dim('# Preview changes only')}
  $ byterover setup --dry-run

  ${chalk.dim('# Configure only Cursor')}
  $ byterover setup --no-claude --no-skills

  ${chalk.dim('# Configure only Claude Desktop')}
  $ byterover setup --no-cursor --no-skills

${chalk.bold('Configuration Paths:')}

  Cursor:         ${chalk.cyan('~/.cursor/mcp.json')}
  Claude (macOS): ${chalk.cyan('~/Library/Application Support/Claude/claude_desktop_config.json')}
  Claude (Linux): ${chalk.cyan('~/.config/Claude/claude_desktop_config.json')}
  Claude (Win):   ${chalk.cyan('%APPDATA%\\Claude\\claude_desktop_config.json')}

${chalk.bold('MCP Configuration Added:')}

  ${chalk.dim('{')}
    ${chalk.cyan('"mcpServers"')}: {
      ${chalk.cyan('"byterover"')}: {
        ${chalk.cyan('"command"')}: "byterover",
        ${chalk.cyan('"args"')}: ["serve"]
      }
    }
  ${chalk.dim('}')}
`)
    .action(setupHandler);

  return command;
}
