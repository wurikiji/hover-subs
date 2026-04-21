import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const buildDir = path.join(projectRoot, 'build');

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

function createVerificationServer() {
  const fixtureHtml = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <title>Hover Subs Fixture</title>
    <style>
      body { font-family: sans-serif; padding: 40px; }
      #target { font-size: 32px; margin-top: 30px; }
    </style>
  </head>
  <body>
    <h1>Fixture</h1>
    <div id="target"><span><strong>안녕하세요</strong></span></div>
    <script>
      window.chrome = {
        storage: {
          sync: {
            get: async () => ({}),
            set: async () => {}
          },
          onChanged: {
            addListener() {}
          }
        }
      };
    </script>
    <script src="/content.js"></script>
    <script>
      setTimeout(() => {
        document.querySelector('strong').textContent = 'Hello';
      }, 300);
    </script>
  </body>
</html>`;

  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');

      if (url.pathname === '/fixture') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(fixtureHtml);
        return;
      }

      const relativePath = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
      const filePath = path.join(buildDir, relativePath);

      try {
        const body = await readFile(filePath);
        const ext = path.extname(filePath);
        res.writeHead(200, {
          'content-type': mimeTypes[ext] ?? 'application/octet-stream'
        });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });

    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        server,
        rootUrl: `http://127.0.0.1:${address.port}`
      });
    });
  });
}

const { server, rootUrl } = await createVerificationServer();
const browser = await chromium.launch({ headless: true });

try {
  const popupPage = await browser.newPage();
  popupPage.on('pageerror', (error) => {
    console.error(`Popup page error: ${error.message}`);
  });
  popupPage.on('console', (message) => {
    if (message.type() === 'error') {
      console.error(`Popup console error: ${message.text()}`);
    }
  });
  await popupPage.goto(`${rootUrl}/`, { waitUntil: 'networkidle' });
  await popupPage.waitForSelector('h1');

  const popupHeading = await popupPage.textContent('h1');
  const popupBody = await popupPage.locator('body').innerText();
  if (!popupBody.includes('Hover shortcut')) {
    throw new Error(`Popup page did not render expected settings UI. Body text: ${popupBody}`);
  }

  console.log(`Popup heading: ${popupHeading}`);

  const fixturePage = await browser.newPage();
  fixturePage.on('pageerror', (error) => {
    console.error(`Fixture page error: ${error.message}`);
  });
  fixturePage.on('console', (message) => {
    if (message.type() === 'error') {
      console.error(`Fixture console error: ${message.text()}`);
    }
  });
  await fixturePage.goto(`${rootUrl}/fixture`, { waitUntil: 'domcontentloaded' });
  await fixturePage.waitForTimeout(700);
  await fixturePage.evaluate(() => {
    window.__fixturePointerSeen = false;
    document.addEventListener(
      'pointermove',
      () => {
        window.__fixturePointerSeen = true;
      },
      true
    );
  });
  const eventSnapshot = await fixturePage.evaluate(() => {
    const target = document.getElementById('target');
    if (!target) {
      throw new Error('fixture target not found');
    }

    const event = new PointerEvent('pointermove', {
      bubbles: true,
      ctrlKey: true,
      altKey: true,
      clientX: 48,
      clientY: 64
    });

    target.dispatchEvent(event);
    return {
      ctrlKey: event.ctrlKey,
      altKey: event.altKey
    };
  });
  console.log(`Dispatched event: ${JSON.stringify(eventSnapshot)}`);
  const pointerSeen = await fixturePage.evaluate(() => window.__fixturePointerSeen);
  console.log(`Fixture document listener saw pointermove: ${pointerSeen}`);
  const tooltipSnapshot = await fixturePage.evaluate(() => {
    const tooltip = document.getElementById('hover-subs-tooltip');
    return {
      tooltipText: tooltip?.textContent ?? null,
      tooltipDisplay: tooltip ? getComputedStyle(tooltip).display : null,
      targetText: document.getElementById('target')?.textContent ?? null
    };
  });
  console.log(`Fixture snapshot before wait: ${JSON.stringify(tooltipSnapshot)}`);
  await fixturePage.waitForFunction(() => {
    const tooltip = document.getElementById('hover-subs-tooltip');
    return tooltip && tooltip.textContent && tooltip.textContent.includes('안녕하세요');
  });

  const tooltipText = await fixturePage.locator('#hover-subs-tooltip').innerText();
  console.log(`Tooltip text: ${tooltipText}`);
} finally {
  await browser.close();
  server.close();
}
