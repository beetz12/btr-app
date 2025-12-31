/**
 * BTR CLI - Setup Command
 * Auto-configures BTR integrations for Cursor and Claude Code.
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
  force?: boolean;
  noCursor?: boolean;
  noClaude?: boolean;
  noClaudeDesktop?: boolean;
  noSkills?: boolean;
  noHooks?: boolean;
}

interface ClaudeSettings {
  hooks?: Record<string, unknown[]>;
  [key: string]: unknown;
}

interface McpConfig {
  mcpServers?: Record<string, McpServerConfig>;
  [key: string]: unknown;
}

interface McpServerConfig {
  type?: string;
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
 * Gets the Claude Code configuration path.
 * Claude Code uses ~/.claude.json on all platforms.
 */
function getClaudeCodeConfigPath(): string {
  return join(homedir(), '.claude.json');
}

/**
 * Gets the Claude Desktop configuration path.
 * Platform-specific paths.
 */
function getClaudeDesktopConfigPath(): string {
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

/**
 * Gets the settings source path (bundled with byterover).
 */
function getSettingsSourcePath(): string {
  // __dirname equivalent for ESM - go up from dist/cli to find .claude/settings.json
  return join(__dirname, '..', '..', '.claude', 'settings.json');
}

/**
 * Gets the project settings destination path (current project).
 */
function getProjectSettingsPath(): string {
  return join(process.cwd(), '.claude', 'settings.json');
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
 * Checks if Claude Code is installed by looking for ~/.claude.json or ~/.claude directory.
 */
function detectClaudeCode(): { installed: boolean; configPath: string } {
  const configPath = getClaudeCodeConfigPath();
  // Claude Code creates ~/.claude/ directory when installed
  const claudeCodeDir = join(homedir(), '.claude');
  const installed = exists(claudeCodeDir) || exists(configPath);
  return { installed, configPath };
}

/**
 * Checks if Claude Desktop is installed by looking for config directory.
 */
function detectClaudeDesktop(): { installed: boolean; configPath: string } {
  const configPath = getClaudeDesktopConfigPath();
  const claudeDir = dirname(configPath);
  const installed = exists(claudeDir);
  return { installed, configPath };
}

// ============================================================================
// Configuration Functions
// ============================================================================

/**
 * The MCP server configuration to add for Cursor/Claude Desktop.
 */
const BTR_MCP_CONFIG: McpServerConfig = {
  command: 'btr',
  args: ['serve'],
};

/**
 * The MCP server configuration for Claude Code (requires type: "stdio").
 */
const BTR_MCP_CONFIG_CLAUDE_CODE: McpServerConfig = {
  type: 'stdio',
  command: 'btr',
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
 * Adds BTR MCP server to a config.
 */
function addBtrToConfig(
  config: McpConfig,
  isClaudeCode: boolean = false
): { config: McpConfig; alreadyExists: boolean } {
  const mcpServers = config.mcpServers || {};

  if (mcpServers.btr) {
    return { config, alreadyExists: true };
  }

  const serverConfig = isClaudeCode ? BTR_MCP_CONFIG_CLAUDE_CODE : BTR_MCP_CONFIG;

  return {
    config: {
      ...config,
      mcpServers: {
        ...mcpServers,
        btr: serverConfig,
      },
    },
    alreadyExists: false,
  };
}

/**
 * Configures an MCP client (Cursor, Claude Code, or Claude Desktop).
 */
function configureMcpClient(
  name: string,
  configPath: string,
  dryRun: boolean,
  isClaudeCode: boolean = false
): SetupResult {
  try {
    const existingConfig = readMcpConfig(configPath);
    const { config: newConfig, alreadyExists } = addBtrToConfig(existingConfig, isClaudeCode);

    if (alreadyExists) {
      return {
        name,
        status: 'skipped',
        message: 'BTR already configured',
      };
    }

    if (dryRun) {
      return {
        name,
        status: 'success',
        message: `Would add BTR to ${configPath}`,
      };
    }

    writeMcpConfig(configPath, newConfig);
    return {
      name,
      status: 'success',
      message: `Added BTR to ${configPath}`,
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
// Hooks Installation
// ============================================================================

/**
 * Reads source settings.json (bundled with BTR).
 */
function readSourceSettings(): ClaudeSettings | null {
  try {
    const srcPath = getSettingsSourcePath();
    if (exists(srcPath)) {
      const content = readFileSync(srcPath, 'utf-8');
      return JSON.parse(content) as ClaudeSettings;
    }
  } catch {
    // Source settings not available
  }
  return null;
}

/**
 * Reads existing project settings.json.
 */
function readProjectSettings(settingsPath: string): ClaudeSettings {
  try {
    if (exists(settingsPath)) {
      const content = readFileSync(settingsPath, 'utf-8');
      return JSON.parse(content) as ClaudeSettings;
    }
  } catch {
    // If parsing fails, we'll start fresh
    warn(`Could not parse existing settings at ${settingsPath}, will create new config`);
  }
  return {};
}

/**
 * Merges BTR hooks into existing settings, preserving other settings.
 */
function mergeSettings(existing: ClaudeSettings, source: ClaudeSettings): ClaudeSettings {
  const merged = { ...existing };

  // Merge hooks - BTR hooks are additive
  if (source.hooks) {
    merged.hooks = merged.hooks || {};
    for (const [eventName, hooks] of Object.entries(source.hooks)) {
      // For Stop hooks, we replace (only want one BTR Stop hook)
      // For other hooks, we could merge, but for now we just set them
      merged.hooks[eventName] = hooks;
    }
  }

  return merged;
}

/**
 * Installs Claude Code hooks configuration to the current project.
 */
function installHooksConfig(dryRun: boolean, force: boolean = false): SetupResult {
  try {
    const srcSettings = readSourceSettings();
    const destPath = getProjectSettingsPath();

    if (!srcSettings || !srcSettings.hooks) {
      return {
        name: 'Claude Code Hooks',
        status: 'skipped',
        message: 'No hooks configuration found in BTR package',
      };
    }

    const existingSettings = readProjectSettings(destPath);
    const mergedSettings = mergeSettings(existingSettings, srcSettings);

    // Check if hooks are already configured (same content) - skip check if force flag is set
    if (
      !force &&
      existingSettings.hooks &&
      JSON.stringify(existingSettings.hooks) === JSON.stringify(mergedSettings.hooks)
    ) {
      return {
        name: 'Claude Code Hooks',
        status: 'skipped',
        message: 'BTR hooks already configured',
      };
    }

    if (dryRun) {
      const hookCount = Object.keys(srcSettings.hooks).length;
      return {
        name: 'Claude Code Hooks',
        status: 'success',
        message: `Would install ${hookCount} hook(s) to ${destPath}`,
      };
    }

    // Ensure .claude directory exists
    const destDir = dirname(destPath);
    if (!exists(destDir)) {
      mkdirSync(destDir, { recursive: true });
    }

    // Write merged settings
    writeFileSync(destPath, JSON.stringify(mergedSettings, null, 2), 'utf-8');

    const hookCount = Object.keys(srcSettings.hooks).length;
    return {
      name: 'Claude Code Hooks',
      status: 'success',
      message: `Installed ${hookCount} hook(s) to ${destPath}`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      name: 'Claude Code Hooks',
      status: 'error',
      message: `Failed to install hooks: ${message}`,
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
  console.log(chalk.bold.cyan('BTR Setup'));
  console.log(chalk.dim('Auto-configuring integrations...'));
  console.log();

  if (options.dryRun) {
    info('Dry run mode - no changes will be made');
    console.log();
  }

  const results: SetupResult[] = [];

  // Detect installations
  const cursor = detectCursor();
  const claudeCode = detectClaudeCode();
  const claudeDesktop = detectClaudeDesktop();

  // Show detection results
  console.log(chalk.bold('Detection:'));
  console.log(`  Cursor:         ${cursor.installed ? chalk.green('Found') : chalk.dim('Not found')}`);
  console.log(`  Claude Code:    ${claudeCode.installed ? chalk.green('Found') : chalk.dim('Not found')}`);
  console.log(`  Claude Desktop: ${claudeDesktop.installed ? chalk.green('Found') : chalk.dim('Not found')}`);
  console.log();

  // Interactive confirmation (unless --auto)
  if (!options.auto && !options.dryRun) {
    const actions: string[] = [];
    if (cursor.installed && !options.noCursor) {
      actions.push('Configure Cursor MCP');
    }
    if (claudeCode.installed && !options.noClaude) {
      actions.push('Configure Claude Code MCP');
    }
    if (claudeDesktop.installed && !options.noClaudeDesktop) {
      actions.push('Configure Claude Desktop MCP');
    }
    if (!options.noSkills) {
      actions.push('Install Claude Code Skills');
    }
    if (!options.noHooks) {
      actions.push('Install Claude Code Hooks (proactive capture)');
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

  // Configure Claude Code
  if (!options.noClaude) {
    if (claudeCode.installed) {
      const result = configureMcpClient('Claude Code', claudeCode.configPath, options.dryRun || false, true);
      results.push(result);
    } else {
      results.push({
        name: 'Claude Code',
        status: 'skipped',
        message: 'Not installed',
      });
    }
  }

  // Configure Claude Desktop (for backward compatibility)
  if (!options.noClaudeDesktop) {
    if (claudeDesktop.installed) {
      const result = configureMcpClient('Claude Desktop', claudeDesktop.configPath, options.dryRun || false);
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

  // Install hooks
  if (!options.noHooks) {
    const result = installHooksConfig(options.dryRun || false, options.force || false);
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
    console.log(`  ${chalk.dim('1.')} Restart Cursor/Claude Code/Claude Desktop to apply changes`);
    console.log(`  ${chalk.dim('2.')} Use the BTR MCP tools in your AI assistant`);
    console.log();
    console.log(chalk.bold('Alternative - Manual Claude Code setup:'));
    console.log(`  ${chalk.dim('$')} claude mcp add --transport stdio btr -- btr serve`);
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
    .description('Auto-configure BTR integrations for Cursor, Claude Code, and Claude Desktop')
    .option('--auto', 'Run non-interactively (no prompts)')
    .option('--dry-run', 'Preview changes without applying them')
    .option('--force', 'Force update hooks even if already configured')
    .option('--no-cursor', 'Skip Cursor configuration')
    .option('--no-claude', 'Skip Claude Code configuration')
    .option('--no-claude-desktop', 'Skip Claude Desktop configuration')
    .option('--no-skills', 'Skip Claude Code skills installation')
    .option('--no-hooks', 'Skip Claude Code hooks installation')
    .addHelpText('after', `
${chalk.bold('Examples:')}

  ${chalk.dim('# Interactive setup (configures all detected clients)')}
  $ btr setup

  ${chalk.dim('# Non-interactive setup')}
  $ btr setup --auto

  ${chalk.dim('# Preview changes only')}
  $ btr setup --dry-run

  ${chalk.dim('# Configure only Cursor')}
  $ btr setup --no-claude --no-claude-desktop --no-skills

  ${chalk.dim('# Configure only Claude Code')}
  $ btr setup --no-cursor --no-claude-desktop --no-skills

  ${chalk.dim('# Skip hooks installation')}
  $ btr setup --auto --no-hooks

${chalk.bold('Configuration Paths:')}

  Cursor:            ${chalk.cyan('~/.cursor/mcp.json')}
  Claude Code:       ${chalk.cyan('~/.claude.json')}
  Claude Desktop:
    macOS:           ${chalk.cyan('~/Library/Application Support/Claude/claude_desktop_config.json')}
    Linux:           ${chalk.cyan('~/.config/Claude/claude_desktop_config.json')}
    Windows:         ${chalk.cyan('%APPDATA%\\Claude\\claude_desktop_config.json')}

${chalk.bold('MCP Configuration Added:')}

  ${chalk.dim('For Cursor/Claude Desktop:')}
  ${chalk.dim('{')}
    ${chalk.cyan('"mcpServers"')}: {
      ${chalk.cyan('"btr"')}: {
        ${chalk.cyan('"command"')}: "btr",
        ${chalk.cyan('"args"')}: ["serve"]
      }
    }
  ${chalk.dim('}')}

  ${chalk.dim('For Claude Code (~/.claude.json):')}
  ${chalk.dim('{')}
    ${chalk.cyan('"mcpServers"')}: {
      ${chalk.cyan('"btr"')}: {
        ${chalk.cyan('"type"')}: "stdio",
        ${chalk.cyan('"command"')}: "btr",
        ${chalk.cyan('"args"')}: ["serve"]
      }
    }
  ${chalk.dim('}')}

${chalk.bold('Claude Code Hooks:')}

  BTR installs a Stop hook that enables proactive context capture.
  After Claude finishes implementing a pattern, it will offer to save
  valuable context to BTR for future reuse.

  ${chalk.dim('Hook location: .claude/settings.json')}

${chalk.bold('Manual Claude Code Setup:')}

  ${chalk.dim('# Alternative: use Claude CLI to add the MCP server')}
  $ claude mcp add --transport stdio btr -- btr serve
`)
    .action(setupHandler);

  return command;
}
