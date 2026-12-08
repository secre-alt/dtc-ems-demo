// Extract ordered centerline strokes from the existing raster artwork.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const src = fs.readFileSync('public/assets/ccs/lineart.png').toString('base64');
    const paths = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = `data:image/png;base64,${src}`;
      await image.decode();
      const w = 450, h = 415;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, w, h);
      const rgba = ctx.getImageData(0, 0, w, h).data;
      const pixels = Uint8Array.from({ length: w * h }, (_, i) => rgba[i * 4 + 3] > 70 ? 1 : 0);
      const offsets = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1];
      // Zhang–Suen thinning preserves connections while reducing strokes to a pen path.
      let changed = true;
      while (changed) {
        changed = false;
        for (let pass = 0; pass < 2; pass++) {
          const remove = [];
          for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
            const i = y * w + x;
            if (!pixels[i]) continue;
            const p = offsets.map(o => pixels[i + o]);
            const count = p.reduce((a, b) => a + b, 0);
            const transitions = p.reduce((a, b, k) => a + (!b && p[(k + 1) % 8] ? 1 : 0), 0);
            if (count < 2 || count > 6 || transitions !== 1) continue;
            if (pass === 0 ? p[0] * p[2] * p[4] || p[2] * p[4] * p[6] : p[0] * p[2] * p[6] || p[0] * p[4] * p[6]) continue;
            remove.push(i);
          }
          for (const i of remove) pixels[i] = 0;
          changed ||= remove.length > 0;
        }
      }
      const neighbors = i => offsets.map(o => i + o).filter(j => j >= 0 && j < pixels.length && Math.abs(j % w - i % w) <= 1 && pixels[j] && (Math.abs(j - i) === 1 || Math.abs(j - i) === w || (!pixels[Math.floor(i / w) * w + j % w] && !pixels[Math.floor(j / w) * w + i % w])));
      const edges = new Set();
      const edge = (a, b) => a < b ? `${a}:${b}` : `${b}:${a}`;
      const strokes = [];
      const starts = Array.from(pixels.keys()).filter(i => pixels[i]);
      starts.sort((a, b) => (neighbors(a).length === 2) - (neighbors(b).length === 2));
      for (const start of starts) for (const next of neighbors(start)) {
        if (edges.has(edge(start, next))) continue;
        const points = [start];
        let prev = start, current = next;
        edges.add(edge(prev, current));
        while (true) {
          points.push(current);
          const ns = neighbors(current);
          if (ns.length !== 2) break;
          const n = ns.find(j => j !== prev);
          if (edges.has(edge(current, n))) break;
          edges.add(edge(current, n));
          prev = current; current = n;
        }
        if (points.length >= 2) strokes.push(points.map(i => [i % w * 2, Math.floor(i / w) * 2]));
      }
      // Follow the nearest available stroke, beginning at the shield's top point.
      const ordered = [];
      let tip = [450, 0];
      while (strokes.length) {
        let best = 0, reverse = false, distance = Infinity;
        strokes.forEach((s, i) => [s[0], s[s.length - 1]].forEach((p, end) => {
          const d = Math.hypot(p[0] - tip[0], p[1] - tip[1]);
          if (d < distance) { best = i; reverse = !!end; distance = d; }
        }));
        const stroke = strokes.splice(best, 1)[0];
        if (reverse) stroke.reverse();
        ordered.push(stroke);
        tip = stroke[stroke.length - 1];
      }
      return ordered;
    }, src);
    assert(paths.length > 100, 'Expected detailed emblem strokes');
    assert(paths.every(p => p.length >= 2 && p.every(([x, y]) => x >= 0 && x < 900 && y >= 0 && y < 830)));
    fs.writeFileSync('src/config/ccs-trace.json', JSON.stringify(paths));
    console.log(`Extracted ${paths.length} CCS strokes`);
  } finally { await browser.close(); }
})();

