// Генерация иконок PWA из векторного макета.
// Запуск: npm run icons
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const iconsDir = path.join(publicDir, 'icons');

const HEART_PATH =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

/**
 * @param {{ size: number, rounded: boolean, compact?: boolean }} options
 */
function buildSvg({ size, rounded, compact = false }) {
  const radius = rounded ? size * 0.225 : 0;
  // Для maskable-иконки рисунок меньше и ближе к центру, чтобы пережить обрезку по маске.
  const bigScale = compact ? size * 0.0245 : size * 0.0295;
  const bigX = compact ? size * 0.222 : size * 0.2;
  const bigY = compact ? size * 0.222 : size * 0.205;
  const smallScale = bigScale * 0.42;
  const smallX = bigX + bigScale * 15.2;
  const smallY = bigY + bigScale * 11.4;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7c3aed"/>
      <stop offset="0.48" stop-color="#c026d3"/>
      <stop offset="1" stop-color="#f43f8e"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.86" cy="0.08" r="0.62">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="bottom" cx="0.1" cy="1" r="0.7">
      <stop offset="0" stop-color="#3b0764" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#3b0764" stop-opacity="0"/>
    </radialGradient>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="${size * 0.018}" stdDeviation="${size * 0.022}" flood-color="#4a0525" flood-opacity="0.42"/>
    </filter>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#bg)"/>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#glow)"/>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#bottom)"/>
  <g filter="url(#shadow)" fill="#ffffff">
    <path d="${HEART_PATH}" transform="translate(${bigX} ${bigY}) scale(${bigScale})"/>
  </g>
  <g filter="url(#shadow)" fill="#ffe4f1">
    <path d="${HEART_PATH}" transform="translate(${smallX} ${smallY}) scale(${smallScale})"/>
  </g>
</svg>`;
}

async function renderPng(svg, filePath, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toFile(filePath);
}

async function main() {
  await mkdir(iconsDir, { recursive: true });

  // favicon.svg — лёгкая версия с округлёнными углами (64×64).
  const favicon = buildSvg({ size: 64, rounded: true });
  await writeFile(path.join(publicDir, 'favicon.svg'), favicon, 'utf8');

  await renderPng(buildSvg({ size: 512, rounded: true }), path.join(iconsDir, 'icon-192.png'), 192);
  await renderPng(buildSvg({ size: 512, rounded: true }), path.join(iconsDir, 'icon-512.png'), 512);
  await renderPng(
    buildSvg({ size: 512, rounded: false, compact: true }),
    path.join(iconsDir, 'maskable-512.png'),
    512,
  );
  await renderPng(
    buildSvg({ size: 512, rounded: false }),
    path.join(publicDir, 'apple-touch-icon.png'),
    180,
  );

  console.log('Иконки готовы:');
  console.log('  public/favicon.svg');
  console.log('  public/apple-touch-icon.png (180×180)');
  console.log('  public/icons/icon-192.png (192×192)');
  console.log('  public/icons/icon-512.png (512×512)');
  console.log('  public/icons/maskable-512.png (512×512, maskable)');
}

main().catch((error) => {
  console.error('Не удалось сгенерировать иконки:', error);
  process.exit(1);
});
