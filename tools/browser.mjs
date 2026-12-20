// Shared by snap and render: Vite dev server + headless Chromium with the page loaded and ready.
// GPU: on Windows ANGLE/D3D11 (the graphics card), elsewhere SwiftShader (software, slow but deterministic).
// CHROMIUM_PATH – use another Chromium than Playwright's own (e.g. in a cloud container).
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { FILM } from '../src/race/film.js';

export async function openPage({ width = 540, gpu, ss = 2 } = {}) {
  const server = await createServer({ logLevel: 'error', server: { port: 0, open: false } });
  await server.listen();
  const base = server.resolvedUrls.local[0];
  const mode = gpu ?? (process.platform === 'win32' ? 'd3d11' : 'swiftshader');
  const angle = { d3d11: ['--use-angle=d3d11'], gl: ['--use-angle=gl'], swiftshader: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }[mode];
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: [...angle, '--ignore-gpu-blocklist', '--enable-gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
  const logs = [];
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && logs.push(`[${m.type()}] ${m.text()}`));
  const broken = new Promise((_, no) => page.on('pageerror', (e) => (logs.push(`[pageerror] ${e.message}`), no(e))));
  broken.catch(() => {});
  await page.goto(`${base}?film=${FILM}&w=${width}&ss=${ss}&sound=0`);
  try {
    await Promise.race([page.waitForFunction(() => window.__stage, null, { timeout: 180000 }), broken]);
  } catch (e) {
    console.error(logs.join('\n'));
    throw e;
  }
  return {
    page,
    logs,
    duration: await page.evaluate(() => window.__stage.duration),
    /** PNG (Buffer) of the picture at time t */
    async frame(t) {
      const url = await page.evaluate((tt) => (window.__stage.advanceTo(tt), window.__stage.png()), t);
      return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
    },
    async close() {
      await browser.close();
      await server.close();
    },
  };
}
