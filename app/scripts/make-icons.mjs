// Draws Tafel's app icons (a plate with a serif T) and writes the PNGs to public/icons.
// Run once after changing the design: node app/scripts/make-icons.mjs  (needs `sharp`).
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require('sharp'); } catch { sharp = require(execSync('npm root -g').toString().trim() + '/sharp'); }
const out = new URL('../public/icons/', import.meta.url).pathname;
const INK = '#454b39', PAPER = '#fbf9f3', SAGE = '#dfe7d2';

// scale: how much of the square the plate fills (maskable icons keep to the middle 80%).
const svg = (scale, round = false) => {
  const c = 256, r = 200 * scale, inner = 150 * scale, k = scale;
  const T = `<g fill="${INK}">
    <rect x="${c - 78 * k}" y="${c - 72 * k}" width="${156 * k}" height="${24 * k}"/>
    <rect x="${c - 78 * k}" y="${c - 72 * k}" width="${10 * k}" height="${40 * k}"/>
    <rect x="${c + 68 * k}" y="${c - 72 * k}" width="${10 * k}" height="${40 * k}"/>
    <rect x="${c - 15 * k}" y="${c - 60 * k}" width="${30 * k}" height="${140 * k}"/>
    <rect x="${c - 38 * k}" y="${c + 72 * k}" width="${76 * k}" height="${10 * k}"/></g>`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    ${round ? `<circle cx="256" cy="256" r="256" fill="${INK}"/>` : `<rect width="512" height="512" fill="${INK}"/>`}
    <circle cx="${c}" cy="${c}" r="${r}" fill="${PAPER}"/>
    <circle cx="${c}" cy="${c}" r="${inner}" fill="${SAGE}" stroke="${INK}" stroke-opacity=".25" stroke-width="${3 * k}"/>
    ${T}</svg>`);
};
const write = (buf, size, name) => sharp(buf).resize(size, size).png().toFile(out + name);
await Promise.all([
  write(svg(1), 192, 'icon-192.png'),
  write(svg(1), 512, 'icon-512.png'),
  write(svg(0.78), 512, 'maskable-512.png'),
  write(svg(0.78), 192, 'maskable-192.png'),
  write(svg(0.9), 180, 'apple-touch-icon.png'),
  write(svg(1), 32, 'favicon-32.png'),
]);
console.log('icons written to', out);
