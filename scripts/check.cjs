'use strict';
// Checks the built page (dist/) against the brief without a server: Playwright serves the files from disk.
// Run via: scripts/check.sh   (after npm run build). Screenshots land in scripts/.shots/.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const shots = path.join(__dirname, '.shots');
fs.mkdirSync(shots, { recursive: true });
const ORIGIN = 'http://versalo.test';
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
};

async function open(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.route(`${ORIGIN}/**`, (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(dist, p);
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: 'not found' });
    route.fulfill({ status: 200, contentType: types[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
  });
  await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  return page;
}

(async () => {
  const browser = await chromium.launch();

  // Head and copy
  const page = await open(browser, 390, 844);
  const head = await page.evaluate(() => {
    const meta = (sel) => document.querySelector(sel)?.getAttribute('content') || '';
    return {
      title: document.title,
      description: meta('meta[name="description"]'),
      ogTitle: meta('meta[property="og:title"]'),
      ogDescription: meta('meta[property="og:description"]'),
      ogImage: meta('meta[property="og:image"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.href || '',
      h1: document.querySelector('h1')?.textContent.trim(),
      benefits: document.querySelectorAll('#benefits article').length,
      pricing: document.querySelector('#pricing')?.textContent.replace(/\s+/g, ' ') || '',
    };
  });
  check(head.h1 === 'Sell in 30 languages by Friday', 'headline exact', head.h1);
  check(head.benefits === 3, 'three benefit blocks', String(head.benefits));
  check(/Starter/.test(head.pricing) && /\$19\/month/.test(head.pricing), 'pricing card: Starter, $19/month');
  check(!!head.title, 'title', head.title);
  check(!!head.description, 'meta description');
  check(!!head.ogTitle && !!head.ogDescription, 'og:title and og:description');
  check(/^https:\/\//.test(head.ogImage), 'og:image absolute', head.ogImage);
  check(/^https:\/\//.test(head.canonical), 'canonical absolute', head.canonical);
  check(fs.existsSync(path.join(dist, 'og-image.png')), 'og-image.png in dist');

  // 390px: no sideways scroll
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    const wide = [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > doc.clientWidth + 0.5)
      .map((el) => el.tagName.toLowerCase() + (el.className ? '.' + String(el.className).split(' ')[0] : ''));
    return { scrollWidth: doc.scrollWidth, clientWidth: doc.clientWidth, wide: wide.slice(0, 5) };
  });
  check(overflow.scrollWidth <= overflow.clientWidth && !overflow.wide.length, 'no sideways scroll at 390px', `${overflow.scrollWidth}/${overflow.clientWidth} ${overflow.wide.join(' ')}`);
  await page.screenshot({ path: path.join(shots, 'mobile-390.png'), fullPage: true });

  // Form behaviour
  await page.evaluate(() => { window.__noReload = true; });
  const errors = () => page.evaluate(() => ({
    name: document.getElementById('signup-name-error').textContent,
    email: document.getElementById('signup-email-error').textContent,
    leads: window.dataLayer.filter((e) => e.event === 'generate_lead').length,
  }));
  const submit = () => page.click('#signup-form button[type="submit"]');

  await submit();
  let e = await errors();
  check(!!e.name && !!e.email && e.leads === 0, 'empty form shows both errors, no push', JSON.stringify(e));

  const nameErrorNextToField = await page.evaluate(() => {
    const input = document.getElementById('signup-name');
    const err = document.getElementById('signup-name-error');
    return input.nextElementSibling === err && input.getAttribute('aria-describedby') === err.id;
  });
  check(nameErrorNextToField, 'error sits next to its field');

  await page.fill('#signup-name', 'Ana');
  await page.fill('#signup-email', 'ana@shop');
  await submit();
  e = await errors();
  check(!e.name && !!e.email && e.leads === 0, 'invalid email shows email error only', JSON.stringify(e));

  await page.fill('#signup-name', '   ');
  await page.fill('#signup-email', 'ana@yourstore.com');
  await submit();
  e = await errors();
  check(!!e.name && !e.email && e.leads === 0, 'blank-space name shows name error', JSON.stringify(e));
  await page.screenshot({ path: path.join(shots, 'form-errors.png'), clip: await page.locator('#signup').boundingBox() });

  await page.fill('#signup-name', 'Ana García');
  await submit();
  const after = await page.evaluate(() => ({
    noReload: window.__noReload === true,
    successVisible: !document.getElementById('signup-success').hidden,
    successText: document.getElementById('signup-success').textContent.replace(/\s+/g, ' ').trim(),
    pushes: window.dataLayer.filter((e) => e.event === 'generate_lead'),
  }));
  check(after.noReload, 'no page reload on submit');
  check(after.successVisible, 'success message shown', after.successText);
  check(after.pushes.length === 1 && JSON.stringify(after.pushes[0]) === '{"event":"generate_lead","plan":"starter"}', 'dataLayer push exact, once', JSON.stringify(after.pushes));
  await page.screenshot({ path: path.join(shots, 'form-success.png'), clip: await page.locator('#signup').boundingBox() });
  await page.close();

  // Other widths: overflow + desktop shot
  for (const width of [320, 768, 1440]) {
    const p = await open(browser, width, 900);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(sw <= 0, `no sideways scroll at ${width}px`, String(sw));
    if (width === 1440) await p.screenshot({ path: path.join(shots, 'desktop-1440.png'), fullPage: true });
    await p.close();
  }

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})().catch((err) => { console.error(err); process.exit(1); });
