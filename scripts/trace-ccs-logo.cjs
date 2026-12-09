// Clean vector master for the sketch; sample curves for the existing laser timing.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const outline = [
  'M450 22 L590 80 C582 135 638 180 700 140 L800 190 L760 300 C705 296 680 346 720 366 L735 380 L735 440 L730 464 L810 430 L780 510 L835 538 L775 580 C750 664 590 726 450 810 C310 726 150 664 125 580 L65 538 L120 510 L90 430 L170 464 L165 440 L165 380 L180 366 C220 346 195 296 140 300 L100 190 L200 140 C262 180 318 135 310 80 Z',
  'M210 265 Q450 205 690 265',
  'M410 178 C412 160 425 158 434 148 L434 137 C414 110 428 88 450 88 C472 88 486 110 466 137 L466 148 C475 158 488 160 490 178 Z',
  'M213 276 L363 237 L363 318 L315 341 L315 290 L270 304 L270 444 L315 460 L315 410 L362 432 L362 522 L225 491 Z',
  'M379 237 Q450 231 522 237 L520 337 L473 315 L473 278 L424 277 L424 478 L450 490 L475 478 L475 444 L519 424 L516 529 L450 545 L377 527 Z',
  'M537 239 L686 279 L682 368 L631 343 L631 299 L584 283 L584 338 L678 385 L674 489 L533 525 L535 441 L582 420 L582 467 L625 450 L627 409 L536 365 Z',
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
    // The middle C deliberately extends below the outer letters, as in logo.png.
    const bottoms = paths.slice(3, 6).map(p => Math.max(...p.map(v => v[1])));
    assert(bottoms[1] > bottoms[0] + 15 && bottoms[1] > bottoms[2] + 15);
    fs.writeFileSync('src/config/ccs-trace.json', JSON.stringify(paths));
    console.log('Generated clean sketch; perspective CCS geometry checks passed.');
  } finally { await browser.close(); }
})();
