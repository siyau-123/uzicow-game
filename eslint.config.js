import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'dist-e2e', 'test-results', 'playwright-report', '.claude'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // Rules and tuning values must stay testable without a running game.
    files: ['src/mechanics/**/*.ts', 'src/config/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [{ name: 'phaser', message: 'Keep this folder free of Phaser. Use src/entities or src/scenes.' }],
          patterns: [{ group: ['**/entities/**', '**/scenes/**', '**/ui/**', '**/core/**'], message: 'This folder may import only from mechanics, config and types.' }],
        },
      ],
    },
  },
);
