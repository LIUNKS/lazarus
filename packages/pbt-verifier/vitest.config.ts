import { defineConfig, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.ts';

export default mergeConfig(
  shared,
  // The property tests take 1 to 2 s alone, but more than 30 s when every package runs its tests at once
  // (`turbo run build lint test`), so the timeout is a safety net for a busy host, not a speed requirement.
  defineConfig({ test: { include: ['test/**/*.test.ts'], testTimeout: 120_000 } }),
);
