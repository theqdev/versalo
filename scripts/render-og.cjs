'use strict';
// Renders scripts/og-image.html + og-image.css to public/og-image.png (1200x630) with headless Chromium.
// Needs a build first (it borrows the self-hosted font from dist/). Run via scripts/render-og.sh or npm run og.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const fontDir = path.join(root, 'dist/_astro/fonts');
if (!fs.existsSync(fontDir)) {
  console.error('dist/_astro/fonts not found: run npm run build first');
  process.exit(1);
}
const font = fs.readdirSync(fontDir).find((f) => f.endsWith('.woff2'));
// Embed the font as a data URL: Chromium treats file:// to file:// font loads as cross-origin and blocks them.
const fontUrl = 'data:font/woff2;base64,' + fs.readFileSync(path.join(fontDir, font)).toString('base64');
const css = fs
  .readFileSync(path.join(__dirname, 'og-image.css'), 'utf8')
  .replace('url("FONT_URL")', `url("${fontUrl}")`);
const link = '<link rel="stylesheet" href="og-image.css" />';
const html = fs.readFileSync(path.join(__dirname, 'og-image.html'), 'utf8');
if (!html.includes(link)) {
  console.error('og-image.html no longer links og-image.css as expected');
  process.exit(1);
}
const rendered = html.replace(link, () => `<style>\n${css}</style>`);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  // setContent, not a file:// URL: a file:// page refuses to load the data: URL font.
  await page.setContent(rendered);
  const loaded = await page.evaluate(async () => {
    await document.fonts.load('600 82px "Inter Tight"');
    return document.fonts.check('600 82px "Inter Tight"');
  });
  if (!loaded) throw new Error('Inter Tight did not load: the image would use a fallback font');
  await page.screenshot({ path: path.join(root, 'public/og-image.png') });
  await browser.close();
  console.log('wrote public/og-image.png');
})().catch((e) => { console.error(e); process.exit(1); });
