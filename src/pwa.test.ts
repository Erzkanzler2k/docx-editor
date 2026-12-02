import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const exists = (path: string) => existsSync(resolve(process.cwd(), path));

describe('PWA', () => {
  it('манифест описывает приложение и содержит иконки 192 и 512', () => {
    const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      lang: string;
      icons: Array<{ src: string; sizes: string; type: string }>;
    };

    expect(manifest.name).toContain('DocFlow');
    expect(manifest.short_name).toBe('DocFlow');
    expect(manifest.start_url).toBe('./');
    expect(manifest.display).toBe('standalone');
    expect(manifest.lang).toBe('ru');

    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.every((icon) => icon.type === 'image/png')).toBe(true);
  });

  it('файлы иконок существуют и не пустые', () => {
    for (const file of ['public/icon-192.png', 'public/icon-512.png', 'public/icon-maskable-512.png']) {
      expect(exists(file), file).toBe(true);
      expect(statSync(resolve(process.cwd(), file)).size).toBeGreaterThan(500);
    }
  });

  it('service worker кэширует оболочку и умеет отдавать её офлайн', () => {
    const sw = read('public/sw.js');
    expect(sw).toMatch(/CACHE_VERSION = 'docflow-v\d+'/);
    expect(sw).toContain("addEventListener('install'");
    expect(sw).toContain("addEventListener('activate'");
    expect(sw).toContain("addEventListener('fetch'");
    expect(sw).toContain("request.mode === 'navigate'");
    expect(sw).toContain("caches.match('./index.html')");
    expect(sw).toContain("'./index.html'");
  });

  it('index.html подключает манифест и иконку для iOS', () => {
    const html = read('index.html');
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon" href="./icon-192.png"');
    expect(html).toContain('apple-mobile-web-app-capable');
  });

  it('регистрация service worker включена только в собранной версии', () => {
    const main = read('src/main.tsx');
    expect(main).toContain('serviceWorker.register');
    expect(main).toContain('import.meta.env.PROD');
  });
});
