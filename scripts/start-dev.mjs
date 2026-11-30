import { spawn } from 'node:child_process';
import path from 'node:path';

const host = process.env.HOST || '127.0.0.1';
const port = process.env.PORT || '3000';
// (npm start) executes Vite directly (no Node 26 shell: true deprecation warning) and forwards SIGTERM/SIGINT cleanly when the evaluator stops the server:
const viteBin = path.resolve(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'vite.cmd' : 'vite'
);

const child = spawn(viteBin, ['--host', host, '--port', port, '--strictPort'], {
  stdio: 'inherit',
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    child.kill(sig);
  });
}

child.on('exit', (code) => process.exit(code ?? 0));