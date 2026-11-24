#!/usr/bin/env node
/**
 * Generates the app icon, adaptive icon, splash and notification PNGs.
 * Icon: navy (#0B1220) background with a bold cyan (#22D3EE) "K" monogram
 * (to be replaced by the chosen logo — see docs/logo-concepts.html).
 * Splash: transparent mark in the light palette — terracotta (#B0431F) on the
 * clay splash background (#F1E6DA, set in app.config.ts).
 * Pure Node (zlib only) — no design tools or native deps.
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const NAVY = [0x0b, 0x12, 0x20];
const CYAN = [0x22, 0xd3, 0xee];
const WHITE = [0xff, 0xff, 0xff];
const TERRACOTTA = [0xb0, 0x43, 0x1f];
const OUT = join(process.cwd(), 'assets', 'images');

// ---- PNG encoding -------------------------------------------------------
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Geometry: "K" as polygons in a unit box (0..1) -------------------
// Bold geometric K: a vertical stem plus two diagonal arms.
const K_POLYS = [
  // stem
  [[0.0, 0.0], [0.28, 0.0], [0.28, 1.0], [0.0, 1.0]],
  // upper arm (from stem middle up to top-right)
  [[0.27, 0.41], [0.7, 0.0], [1.02, 0.0], [0.27, 0.75]],
  // lower arm (from stem middle down to bottom-right)
  [[0.43, 0.59], [0.63, 0.39], [1.02, 1.0], [0.7, 1.0]],
];
function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inK(u, v) {
  if (u < 0 || v < 0 || u > 1.02 || v > 1) return false;
  return K_POLYS.some((p) => inPoly(u, v, p));
}

/**
 * Render an image.
 * @param size     square size in px
 * @param bg       [r,g,b] or null (transparent)
 * @param fg       [r,g,b] K color
 * @param kHeight  K height as a fraction of size
 * @param radius   corner radius fraction for the background (0 = square)
 */
function render(size, { bg, fg, kHeight, radius = 0 }) {
  const rgba = Buffer.alloc(size * size * 4);
  const kh = kHeight * size;
  const kw = kh * 0.78;
  const x0 = (size - kw) / 2 + kw * 0.02;
  const y0 = (size - kh) / 2;
  const SS = 4; // supersampling
  const r = radius * size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let kHits = 0;
      let bgHits = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          if (inK((px - x0) / kw, (py - y0) / kh)) kHits++;
          if (bg) {
            let inside = true;
            if (r > 0) {
              const cx = Math.min(Math.max(px, r), size - r);
              const cy = Math.min(Math.max(py, r), size - r);
              inside = (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
            }
            if (inside) bgHits++;
          }
        }
      }
      const n = SS * SS;
      const ka = kHits / n;
      const ba = bg ? bgHits / n : 0;
      const i = (y * size + x) * 4;
      // composite K over bg
      const a = ka + ba * (1 - ka);
      for (let c = 0; c < 3; c++) {
        const bgc = bg ? bg[c] : 0;
        rgba[i + c] = a === 0 ? 0 : Math.round((fg[c] * ka + bgc * ba * (1 - ka)) / a);
      }
      rgba[i + 3] = Math.round(a * 255);
    }
  }
  return encodePng(size, size, rgba);
}

mkdirSync(OUT, { recursive: true });
const jobs = [
  ['icon.png', 1024, { bg: NAVY, fg: CYAN, kHeight: 0.56 }],
  // Adaptive icon: Android masks to a circle/squircle; keep K inside the 66% safe zone.
  ['adaptive-icon.png', 1024, { bg: null, fg: CYAN, kHeight: 0.38 }],
  ['adaptive-icon-monochrome.png', 1024, { bg: null, fg: WHITE, kHeight: 0.38 }],
  ['splash-icon.png', 1024, { bg: null, fg: TERRACOTTA, kHeight: 0.62 }],
  ['notification-icon.png', 96, { bg: null, fg: WHITE, kHeight: 0.62 }],
  ['favicon.png', 48, { bg: NAVY, fg: CYAN, kHeight: 0.6, radius: 0.2 }],
];
for (const [name, size, opts] of jobs) {
  writeFileSync(join(OUT, name), render(size, opts));
  console.log('wrote', join('assets/images', name));
}
