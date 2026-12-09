const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const files = [...Array.from({ length: 7 }, (_, i) => `mask_${i}.png`), 'gold.png'];
    const sources = files.map(f => 'data:image/png;base64,' + fs.readFileSync(`public/assets/ccs/${f}`).toString('base64'));
    const trace = JSON.parse(fs.readFileSync('src/config/ccs-trace.json', 'utf8'));
    const result = await page.evaluate(async ({ sources, trace }) => {
      const w = 900, h = 830, size = w * h;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      const layers = [];
      for (const src of sources) {
        const image = new Image(); image.src = src; await image.decode();
        ctx.clearRect(0, 0, w, h); ctx.drawImage(image, 0, 0, w, h);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        layers.push(Uint8Array.from({ length: size }, (_, i) => rgba[i * 4 + 3]));
      }
      // Vote over a small neighborhood to remove thin fragments from adjacent parts.
      const scores = layers.slice(0, 7).map(alpha => {
        const stride = w + 1, integral = new Float64Array((w + 1) * (h + 1));
        for (let y = 0; y < h; y++) {
          let row = 0;
          for (let x = 0; x < w; x++) {
            row += alpha[y * w + x];
            integral[(y + 1) * stride + x + 1] = row + integral[y * stride + x + 1];
          }
        }
        return Float32Array.from({ length: size }, (_, i) => {
          const x = i % w, y = Math.floor(i / w);
          const x0 = Math.max(0, x - 3), x1 = Math.min(w, x + 4);
          const y0 = Math.max(0, y - 3), y1 = Math.min(h, y + 4);
          return integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];
        });
      });
      const owners = new Int8Array(size).fill(-1);
      const queue = [];
      for (let i = 0; i < size; i++) {
        if (!layers[7][i]) continue;
        let best = -1, score = 0;
        scores.forEach((s, k) => { if (s[i] > score) { best = k; score = s[i]; } });
        if (best >= 0) { owners[i] = best; queue.push(i); }
      }
      // Assign any uncovered source pixels to the nearest existing region.
      for (let n = 0; n < queue.length; n++) {
        const i = queue[n];
        for (const j of [i - w, i + w, i - 1, i + 1]) {
          if (j < 0 || j >= size || Math.abs(j % w - i % w) > 1 || !layers[7][j] || owners[j] >= 0) continue;
          owners[j] = owners[i]; queue.push(j);
        }
      }
      const counts = new Array(7).fill(0);
      // Keep complete letter faces in the monogram stage, including their bevels.
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ctx.strokeStyle = '#fff'; ctx.lineWidth = 12; ctx.lineJoin = 'miter';
      for (const points of trace.slice(2, 5)) {
        ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      const letters = ctx.getImageData(0, 0, w, h).data;
      ctx.clearRect(0, 0, w, h);
      ctx.beginPath(); ctx.moveTo(202, 238); ctx.quadraticCurveTo(450, 145, 698, 238);
      ctx.lineTo(698, 285); ctx.quadraticCurveTo(450, 186, 202, 285); ctx.closePath(); ctx.fill();
      const title = ctx.getImageData(0, 0, w, h).data;
      for (let i = 0; i < size; i++) {
        if (!layers[7][i]) continue;
        if (letters[i * 4 + 3] > 128 && owners[i] !== 4) owners[i] = 3;
        if (title[i * 4 + 3] > 128) owners[i] = 5;
      }
      let uncovered = 0;
      for (let i = 0; i < size; i++) {
        if (layers[7][i] && owners[i] < 0) {
          const nearest = queue.reduce((best, j) => {
            const distance = (j % w - i % w) ** 2 + (Math.floor(j / w) - Math.floor(i / w)) ** 2;
            return distance < best.distance ? { index: j, distance } : best;
          }, { index: queue[0], distance: Infinity });
          owners[i] = owners[nearest.index];
        }
        if (layers[7][i] && owners[i] < 0) uncovered++;
        if (owners[i] >= 0) counts[owners[i]]++;
      }
      const images = counts.map((_, k) => {
        const image = ctx.createImageData(w, h);
        for (let i = 0; i < size; i++) if (owners[i] === k) {
          image.data[i * 4] = image.data[i * 4 + 1] = image.data[i * 4 + 2] = image.data[i * 4 + 3] = 255;
        }
        ctx.putImageData(image, 0, 0);
        return canvas.toDataURL('image/png').split(',')[1];
      });
      return { images, counts, uncovered };
    }, { sources, trace });
    assert.equal(result.uncovered, 0, 'Every gold pixel must belong to exactly one fill region');
    assert(result.counts.every(n => n > 1000), 'All seven sections must survive cleanup');
    result.images.forEach((png, i) => fs.writeFileSync(`public/assets/ccs/fill_${i}.png`, Buffer.from(png, 'base64')));
    console.log('Seven clean, non-overlapping masks generated; full gold coverage verified.');
  } finally { await browser.close(); }
})();
