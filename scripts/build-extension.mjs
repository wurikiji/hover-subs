import { mkdir, rm, cp, readFile, writeFile } from 'node:fs/promises';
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

const popupHtmlPath = 'build/index.html';
const popupHtml = await readFile(popupHtmlPath, 'utf8');
const match = popupHtml.match(/<script>\s*\{([\s\S]*?)\}\s*<\/script>/);

if (match) {
  const inlineSource = match[1];
  const stateName = inlineSource.match(/(__sveltekit_[a-z0-9]+)\s*=/i)?.[1];
  const startPath = inlineSource.match(/import\("([^"]*\/entry\/start\.[^"]+\.js)"\)/)?.[1];
  const appPath = inlineSource.match(/import\("([^"]*\/entry\/app\.[^"]+\.js)"\)/)?.[1];

  if (!stateName || !startPath || !appPath) {
    throw new Error('Failed to extract popup bootstrap parameters from SvelteKit output');
  }

  const bootstrapSource = `
globalThis.${stateName} = { base: "" };

const target = document.getElementById("popup-root");
if (!target) {
  throw new Error("popup-root element was not found");
}

if (location.pathname.endsWith("/index.html")) {
  history.replaceState(history.state, "", "/");
}

const [kit, app] = await Promise.all([
  import("${startPath}"),
  import("${appPath}")
]);

kit.start(app, target);
`.trim();
  const bootstrapPath = 'build/popup-bootstrap.js';
  await writeFile(bootstrapPath, `${bootstrapSource}\n`, 'utf8');

  const updatedHtml = popupHtml.replace(
    /<div style="display: contents">[\s\S]*?<\/div>/,
    '<div id="popup-root"></div>\n    <script type="module" src="/popup-bootstrap.js"></script>'
  );

  await writeFile(popupHtmlPath, updatedHtml, 'utf8');
}
