import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const SITE = 'https://erzkanzler2k.github.io/docx-editor/';
const INDEXNOW_KEY = 'd0c7f4b2a91e4a3f8b6c5d2e1f0a9b7c';

describe('SEO-артефакты', () => {
  it('robots.txt разрешает обход и ссылается на sitemap', () => {
    const robots = read('public/robots.txt');
    expect(robots).toMatch(/User-agent:\s*\*/);
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
  });

  it('sitemap.xml — валидный XML с абсолютным URL главной', () => {
    const sitemap = read('public/sitemap.xml');
    expect(sitemap.startsWith('<?xml')).toBe(true);
    expect(sitemap).toContain('<urlset');
    expect(sitemap).toContain(`<loc>${SITE}</loc>`);
    expect(sitemap).toContain('</urlset>');
  });

  it('index.html содержит канонический URL, OG-разметку и JSON-LD', () => {
    const html = read('index.html');
    expect(html).toContain('lang="ru"');
    expect(html).toContain(`<link rel="canonical" href="${SITE}" />`);
    expect(html).toContain('og:title');
    expect(html).toContain('twitter:card');
    expect(html).toContain('application/ld+json');
    expect(html).toContain('"@type": "WebApplication"');
    expect(html).toMatch(/<meta\s+name="description"/);
  });

  it('файл подтверждения Яндекс.Вебмастера отдаётся с нужным содержимым', () => {
    const html = read('public/yandex_86bfd8e00a92f7f9.html');
    expect(html).toContain('Verification: 86bfd8e00a92f7f9');
  });

  it('IndexNow-ключ лежит в корне сайта и совпадает с ключом пинга', () => {
    const keyFile = read(`public/${INDEXNOW_KEY}.txt`).trim();
    expect(keyFile).toBe(INDEXNOW_KEY);
    expect(INDEXNOW_KEY).toMatch(/^[a-z0-9]{8,128}$/i);
    const script = read('scripts/indexnow.mjs');
    expect(script).toContain(INDEXNOW_KEY);
  });
});
