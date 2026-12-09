// Clean vector master for the sketch; sample curves for the existing laser timing.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const outline = [
  'M450 22 L590 80 C582 135 638 180 700 140 L800 190 L760 300 C705 296 680 346 720 366 L735 380 L735 440 L730 464 L810 430 L780 510 L835 538 L775 580 C750 664 590 726 450 810 C310 726 150 664 125 580 L65 538 L120 510 L90 430 L170 464 L165 440 L165 380 L180 366 C220 346 195 296 140 300 L100 190 L200 140 C262 180 318 135 310 80 Z',
  'M210 265 Q450 205 690 265',
  'M410 178 C412 160 425 158 434 148 L434 137 C414 110 428 88 450 88 C472 88 486 110 466 137 L466 148 C475 158 488 160 490 178 Z',
  'M355 280 H220 V540 H355 V490 H270 V330 H355 Z',
  'M525 280 H390 V540 H525 V490 H440 V330 H525 Z',
  'M695 280 H560 V435 H645 V490 H560 V540 H695 V385 H610 V330 H695 Z',
  'M170 464 L190 550 Q450 690 710 550 L730 464 M125 580 Q450 790 775 580',
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const paths = await page.evaluate((outline) => outline.flatMap(d => {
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
    }), outline);
    assert(paths.length === 8);
    assert(paths.every(p => p.length > 2 && p.every(([x, y]) => x >= 0 && x <= 900 && y >= 0 && y <= 830)));
    for (const letter of paths.slice(3, 6)) {
      assert.equal(Math.min(...letter.map(p => p[1])), 280);
      assert.equal(Math.max(...letter.map(p => p[1])), 540);
    }
    fs.writeFileSync('src/config/ccs-trace.json', JSON.stringify(paths));
    console.log('Generated clean sketch; CCS cap height and baseline checks passed.');
  } finally { await browser.close(); }
})();
