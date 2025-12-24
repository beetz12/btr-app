/**
 * Byterover CLI Utilities
 * Shared utilities for CLI output formatting, styling, and input handling.
 */

import chalk from 'chalk';
import { createInterface } from 'node:readline';

// ============================================================================
// Output Styling Helpers
// ============================================================================

/**
 * Prints a success message with a green checkmark.
 */
export function success(msg: string): void {
  console.log(chalk.green('\u2713'), msg);
}

/**
 * Prints an error message with a red X.
 */
export function error(msg: string): void {
  console.error(chalk.red('\u2717'), msg);
}

/**
 * Prints an info message with a blue i.
 */
export function info(msg: string): void {
  console.log(chalk.blue('\u2139'), msg);
}

/**
 * Prints a warning message with a yellow exclamation.
 */
export function warn(msg: string): void {
  console.log(chalk.yellow('\u26A0'), msg);
}

/**
 * Prints a header with a title.
 */
export function header(title: string): void {
  console.log();
  console.log(chalk.bold(title));
  console.log(chalk.dim('\u2550'.repeat(title.length)));
  console.log();
}

/**
 * Prints a section header.
 */
export function sectionHeader(title: string): void {
  console.log();
  console.log(chalk.bold(title));
  console.log(chalk.dim('\u2500'.repeat(title.length)));
}

// ============================================================================
// Table Formatting
// ============================================================================

interface TableOptions {
  /** Padding between columns */
  padding?: number;
  /** Whether to show column headers */
  showHeaders?: boolean;
  /** Header style */
  headerStyle?: (text: string) => string;
}

/**
 * Formats data as a table.
 */
export function formatTable(
  headers: string[],
  rows: string[][],
  options: TableOptions = {}
): string {
  const { padding = 2, showHeaders = true, headerStyle = chalk.bold } = options;

  if (rows.length === 0 && !showHeaders) {
    return '';
  }

  // Calculate column widths
  const colWidths: number[] = headers.map((h, i) => {
    const headerWidth = h.length;
    const maxDataWidth = Math.max(
      0,
      ...rows.map((row) => (row[i] || '').length)
    );
    return Math.max(headerWidth, maxDataWidth);
  });

  const lines: string[] = [];

  // Add headers
  if (showHeaders) {
    const headerLine = headers
      .map((h, i) => headerStyle(h.padEnd(colWidths[i])))
      .join(' '.repeat(padding));
    lines.push(headerLine);
  }

  // Add rows
  for (const row of rows) {
    const rowLine = row
      .map((cell, i) => (cell || '').padEnd(colWidths[i]))
      .join(' '.repeat(padding));
    lines.push(rowLine);
  }

  return lines.join('\n');
}

// ============================================================================
// Tree Formatting
// ============================================================================

export interface TreeItem {
  name: string;
  children?: TreeItem[];
  info?: string;
}

/**
 * Formats a tree structure.
 */
export function formatTree(items: TreeItem[], prefix: string = ''): string {
  const lines: string[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const isLast = i === items.length - 1;
    const connector = isLast ? '\u2514\u2500\u2500' : '\u251C\u2500\u2500';
    const childPrefix = isLast ? '    ' : '\u2502   ';

    let line = `${prefix}${connector} ${chalk.cyan(item.name)}`;
    if (item.info) {
      line += chalk.dim(` (${item.info})`);
    }
    lines.push(line);

    if (item.children && item.children.length > 0) {
      lines.push(formatTree(item.children, prefix + childPrefix));
    }
  }

  return lines.join('\n');
}

/**
 * Formats a simple domain/topic tree.
 */
