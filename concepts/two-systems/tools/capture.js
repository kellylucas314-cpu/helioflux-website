#!/usr/bin/env node
// Capture harness for the standalone concept pages.
// Loads a page in headless Chromium, records a short clip, grabs four frames and a
// full-page still, and reports page errors, console errors, failed requests,
// horizontal overflow, loaded web fonts and any em or en dashes in the visible text.
//
// usage:
//   node concepts/two-systems/tools/capture.js --file /abs/page.html --out /abs/prefix \
//        --width 1440 --seconds 8 [--rm] [--dpr 2] [--hover "css selector"] [--height 900]
//
// --width 390 defaults to a 390x844 phone viewport; any other width to <width>x900.
// --rm emulates prefers-reduced-motion: reduce.
// Outputs: <prefix>-f1..f4.png, <prefix>-full.png, <prefix>-strip.png, <prefix>.webm, <prefix>.json
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { spawn, execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const net = require('net');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  if (i < 0) return def;
  const v = process.argv[i + 1];
  if (v === undefined || v.startsWith('--')) return true;
  return v;
}

const file = path.resolve(String(arg('file')));
const out = path.resolve(String(arg('out')));
const width = +arg('width', 1440);
const height = +arg('height', width <= 500 ? 844 : 900);
const seconds = +arg('seconds', 8);
const rm = !!arg('rm', false);
const dpr = +arg('dpr', 1);
const hover = arg('hover', null);
const dir = path.dirname(file);
const base = path.basename(file);
const port = 8800 + (process.pid % 700);

fs.mkdirSync(path.dirname(out), { recursive: true });

async function waitPort(p) {
  for (let i = 0; i < 60; i++) {
    const ok = await new Promise(r => {
      const s = net.connect(p, '127.0.0.1');
      s.on('connect', () => { s.end(); r(true); });
      s.on('error', () => r(false));
    });
    if (ok) return;
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('local server did not start on port ' + p);
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: dir, stdio: 'ignore' });
  await waitPort(port);
  const browser = await chromium.launch();
  const videoDir = out + '-video';
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: dpr,
    reducedMotion: rm ? 'reduce' : 'no-preference',
    recordVideo: { dir: videoDir, size: { width, height } },
  });
  const page = await ctx.newPage();
  const pageErrors = [], consoleErrors = [], failed = [];
  page.on('pageerror', e => pageErrors.push(String(e.message || e)));
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('requestfailed', r => { if (!/favicon/.test(r.url())) failed.push('failed ' + r.url()); });
  page.on('response', r => { if (r.status() >= 400 && !/favicon/.test(r.url())) failed.push(r.status() + ' ' + r.url()); });

  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/${base}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (hover) { try { await page.hover(String(hover)); } catch (e) { consoleErrors.push('hover failed: ' + e.message); } }

  const frames = [];
  const step = (seconds * 1000) / 4;
  for (let i = 1; i <= 4; i++) {
    const wait = t0 + step * i - Date.now();
    if (wait > 0) await page.waitForTimeout(wait);
    const f = `${out}-f${i}.png`;
    await page.screenshot({ path: f });
    frames.push(f);
  }

  const metrics = await page.evaluate(() => {
    const de = document.documentElement;
    const cs = el => (el ? getComputedStyle(el).fontFamily : null);
    const wide = [...document.querySelectorAll('body *')]
      .filter(el => el.getBoundingClientRect().right > de.clientWidth + 1)
      .slice(0, 8)
      .map(el => {
        const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
        return el.tagName.toLowerCase() + cls + ' right=' + Math.round(el.getBoundingClientRect().right);
      });
    const loadedFaces = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/"/g, ''));
    return {
      scrollWidth: de.scrollWidth,
      clientWidth: de.clientWidth,
      overflow: de.scrollWidth > de.clientWidth,
      wideElements: wide,
      h2Font: cs(document.querySelector('h2')),
      bodyFont: cs(document.querySelector('p')),
      loadedFaces: [...new Set(loadedFaces)],
      pageHeight: de.scrollHeight,
      dashesInText: (document.body.innerText.match(/[—–]/g) || []).length,
    };
  });

  const full = `${out}-full.png`;
  await page.screenshot({ path: full, fullPage: true });
  await ctx.close();
  await browser.close();
  server.kill();

  let webm = null;
  try {
    const v = fs.readdirSync(videoDir).find(f => f.endsWith('.webm'));
    if (v) { webm = `${out}.webm`; fs.renameSync(path.join(videoDir, v), webm); }
    fs.rmSync(videoDir, { recursive: true, force: true });
  } catch (e) { /* video is a convenience */ }

  let strip = `${out}-strip.png`;
  try {
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
      ...frames.flatMap(f => ['-i', f]),
      '-filter_complex', '[0][1][2][3]hstack=inputs=4,scale=iw/2:-1', strip]);
  } catch (e) { strip = null; }

  const report = { file, width, height, seconds, reducedMotion: rm, dpr, pageErrors, consoleErrors, failedRequests: failed, ...metrics, frames, full, strip, webm };
  fs.writeFileSync(`${out}.json`, JSON.stringify(report, null, 1));
  console.log(JSON.stringify({
    pageErrors, consoleErrors, failedRequests: failed,
    overflow: metrics.overflow, wideElements: metrics.wideElements,
    loadedFaces: metrics.loadedFaces, h2Font: metrics.h2Font, bodyFont: metrics.bodyFont,
    dashesInText: metrics.dashesInText, pageHeight: metrics.pageHeight,
    frames, full, strip, webm,
  }, null, 1));
})().catch(e => { console.error('capture failed:', e && e.stack || e); process.exit(1); });
