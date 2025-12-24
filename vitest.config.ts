import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Test environment
    environment: 'node',

    // Include patterns for test files
    include: ['tests/**/*.test.ts'],

    // Exclude patterns
    exclude: ['node_modules', 'dist'],

    // Global test timeout (ms)
    testTimeout: 10000,

    // Hook timeout (ms)
    hookTimeout: 10000,

    // Parallel test execution
    pool: 'threads',
    poolOptions: {
      threads: {
        singleThread: true, // Run tests in single thread to avoid file conflicts
      },
    },

    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/index.ts', // Entry points with just re-exports
      ],
      thresholds: {
        statements: 70,
        branches: 70,
        functions: 70,
        lines: 70,
      },
    },

    // Reporter configuration
    reporters: ['default'],

    // Type checking
    typecheck: {
      enabled: false, // Set to true to enable type checking during tests
    },

    // Global setup/teardown
    globalSetup: undefined,
    setupFiles: undefined,

    // Watch mode configuration
    watch: true,
    watchExclude: ['node_modules', 'dist'],

    // Retry configuration
    retry: 0,

    // Bail configuration (stop on first failure)
    bail: 0,

    // Passthrough environment variables
    env: {
      NODE_ENV: 'test',
    },

    // Resolve configuration
    alias: {
      '@': './src',
    },
  },
});
