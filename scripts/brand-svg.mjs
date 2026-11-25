/**
 * Builds the Kubat bull SVGs from assets/brand/bull.json (pure, no deps).
 * Used by scripts/generate-icons.mjs; the in-app <BullMark> draws the same JSON.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const BULL = JSON.parse(readFileSync(join(process.cwd(), 'assets', 'brand', 'bull.json'), 'utf8'));
/** Same values as `brandColors` in src/theme/tokens.ts (a test checks). */
export const COLORS = { from: '#C9522A', to: '#8E3418', cream: '#FFF4E6', muzzle: '#F2B48A', ink: '#22160E', terracotta: '#B0431F' };

const ell = (e, fill) => `<ellipse cx="${e.cx}" cy="${e.cy}" rx="${e.rx}" ry="${e.ry}" fill="${fill}" transform="rotate(${e.rot} ${e.cx} ${e.cy})"/>`;
const circ = (c, fill) => `<circle cx="${c.cx}" cy="${c.cy}" r="${c.r}" fill="${fill}"/>`;

/** The head (horns, ears, face, muzzle, eyes, nostrils) in full color. */
export function headSvg() {
  const b = BULL;
  return [
    ...b.horns.map((d) => `<path d="${d}" fill="none" stroke="${COLORS.cream}" stroke-width="${b.hornWidth}" stroke-linecap="round"/>`),
    ...b.ears.map((e) => ell(e, COLORS.cream)),
    ...b.earsInner.map((e) => ell(e, COLORS.muzzle)),
    `<path d="${b.face}" fill="${COLORS.cream}"/>`,
    ell({ ...b.muzzle, rot: 0 }, COLORS.muzzle),
    ...b.nostrils.map((c) => circ(c, COLORS.ink)),
    ...b.eyes.map((c) => circ(c, COLORS.ink)),
  ].join('');
}

/** One-color silhouette (Android themed icon / notification): white shapes, eyes + nostrils cut out, muzzle as a cut-out ring. */
export function silhouetteSvg(color = '#FFFFFF') {
  const b = BULL;
  const shapes = [
    ...b.horns.map((d) => `<path d="${d}" fill="none" stroke="white" stroke-width="${b.hornWidth}" stroke-linecap="round"/>`),
    ...b.ears.map((e) => ell(e, 'white')),
    `<path d="${b.face}" fill="white"/>`,
  ].join('');
  const holes = [
    `<ellipse cx="${b.muzzle.cx}" cy="${b.muzzle.cy}" rx="${b.muzzle.rx}" ry="${b.muzzle.ry}" fill="none" stroke="black" stroke-width="2.2"/>`,
    ...b.nostrils.map((c) => circ(c, 'black')),
    ...b.eyes.map((c) => circ(c, 'black')),
  ].join('');
  return `<defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="108" height="108">${shapes}${holes}</mask></defs><rect width="108" height="108" fill="${color}" mask="url(#m)"/>`;
}

/** Head scaled around its center and placed at the middle of the 108 box (+ optional vertical nudge). */
export function placed(inner, scale, dy = 0) {
  const [cx, cy] = BULL.center;
  return `<g transform="translate(54 ${54 + dy}) scale(${scale}) translate(${-cx} ${-cy})">${inner}</g>`;
}

export const gradientDefs = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${COLORS.from}"/><stop offset="1" stop-color="${COLORS.to}"/></linearGradient></defs>`;

export const svg = (inner, viewBox = '0 0 108 108') => `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

/** Full square tile (iOS icon, legacy Android icon): gradient + head. */
export const tileSvg = (radius = 0) => svg(`${gradientDefs}<rect width="108" height="108" rx="${radius}" fill="url(#g)"/>${placed(headSvg(), 1, 2)}`);
