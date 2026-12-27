// Постобработка production-сборки.
// 1. dist/404.html — копия index.html: нужна для GitHub Pages, чтобы прямые ссылки
//    вида /app/wishes или /join/ABCD2345 открывали приложение (SPA-фолбэк).
//    На Netlify/Cloudflare Pages работает public/_redirects, на Vercel — vercel.json.
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const indexFile = path.join(distDir, 'index.html');
const fallbackFile = path.join(distDir, '404.html');

if (existsSync(indexFile)) {
  copyFileSync(indexFile, fallbackFile);
  console.log('postbuild: dist/404.html создан (SPA-фолбэк для GitHub Pages)');
} else {
  console.warn('postbuild: dist/index.html не найден — 404.html не создан');
}
