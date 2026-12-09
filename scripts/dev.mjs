import { spawn } from 'node:child_process';

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const children = [
  spawn(npmCommand, ['--prefix', 'apps/api', 'run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
  spawn(npmCommand, ['--prefix', 'apps/web', 'run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
];

let stopping = false;
function stop(signal) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill(signal);
}

process.on('SIGINT', () => stop('SIGINT'));
process.on('SIGTERM', () => stop('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (!stopping && code) {
      stop('SIGTERM');
      process.exitCode = code;
    }
  });
}
