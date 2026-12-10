// Element screenshots of each concept's <figure>, mid-animation, for the gallery cards.
// Serves the concepts folder locally, waits per concept for its payoff moment, clips around <figure>.
// usage: node concepts/two-systems/tools/thumbs.js [name ...]   (no names = all six)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');

const H = '/home/user/helioflux-website/concepts/two-systems';
const OUT = path.join(H, 'gallery', 'thumbs');
const PORT = 8790 + (process.pid % 100);

// name, seconds to wait before the still (each concept has its own payoff moment)
const ALL = [
  ['the-handoff', 7],
  ['fifteen-minutes', 13],
  ['pattern-emerges', 14],
  ['the-count', 7],
  ['two-lenses', 9],
  ['not-brightness', 7],
];
const only = process.argv.slice(2);
const CONCEPTS = only.length ? ALL.filter(([n]) => only.includes(n)) : ALL;

async function waitPort(p) {
  for (let i = 0; i < 60; i++) {
    const ok = await new Promise(r => { const s = net.connect(p, '127.0.0.1'); s.on('connect', () => { s.end(); r(true); }); s.on('error', () => r(false)); });
    if (ok) return;
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: H, stdio: 'ignore' });
  await waitPort(PORT);
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [name, secs] of CONCEPTS) {
    if (!fs.existsSync(path.join(H, name + '.html'))) { console.log(name, 'missing, skipped'); continue; }
    await page.goto(`http://127.0.0.1:${PORT}/${name}.html`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(secs * 1000);
    const fig = page.locator('figure').first();
    const box = await fig.boundingBox();
    const pad = 20;
    const clip = { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: Math.min(1200, box.width + pad * 2), height: box.height + pad * 2 };
    const png = path.join(OUT, `${name}.png`);
    await page.screenshot({ path: png, clip, fullPage: true });
    const webp = path.join(OUT, `${name}.webp`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', png, '-c:v', 'libwebp', '-quality', '82', webp]);
    fs.unlinkSync(png);
    console.log(name, JSON.stringify(clip), fs.statSync(webp).size + ' bytes');
  }
  await browser.close();
  server.kill();
  console.log('page errors:', errors.length, errors);
})().catch(e => { console.error(e); process.exit(1); });
