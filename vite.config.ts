import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative paths, so a build works from any URL or subfolder.
  base: './',
  build: {
    // Phaser alone exceeds Vite's default 500 kB warning.
    chunkSizeWarningLimit: 2000,
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/levels/**/*.test.ts'],
    passWithNoTests: true,
  },
});
