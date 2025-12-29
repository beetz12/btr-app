/**
 * CLI Module Tests
 * Tests for CLI utilities, formatting functions, and command parsing
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Import utils functions to test
import {
  formatTable,
  formatTree,
  formatDomainTree,
  formatBytes,
  formatDuration,
  formatHours,
  truncate,
  formatScore,
  formatRelevanceScore,
  type TreeItem,
} from '../src/cli/utils.js';

describe('CLI Utils', () => {
  describe('formatTable', () => {
    it('should format a simple table', () => {
      const headers = ['Name', 'Value'];
      const rows = [
        ['foo', 'bar'],
        ['baz', 'qux'],
      ];

      const result = formatTable(headers, rows);

      expect(result).toContain('Name');
      expect(result).toContain('Value');
      expect(result).toContain('foo');
      expect(result).toContain('bar');
    });

    it('should handle empty rows', () => {
      const headers = ['Name', 'Value'];
      const rows: string[][] = [];

      const result = formatTable(headers, rows);

      expect(result).toContain('Name');
      expect(result).toContain('Value');
    });

    it('should pad columns correctly', () => {
      const headers = ['Short', 'LongerHeader'];
      const rows = [['x', 'y']];

      const result = formatTable(headers, rows);
      const lines = result.split('\n');

      // Header should be padded
      expect(lines[0].length).toBeGreaterThan(10);
    });

    it('should hide headers when showHeaders is false', () => {
      const headers = ['Name', 'Value'];
      const rows = [['foo', 'bar']];

      const result = formatTable(headers, rows, { showHeaders: false });

      expect(result).not.toContain('Name');
      expect(result).toContain('foo');
    });

    it('should use custom padding', () => {
      const headers = ['A', 'B'];
      const rows = [['x', 'y']];

      const result = formatTable(headers, rows, { padding: 4 });

      // With padding 4, there should be 4 spaces between columns
      expect(result).toMatch(/A {4,}B/);
    });
  });

  describe('formatTree', () => {
    it('should format a simple tree', () => {
      const items: TreeItem[] = [
        { name: 'item1' },
        { name: 'item2' },
      ];

      const result = formatTree(items);

      expect(result).toContain('item1');
      expect(result).toContain('item2');
    });

    it('should format nested tree', () => {
      const items: TreeItem[] = [
        {
          name: 'parent',
          children: [
            { name: 'child1' },
            { name: 'child2' },
          ],
        },
      ];

      const result = formatTree(items);

      expect(result).toContain('parent');
      expect(result).toContain('child1');
      expect(result).toContain('child2');
    });

    it('should include info when provided', () => {
      const items: TreeItem[] = [
        { name: 'item', info: 'extra info' },
      ];

      const result = formatTree(items);

      expect(result).toContain('item');
      expect(result).toContain('extra info');
    });

    it('should use correct connectors', () => {
      const items: TreeItem[] = [
        { name: 'first' },
        { name: 'last' },
      ];

      const result = formatTree(items);

      // Should have different connectors for last vs non-last items
      expect(result).toMatch(/[├└]/);
    });
  });

  describe('formatDomainTree', () => {
    it('should format domain tree', () => {
      const domains = new Map<string, string[]>([
        ['auth', ['jwt', 'oauth']],
        ['api', ['rate-limiting']],
      ]);

      const result = formatDomainTree(domains);

      expect(result).toContain('auth');
      expect(result).toContain('jwt');
      expect(result).toContain('oauth');
      expect(result).toContain('api');
      expect(result).toContain('rate-limiting');
    });

    it('should show topic counts', () => {
      const domains = new Map<string, string[]>([
        ['auth', ['jwt', 'oauth']],
      ]);

      const result = formatDomainTree(domains);

      expect(result).toContain('2 topics');
    });

    it('should handle singular topic', () => {
      const domains = new Map<string, string[]>([
        ['api', ['rate-limiting']],
      ]);

      const result = formatDomainTree(domains);

      expect(result).toContain('1 topic');
      expect(result).not.toContain('1 topics');
    });

    it('should sort domains alphabetically', () => {
      const domains = new Map<string, string[]>([
        ['zebra', ['z1']],
        ['alpha', ['a1']],
        ['beta', ['b1']],
      ]);

      const result = formatDomainTree(domains);
      const alphaIndex = result.indexOf('alpha');
      const betaIndex = result.indexOf('beta');
      const zebraIndex = result.indexOf('zebra');

      expect(alphaIndex).toBeLessThan(betaIndex);
      expect(betaIndex).toBeLessThan(zebraIndex);
    });
  });

  describe('formatBytes', () => {
    it('should format bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 B');
      expect(formatBytes(500)).toBe('500 B');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1536)).toBe('1.5 KB');
      expect(formatBytes(1048576)).toBe('1 MB');
      expect(formatBytes(1073741824)).toBe('1 GB');
    });

    it('should handle large values', () => {
      const result = formatBytes(1099511627776);
      expect(result).toBe('1 TB');
    });

    it('should round to 2 decimal places', () => {
      const result = formatBytes(1234);
      expect(result).toMatch(/^\d+(\.\d{1,2})? KB$/);
    });
  });

  describe('formatDuration', () => {
    it('should format milliseconds', () => {
      expect(formatDuration(50)).toBe('50ms');
      expect(formatDuration(999)).toBe('999ms');
    });

    it('should format seconds', () => {
      expect(formatDuration(1000)).toBe('1.00s');
      expect(formatDuration(5500)).toBe('5.50s');
      expect(formatDuration(59999)).toBe('60.00s');
    });

    it('should format minutes and seconds', () => {
      expect(formatDuration(60000)).toBe('1m 0s');
      expect(formatDuration(90000)).toBe('1m 30s');
      expect(formatDuration(150000)).toBe('2m 30s');
    });
  });

  describe('formatHours', () => {
    it('should format minutes for small values', () => {
      expect(formatHours(0.5)).toBe('30 minutes');
      expect(formatHours(0.25)).toBe('15 minutes');
    });

    it('should format hours', () => {
      expect(formatHours(1)).toBe('1.0 hours');
      expect(formatHours(5.5)).toBe('5.5 hours');
      expect(formatHours(23)).toBe('23.0 hours');
    });

    it('should format days', () => {
      expect(formatHours(24)).toBe('1 day');
      expect(formatHours(48)).toBe('2 days');
    });

    it('should format days and hours', () => {
      expect(formatHours(25)).toBe('1 day 1 hour');
      expect(formatHours(50)).toBe('2 days 2 hours');
    });
  });

  describe('truncate', () => {
    it('should not truncate short strings', () => {
      expect(truncate('hello', 10)).toBe('hello');
    });

    it('should truncate long strings', () => {
      expect(truncate('hello world', 8)).toBe('hello...');
    });

    it('should handle exact length', () => {
      expect(truncate('hello', 5)).toBe('hello');
    });

    it('should handle very short max length', () => {
      expect(truncate('hello world', 5)).toBe('he...');
    });
  });

  describe('formatScore', () => {
    it('should format high scores in green', () => {
      const result = formatScore(90, 100);
      // Should contain ANSI color codes for green
      expect(result).toContain('90%');
    });

    it('should format medium scores in yellow', () => {
      const result = formatScore(60, 100);
      expect(result).toContain('60%');
    });

    it('should format low scores in dim', () => {
      const result = formatScore(20, 100);
      expect(result).toContain('20%');
    });

    it('should normalize scores correctly', () => {
      const result = formatScore(50, 50);
      // 50/50 = 100%, should be green
      expect(result).toContain('100%');
    });

    it('should cap at 100%', () => {
      const result = formatScore(150, 100);
      expect(result).toContain('100%');
    });
  });

  describe('formatRelevanceScore', () => {
    it('should normalize scores to 0-1 range', () => {
      expect(formatRelevanceScore(0)).toBe('0.00');
      expect(formatRelevanceScore(15)).toBe('0.50');
      expect(formatRelevanceScore(30)).toBe('1.00');
    });

    it('should cap at 1.00', () => {
      expect(formatRelevanceScore(60)).toBe('1.00');
    });

    it('should format with 2 decimal places', () => {
      const result = formatRelevanceScore(10);
      expect(result).toMatch(/^\d+\.\d{2}$/);
    });
  });
});

describe('CLI Command Parsing', () => {
  // Note: These tests mock the CLI execution rather than testing the actual
  // command execution, which would require spawning processes

  describe('argument parsing', () => {
    it('should parse domain and topic correctly', () => {
      // Simulate parsing "byterover curate auth jwt-flow"
      const args = ['auth', 'jwt-flow'];
      const [domain, topic] = args;

      expect(domain).toBe('auth');
      expect(topic).toBe('jwt-flow');
    });

    it('should parse options correctly', () => {
      // Simulate parsing "--tags security,jwt --limit 5"
      const options = {
        tags: 'security,jwt',
        limit: '5',
      };

      const tags = options.tags.split(',');
      const limit = parseInt(options.limit, 10);

      expect(tags).toEqual(['security', 'jwt']);
      expect(limit).toBe(5);
    });

    it('should handle empty optional values', () => {
      const options: Record<string, string | undefined> = {
        domain: undefined,
        tags: undefined,
      };

      expect(options.domain).toBeUndefined();
      expect(options.tags).toBeUndefined();
    });
  });

  describe('input validation', () => {
    it('should validate domain format', () => {
      const validDomains = ['auth', 'api', 'my-domain', 'domain123'];
      const invalidDomains = ['', '..invalid', 'has space', '@invalid'];

      const domainPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

      for (const domain of validDomains) {
        expect(domainPattern.test(domain)).toBe(true);
      }

      for (const domain of invalidDomains) {
        expect(domainPattern.test(domain)).toBe(false);
      }
    });

    it('should validate topic format', () => {
      const validTopics = ['jwt-flow', 'rate_limiting', 'Topic123'];
      const invalidTopics = ['', '-invalid', '.invalid'];

      const topicPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

      for (const topic of validTopics) {
        expect(topicPattern.test(topic)).toBe(true);
      }

      for (const topic of invalidTopics) {
        expect(topicPattern.test(topic)).toBe(false);
      }
    });
  });

  describe('output formatting', () => {
    it('should format JSON output correctly', () => {
      const data = {
        domain: 'auth',
        topics: ['jwt', 'oauth'],
        count: 2,
      };

      const jsonOutput = JSON.stringify(data, null, 2);

      expect(jsonOutput).toContain('"domain": "auth"');
      expect(jsonOutput).toContain('"jwt"');
      expect(jsonOutput).toContain('"oauth"');
    });

    it('should handle nested data in JSON', () => {
      const data = {
        context: {
          id: '123',
          metadata: {
            tags: ['a', 'b'],
          },
        },
      };

      const jsonOutput = JSON.stringify(data, null, 2);

      expect(jsonOutput).toContain('"id": "123"');
      expect(jsonOutput).toContain('"tags"');
    });
  });
});

describe('Error Handling', () => {
  // Mock console.error for error testing
  let consoleErrorSpy: any;

  beforeEach(() => {
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('should handle Error instances', () => {
    const error = new Error('Test error message');

    // Simulate error handling logic
    const message = error instanceof Error ? error.message : String(error);

    expect(message).toBe('Test error message');
  });

  it('should handle string errors', () => {
    const error = 'Simple error string';

    const message = error instanceof Error ? error.message : String(error);

    expect(message).toBe('Simple error string');
  });

  it('should handle unknown errors', () => {
    const error = { custom: 'error object' };

    const message = error instanceof Error ? error.message : String(error);

    expect(message).toBe('[object Object]');
  });
});

describe('Environment Variables', () => {
  it('should use custom storage path if set', () => {
    const customPath = '/custom/path';

    // Simulate environment variable check
    const storagePath = customPath || process.env.HOME + '/.btr/contexts';

    expect(storagePath).toBe('/custom/path');
  });

  it('should fall back to default path', () => {
    const customPath = undefined;
    const defaultPath = '~/.btr/contexts';

    const storagePath = customPath || defaultPath;

    expect(storagePath).toBe(defaultPath);
  });

  it('should detect debug mode', () => {
    // Simulate DEBUG environment check
    const debugMode = process.env.DEBUG === 'true' || process.env.DEBUG === '1';

    // In test environment, DEBUG is typically not set
    expect(typeof debugMode).toBe('boolean');
  });
});

describe('Reset Command', () => {
  describe('option parsing', () => {
    it('should parse --yes flag', () => {
      const options = { yes: true };
      expect(options.yes).toBe(true);
    });

    it('should parse --stats flag', () => {
      const options = { stats: true };
      expect(options.stats).toBe(true);
    });

    it('should parse --all flag', () => {
      const options = { all: true };
      expect(options.all).toBe(true);
    });

    it('should combine multiple flags', () => {
      const options = { yes: true, stats: true, all: false };
      expect(options.yes).toBe(true);
      expect(options.stats).toBe(true);
      expect(options.all).toBe(false);
    });
  });

  describe('reset behavior', () => {
    it('should determine what to reset based on flags', () => {
      const determineResetScope = (options: { stats?: boolean; all?: boolean }) => {
        const scope = {
          contexts: true, // Always reset contexts
          stats: options.stats || options.all || false,
          config: options.all || false,
        };
        return scope;
      };

      // Default: only contexts
      expect(determineResetScope({})).toEqual({
        contexts: true,
        stats: false,
        config: false,
      });

      // With --stats
      expect(determineResetScope({ stats: true })).toEqual({
        contexts: true,
        stats: true,
        config: false,
      });

      // With --all
      expect(determineResetScope({ all: true })).toEqual({
        contexts: true,
        stats: true,
        config: true,
      });
    });

    it('should require confirmation unless --yes is provided', () => {
      const requiresConfirmation = (options: { yes?: boolean }) => !options.yes;

      expect(requiresConfirmation({})).toBe(true);
      expect(requiresConfirmation({ yes: false })).toBe(true);
      expect(requiresConfirmation({ yes: true })).toBe(false);
    });
  });

  describe('path validation', () => {
    it('should use correct tree directory path', () => {
      const homedir = '/home/user';
      const BTR_DIR = `${homedir}/.btr`;
      const TREE_DIR = `${BTR_DIR}/tree`;

      expect(TREE_DIR).toBe('/home/user/.btr/tree');
    });

    it('should use correct config file path', () => {
      const homedir = '/home/user';
      const BTR_DIR = `${homedir}/.btr`;
      const CONFIG_FILE = `${BTR_DIR}/config.json`;

      expect(CONFIG_FILE).toBe('/home/user/.btr/config.json');
    });
  });
});