export function formatDomainTree(
  domains: Map<string, string[]>
): string {
  const lines: string[] = [];

  const domainList = Array.from(domains.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  for (const [domain, topics] of domainList) {
    lines.push(`  ${chalk.bold.cyan(domain)} ${chalk.dim(`(${topics.length} topic${topics.length !== 1 ? 's' : ''})`)}`);

    for (let i = 0; i < topics.length; i++) {
      const isLast = i === topics.length - 1;
      const connector = isLast ? '\u2514\u2500\u2500' : '\u251C\u2500\u2500';
      lines.push(`  ${connector} ${topics[i]}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

// ============================================================================
// Input Handling
// ============================================================================

/**
 * Reads content from stdin.
 */
export function readStdin(): Promise<string> {
  return new Promise((resolve, reject) => {
    // Check if stdin is a TTY (interactive terminal)
    if (process.stdin.isTTY) {
      resolve('');
      return;
    }

    const chunks: Buffer[] = [];

    process.stdin.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    process.stdin.on('end', () => {
      const content = Buffer.concat(chunks).toString('utf-8');
      resolve(content.trim());
    });

    process.stdin.on('error', (err: Error) => {
      reject(err);
    });

    // Set a timeout for stdin reading
    setTimeout(() => {
      if (chunks.length === 0) {
        resolve('');
      }
    }, 100);
  });
}

/**
 * Prompts the user for confirmation.
 */
export function confirm(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(`${message} [y/N] `, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes');
    });
  });
}

/**
 * Prompts the user for input.
 */
export function prompt(message: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(message, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// ============================================================================
// Data Formatting
// ============================================================================

/**
 * Formats bytes as human-readable size.
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${units[i]}`;
}

/**
 * Formats a duration in milliseconds as human-readable.
 */
export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms.toFixed(0)}ms`;
  }
  if (ms < 60000) {
    return `${(ms / 1000).toFixed(2)}s`;
  }
  const minutes = Math.floor(ms / 60000);
  const seconds = ((ms % 60000) / 1000).toFixed(0);
  return `${minutes}m ${seconds}s`;
}

/**
 * Formats hours as human-readable.
 */
export function formatHours(hours: number): string {
  if (hours < 1) {
    return `${Math.round(hours * 60)} minutes`;
  }
  if (hours < 24) {
    return `${hours.toFixed(1)} hours`;
  }
  const days = Math.floor(hours / 24);
  const remainingHours = Math.round(hours % 24);
  if (remainingHours === 0) {
    return `${days} day${days !== 1 ? 's' : ''}`;
  }
  return `${days} day${days !== 1 ? 's' : ''} ${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`;
}

/**
 * Truncates a string to a maximum length.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) {
    return str;
  }
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Formats a score as a percentage.
 */
export function formatScore(score: number, maxScore: number = 100): string {
  const normalized = Math.min(score / maxScore, 1);
  const percentage = (normalized * 100).toFixed(0);

  if (normalized >= 0.8) {
    return chalk.green(`${percentage}%`);
  } else if (normalized >= 0.5) {
    return chalk.yellow(`${percentage}%`);
  } else {
    return chalk.dim(`${percentage}%`);
  }
}

/**
 * Formats a relevance score (0-1 or higher) for display.
 */
export function formatRelevanceScore(score: number): string {
  // Normalize score to 0-1 range for display
  const normalized = Math.min(score / 30, 1); // 30 is roughly the max possible score
  return normalized.toFixed(2);
}

// ============================================================================
// JSON Output
// ============================================================================

/**
 * Outputs data as formatted JSON.
 */
export function outputJson(data: unknown): void {
  console.log(JSON.stringify(data, null, 2));
}

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Handles an error and exits with appropriate code.
 */
export function handleError(err: unknown): never {
  if (err instanceof Error) {
    error(err.message);
    if (process.env.DEBUG) {
      console.error(chalk.dim(err.stack));
    }
  } else {
    error(String(err));
  }
  process.exit(1);
}

/**
 * Wraps a command handler with error handling.
 */
export function withErrorHandler<T extends (...args: unknown[]) => Promise<void>>(
  handler: T
): T {
  return (async (...args: unknown[]) => {
    try {
      await handler(...args);
    } catch (err) {
      handleError(err);
    }
  }) as T;
}
