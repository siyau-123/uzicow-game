// After Claude edits a source file, lint that file and report problems back.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const input = JSON.parse(readFileSync(0, 'utf8'));
const file = input.tool_input?.file_path ?? '';
const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
const eslint = join(root, 'node_modules/eslint/bin/eslint.js');

const isSource = /^(src|tests)[\\/].*\.ts$/.test(relative(root, file));
if (!isSource || !existsSync(file) || !existsSync(eslint)) process.exit(0);

const result = spawnSync(process.execPath, [eslint, file], { cwd: root, encoding: 'utf8' });
if (result.status !== 0) {
  console.error(result.stdout + result.stderr);
  process.exit(2); // Exit code 2 shows stderr to Claude.
}
