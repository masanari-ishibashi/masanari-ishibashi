// Renders the そっと帖 icon set from one SVG mark using headless Chromium.
// Usage: node scripts/make-icons.js assets/images  (requires playwright)
const { chromium } = require('playwright');
const path = require('path');

const OUT = process.argv[2];
const CREAM = '#F5EFE3';

// The mark: a small two-leaf sprout rising from soft ground, drawn in a
// 1024 box. `fill` overrides every color (used for the monochrome icon).
function mark(fill) {
  const c = (x) => fill ?? x;
  // Leaves are lens shapes (two quadratic curves) so both ends taper to a point.
  // The group re-centres the drawing's bounding box and enlarges it so the
  // mark stays legible at small home-screen sizes.
  return `<g transform="translate(512 512) scale(1.22) translate(-530 -540)">
    <ellipse cx="512" cy="748" rx="160" ry="24" fill="${c('#E4D8C2')}"/>
    <path d="M512 746 C 512 660, 508 580, 510 486" stroke="${c('#2F6B45')}"
          stroke-width="30" stroke-linecap="round" fill="none"/>
    <path d="M506 540 Q 470 371 300 400 Q 336 569 506 540 Z" fill="${c('#3F8F5B')}"/>
    <path d="M512 482 Q 575 303 760 330 Q 699 507 512 482 Z" fill="${c('#6DB27D')}"/>
    <circle cx="688" cy="616" r="20" fill="${c('#E0B45A')}"/>
  </g>`;
}

// size: output px. scale: mark size relative to the canvas (adaptive icons
// need the mark inside the central safe zone). bg: background or null.
function svg({ size, scale = 1, bg = CREAM, fill }) {
  const t = (1 - scale) * 512;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    ${bg ? `<rect width="1024" height="1024" fill="${bg}"/>` : ''}
    <g transform="translate(${t} ${t}) scale(${scale})">${mark(fill)}</g>
  </svg>`;
}

const targets = [
  // iOS + generic app icon: opaque, full-bleed (the OS rounds the corners).
  { file: 'icon.png', size: 1024, scale: 1.0 },
  // Android adaptive icon layers (mark kept inside the ~66% safe zone).
  { file: 'android-icon-foreground.png', size: 1024, scale: 0.62, bg: null },
  { file: 'android-icon-background.png', size: 1024, scale: 0, bg: CREAM, empty: true },
  { file: 'android-icon-monochrome.png', size: 1024, scale: 0.62, bg: null, fill: '#FFFFFF' },
  // Splash: transparent mark, sized by expo-splash-screen's imageWidth.
  { file: 'splash-icon.png', size: 1024, scale: 1.0, bg: null },
  { file: 'favicon.png', size: 48, scale: 1.0 },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const t of targets) {
    const body = t.empty
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="${t.size}" height="${t.size}"><rect width="100%" height="100%" fill="${t.bg}"/></svg>`
      : svg(t);
    await page.setViewportSize({ width: t.size, height: t.size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${body}</body></html>`
    );
    await page.locator('svg').screenshot({
      path: path.join(OUT, t.file),
      omitBackground: t.bg === null,
    });
    console.log('wrote', t.file);
  }
  await browser.close();
})();
