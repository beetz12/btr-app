/**
 * Byterover CLI - Curate Command
 * Adds or updates context in the context tree.
 */

import { Command } from 'commander';
import { promises as fs } from 'node:fs';
import chalk from 'chalk';
import { createContextTree } from '../core/context-tree.js';
import { success, error, info, readStdin, handleError, truncate } from './utils.js';

interface CurateOptions {
  content?: string;
  tags?: string;
  file?: string;
  language?: string;
  source?: string;
}

/**
 * Parses comma-separated tags.
 */
function parseTags(tagsStr: string | undefined): string[] {
  if (!tagsStr) {
    return [];
  }
  return tagsStr
    .split(',')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);
}

/**
 * Reads content from file.
 */
async function readFromFile(filePath: string): Promise<string> {
  try {
    return await fs.readFile(filePath, 'utf-8');
  } catch (err) {
    if (err instanceof Error && 'code' in err && (err as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new Error(`File not found: ${filePath}`);
    }
    throw err;
  }
}

/**
 * Handles the curate command.
 */
async function curateHandler(
  domain: string,
  topic: string,
  options: CurateOptions
): Promise<void> {
  try {
    // Determine content source
    let content: string;

    if (options.content) {
      content = options.content;
    } else if (options.file) {
      content = await readFromFile(options.file);
    } else {
      // Try to read from stdin
      info('Reading content from stdin... (Ctrl+D to end)');
      content = await readStdin();
    }

    if (!content || content.trim().length === 0) {
      error('No content provided. Use --content, --file, or pipe content to stdin.');
      process.exit(1);
    }

    // Initialize context tree
    const tree = createContextTree();
    await tree.initialize();

    // Parse tags
    const tags = parseTags(options.tags);

    // Curate the context
    const context = await tree.curate({
      domain,
      topic,
      content: content.trim(),
      tags,
      language: options.language,
      sourceFile: options.source,
    });

    // Output results
    console.log();
    success(`Context saved: ${chalk.cyan(context.domain)}/${chalk.cyan(context.topic)}`);
    console.log();
    console.log(chalk.dim('  ID:       '), context.id);
    console.log(chalk.dim('  Version:  '), context.metadata.version);
    console.log(chalk.dim('  Content:  '), truncate(content.replace(/\n/g, ' '), 60));

    if (tags.length > 0) {
      console.log(chalk.dim('  Tags:     '), tags.map((t) => chalk.cyan(t)).join(', '));
    }

    if (options.language) {
      console.log(chalk.dim('  Language: '), options.language);
    }

    if (options.source) {
      console.log(chalk.dim('  Source:   '), options.source);
    }

    console.log();

    if (context.metadata.version > 1) {
      info(`Updated existing context (version ${context.metadata.version})`);
    } else {
      info('Created new context');
    }
  } catch (err) {
    handleError(err);
  }
}

/**
 * Creates the curate command.
 */
export function createCurateCommand(): Command {
  const command = new Command('curate')
    .description('Add or update context in the tree')
    .argument('<domain>', 'Domain category (e.g., "auth", "api")')
    .argument('<topic>', 'Specific topic (e.g., "jwt-flow", "rate-limiting")')
    .option('-c, --content <content>', 'Content to store (Markdown supported)')
    .option('-t, --tags <tags>', 'Comma-separated tags')
    .option('-f, --file <path>', 'Read content from file')
    .option('-l, --language <language>', 'Programming language')
    .option('-s, --source <path>', 'Source file path reference')
    .addHelpText('after', `
Examples:
  ${chalk.dim('# Add context with inline content')}
  $ byterover curate auth jwt-flow --content "JWT validation using middleware..."

  ${chalk.dim('# Add context with tags')}
  $ byterover curate api rate-limiting --content "..." --tags "security,performance"

  ${chalk.dim('# Add context from file')}
  $ byterover curate docs readme --file README.md

  ${chalk.dim('# Pipe content from stdin')}
  $ cat implementation.md | byterover curate database migrations

  ${chalk.dim('# Add context with language')}
  $ byterover curate auth oauth --file oauth.ts --language typescript
`)
    .action(curateHandler);

  return command;
}
