// Clean vector master for the sketch; sample curves for the existing laser timing.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const outline = [
  '', // Outer contour is extracted from logo.png below.
  'M410 178 C412 160 425 158 434 148 L434 137 C414 110 428 88 450 88 C472 88 486 110 466 137 L466 148 C475 158 488 160 490 178 Z',
  'M213 276 L363 237 L363 318 L315 341 L315 290 L270 304 L270 444 L315 460 L315 410 L362 432 L362 522 L225 491 Z',
  'M379 237 Q450 231 522 237 L520 337 L473 315 L473 278 L424 277 L424 478 L450 490 L475 478 L475 444 L519 424 L516 529 L450 545 L377 527 Z',
  'M537 239 L686 279 L682 368 L631 343 L631 299 L584 283 L584 338 L678 385 L674 489 L533 525 L535 441 L582 420 L582 467 L625 450 L627 409 L536 365 Z',
  'M170 464 C176 515 177 543 205 560 C355 640 545 640 695 560 C723 543 724 515 730 464',
  'M735 490 L855 428 L827 503 L888 525 L810 580 Z',
  'M165 490 L45 428 L73 503 L12 525 L90 580 Z',
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const paths = await page.evaluate(async ({ outline, logo }) => {
      const image = new Image();
      image.src = logo;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 900; canvas.height = 830;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, 900, 830);
      const rgba = ctx.getImageData(0, 0, 900, 830).data;
      const solid = (x, y) => x >= 0 && x < 900 && y >= 0 && y < 830 && rgba[(y * 900 + x) * 4 + 3] >= 128;
      const edges = new Map();
      const key = (x, y) => y * 901 + x;
      const edge = (x, y, xx, yy) => edges.set(key(x, y), key(xx, yy));
      for (let y = 0; y < 830; y++) for (let x = 0; x < 900; x++) {
        if (!solid(x, y)) continue;
        if (!solid(x, y - 1)) edge(x, y, x + 1, y);
        if (!solid(x + 1, y)) edge(x + 1, y, x + 1, y + 1);
        if (!solid(x, y + 1)) edge(x + 1, y + 1, x, y + 1);
        if (!solid(x - 1, y)) edge(x, y + 1, x, y);
      }
      const loops = [];
      while (edges.size) {
        const start = edges.keys().next().value;
        let at = start;
        const points = [];
        while (edges.has(at)) {
          points.push([at % 901, Math.floor(at / 901)]);
          const next = edges.get(at);
          edges.delete(at); at = next;
        }
        if (at === start) points.push(points[0]);
        loops.push(points);
      }
      // Simplify pixel stairs without moving the contour more than one pixel.
      const simplify = points => {
        if (points.length < 3) return points;
        const [ax, ay] = points[0], [bx, by] = points[points.length - 1];
        let best = 0, index = 0;
        points.forEach(([x, y], i) => {
          const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
          const distance = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
          if (distance > best) { best = distance; index = i; }
        });
        return best > 1 ? [...simplify(points.slice(0, index + 1)).slice(0, -1), ...simplify(points.slice(index))] : [points[0], points[points.length - 1]];
      };
      const source = simplify(loops.sort((a, b) => b.length - a.length)[0]);
      // Mirror the clean left edge instead of following the source's S-shaped notch.
      const left = source.filter(([x]) => x <= 450);
      const bottom = left.reduce((best, p, i) => p[1] > left[best][1] ? i : best, 0);
      const side = [...left.slice(bottom), ...left.slice(0, bottom)];
      side[0] = [450, Math.max(...source.map(p => p[1]))];
      side[side.length - 1] = [450, Math.min(...source.map(p => p[1]))];
      const contour = [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [900 - x, y])];
      outline[0] = contour.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
      return outline.flatMap(d => {
      // Separate pen lifts so the laser never draws a connector across the emblem.
      return d.match(/M[^M]+/g).map(segment => {
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', segment);
        const length = path.getTotalLength();
        const steps = Math.ceil(length / 1.5);
        return Array.from({ length: steps + 1 }, (_, i) => {
          const p = path.getPointAtLength(length * i / steps);
          return [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100];
        });
      });
      });
    }, { outline, logo: 'data:image/png;base64,' + fs.readFileSync('public/assets/ccs/logo.png').toString('base64') });
    assert(paths.length === 8);
    assert(paths.every(p => p.length > 2 && p.every(([x, y]) => x >= 0 && x <= 900 && y >= 0 && y <= 830)));
    // The middle C deliberately extends below the outer letters, as in logo.png.
    const bottoms = paths.slice(2, 5).map(p => Math.max(...p.map(v => v[1])));
    assert(bottoms[1] > bottoms[0] + 15 && bottoms[1] > bottoms[2] + 15);
    fs.writeFileSync('src/config/ccs-trace.json', JSON.stringify(paths));
    console.log('Generated clean sketch; perspective CCS geometry checks passed.');
  } finally { await browser.close(); }
})();
