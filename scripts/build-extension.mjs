import { mkdir, rm, cp } from 'node:fs/promises';
import { spawn } from 'node:child_process';

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
    });
  });
}

await rm('build', { recursive: true, force: true });
await mkdir('build', { recursive: true });
await run('bun', ['run', 'build:popup']);
await run('bun', ['run', 'build:content']);
await cp('static/manifest.json', 'build/manifest.json');
