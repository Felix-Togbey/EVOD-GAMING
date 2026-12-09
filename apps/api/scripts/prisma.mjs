import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

// Prisma 7 keeps the generated client in src/generated/prisma. The client embeds
// the datasource provider, so the folder must be cleared when switching between
// the SQLite (dev) and PostgreSQL (production) schemas.
const args = process.argv.slice(2);
if (args[0] === 'generate') {
  rmSync('src/generated/prisma', { recursive: true, force: true });
}

const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(command, ['prisma', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
process.exit(result.status ?? 1);
