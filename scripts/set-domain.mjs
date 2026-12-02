#!/usr/bin/env node
/**
 * Переключает сайт на собственный домен.
 *
 *   node scripts/set-domain.mjs docflow.is-a.dev
 *
 * Меняет canonical, OG, robots, sitemap, IndexNow-хост, тесты и документацию,
 * и создаёт public/CNAME. После этого домен нужно прописать в настройках
 * GitHub Pages:
 *
 *   gh api -X PUT repos/Erzkanzler2k/docx-editor/pages -f cname=<домен>
 *
 * Внимание: запускать только когда DNS уже указывает на сайт, иначе Pages
 * начнёт редиректить старый адрес на неработающий домен.
 */

import { readFile, writeFile } from 'node:fs/promises';

const OLD_BASE = 'https://erzkanzler2k.github.io/docx-editor/';
const OLD_HOST = 'erzkanzler2k.github.io';

const domain = (process.argv[2] ?? '').trim().toLowerCase();
if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) {
  console.error('Укажите домен: node scripts/set-domain.mjs docflow.is-a.dev');
  process.exit(1);
}

const newBase = `https://${domain}/`;

async function edit(path, pairs) {
  const source = await readFile(path, 'utf8');
  let next = source;
  for (const [from, to] of pairs) next = next.split(from).join(to);
  if (next === source) {
    console.warn(`без изменений: ${path}`);
    return;
  }
  await writeFile(path, next);
  console.log(`обновлён: ${path}`);
}

await edit('index.html', [[OLD_BASE, newBase]]);

await edit('public/robots.txt', [
  [`Sitemap: ${OLD_BASE}sitemap.xml`, `Sitemap: ${newBase}sitemap.xml`],
  [`Host: ${OLD_HOST}`, `Host: ${domain}`],
]);

await edit('public/sitemap.xml', [[`<loc>${OLD_BASE}</loc>`, `<loc>${newBase}</loc>`]]);

const indexnow = await readFile('scripts/indexnow.mjs', 'utf8');
await writeFile(
  'scripts/indexnow.mjs',
  indexnow
    .replace(/const HOST = '[^']+';/, `const HOST = '${domain}';`)
    .replace(/const KEY_LOCATION = .*;/, 'const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;'),
);
console.log('обновлён: scripts/indexnow.mjs');

await edit('src/seo.test.ts', [[`const SITE = '${OLD_BASE}';`, `const SITE = '${newBase}';`]]);

for (const path of ['README.md', 'docs/SEO.md']) {
  await edit(path, [
    [OLD_BASE, newBase],
    [`https://${OLD_HOST}/docx-editor/`, newBase],
    [OLD_HOST, domain],
  ]);
}

await writeFile('public/CNAME', `${domain}\n`);
console.log(`создан: public/CNAME (${domain})`);

console.log(`
Дальше:
  1. gh api -X PUT repos/Erzkanzler2k/docx-editor/pages -f cname=${domain}
  2. git add -A && git commit -m "chore: домен ${domain}" && git push
  3. Проверить https://${domain}/ и HTTPS-сертификат
  4. npm run seo:ping — переотправить URL с новым хостом
`);
