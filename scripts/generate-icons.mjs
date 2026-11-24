#!/usr/bin/env node
/**
 * Generates every app icon / splash PNG from "Kubat the Bull"
 * (assets/brand/bull.json, drawn by scripts/brand-svg.mjs):
 *
 *   icon.png                       1024  full tile (gradient + head) — iOS icon + legacy Android icon
 *   adaptive-icon-background.png   1024  Android adaptive background layer (gradient)
 *   adaptive-icon.png              1024  Android adaptive foreground (head inside the 66/108 safe zone)
 *   adaptive-icon-monochrome.png   1024  Android 13 themed icon (one-color silhouette)
 *   splash-icon.png                1024  rounded tile at 50 % on transparent (fits Android 12's round splash mask)
 *   notification-icon.png            96  white silhouette (status-bar icon)
 *   favicon.png                      48  rounded tile
 * plus the SVG sources in assets/brand/. Expo prebuild makes every mipmap
 * density from these 1024 px files at build time.
 *
 * Rasterised with the Chromium + Playwright that cloud sessions have pre-installed:
 *   NODE_PATH=$(npm root -g) node scripts/generate-icons.mjs     (or: npm run icons)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

import { gradientDefs, headSvg, placed, silhouetteSvg, svg, tileSvg } from './brand-svg.mjs';

const OUT = join(process.cwd(), 'assets', 'images');
const BRAND = join(process.cwd(), 'assets', 'brand');
/** Adaptive foreground scale: farthest horn tip lands at ~31/33 of the safe-zone radius. */
const ADAPTIVE_SCALE = 0.74;

const jobs = [
  ['icon.png', 1024, tileSvg(0)],
  ['adaptive-icon-background.png', 1024, svg(`${gradientDefs}<rect width="108" height="108" fill="url(#g)"/>`)],
  ['adaptive-icon.png', 1024, svg(placed(headSvg(), ADAPTIVE_SCALE))],
  ['adaptive-icon-monochrome.png', 1024, svg(placed(silhouetteSvg('#FFFFFF'), ADAPTIVE_SCALE))],
  // 216-unit canvas with the 108 tile in the middle = tile at 50 %, so Android 12+'s circular splash mask never clips it.
  ['splash-icon.png', 1024, svg(`${gradientDefs}<rect width="108" height="108" rx="24" fill="url(#g)"/>${placed(headSvg(), 1, 2)}`, '-54 -54 216 216')],
  ['notification-icon.png', 96, svg(placed(silhouetteSvg('#FFFFFF'), 0.95))],
  ['favicon.png', 48, tileSvg(24)],
];

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright not found. Run with NODE_PATH=$(npm root -g) (pre-installed in cloud sessions).');
  process.exit(1);
}

mkdirSync(OUT, { recursive: true });
mkdirSync(BRAND, { recursive: true });
writeFileSync(join(BRAND, 'kubat-bull.svg'), tileSvg(0));
writeFileSync(join(BRAND, 'kubat-bull-foreground.svg'), svg(placed(headSvg(), ADAPTIVE_SCALE)));
writeFileSync(join(BRAND, 'kubat-bull-monochrome.svg'), svg(placed(silhouetteSvg('#000000'), ADAPTIVE_SCALE)));

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, source] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  const sized = source.replace('<svg ', `<svg width="${size}" height="${size}" `);
  await page.setContent(`<html><body style="margin:0;background:transparent">${sized}</body></html>`);
  await page.screenshot({ path: join(OUT, name), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('wrote', join('assets/images', name));
}
await browser.close();
