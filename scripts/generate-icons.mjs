import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'public', 'icons');

fs.mkdirSync(ICONS_DIR, { recursive: true });

/**
 * Generates an SVG document wrapping the KlinikaPraktyk map-pin + Psi (Ψ) mark
 * for standard app icons, iOS apple-touch-icon, or Android maskable safe-zone icons.
 */
function buildIconSvg({ rounded = true, scale = 0.86 } = {}) {
  const rx = rounded ? 112 : 0;
  const tx = (512 * (1 - scale)) / 2;
  const ty = (512 * (1 - scale)) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="${rx}" fill="#0F2C4C" />
  <g transform="translate(${tx.toFixed(2)}, ${ty.toFixed(2)}) scale(${scale})">
    <path
      d="M256 58C170 58 106 120 106 206C106 304 198 386 246 436C252 442 260 442 266 436C314 386 406 304 406 206C406 120 342 58 256 58Z"
      fill="#F6F8FA"
    />
    <path
      d="M256 116V294"
      stroke="#0F2C4C"
      stroke-width="28"
      stroke-linecap="round"
    />
    <path
      d="M182 154C182 224 214 246 256 246C298 246 330 224 330 154"
      stroke="#0D8A72"
      stroke-width="26"
      stroke-linecap="round"
      fill="none"
    />
    <circle cx="256" cy="368" r="15" fill="#0D8A72" />
  </g>
</svg>`;
}

const TARGETS = [
  {
    filename: 'icon-192.png',
    width: 192,
    svg: buildIconSvg({ rounded: true, scale: 0.86 }),
  },
  {
    filename: 'icon-512.png',
    width: 512,
    svg: buildIconSvg({ rounded: true, scale: 0.86 }),
  },
  {
    // Android adaptive maskable safe zone: inner 80% circle -> keep mark inside ~66%
    filename: 'icon-512-maskable.png',
    width: 512,
    svg: buildIconSvg({ rounded: false, scale: 0.66 }),
  },
  {
    // iOS applies its own squircle mask; full-bleed solid navy avoids black corners
    filename: 'apple-touch-icon.png',
    width: 180,
    svg: buildIconSvg({ rounded: false, scale: 0.8 }),
  },
];

for (const target of TARGETS) {
  const resvg = new Resvg(target.svg, {
    fitTo: {
      mode: 'width',
      value: target.width,
    },
  });
  const pngBuffer = resvg.render().asPng();
  const outPath = path.join(ICONS_DIR, target.filename);
  fs.writeFileSync(outPath, pngBuffer);
  console.log(
    `[generate-icons] Wrote ${path.relative(ROOT, outPath)} (${target.width}x${target.width}, ${pngBuffer.length} bytes)`,
  );
}
