#!/usr/bin/env node
/**
 * Пинг IndexNow: сообщает Яндексу и Bing об обновлении сайта.
 * Google IndexNow не поддерживает — для него нужен Search Console.
 *
 * Использование: node scripts/indexnow.mjs [url ...]
 */

const HOST = 'erzkanzler2k.github.io';
const KEY = 'd0c7f4b2a91e4a3f8b6c5d2e1f0a9b7c';
const KEY_LOCATION = `https://${HOST}/docx-editor/${KEY}.txt`;

const urls =
  process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : [`https://${HOST}/docx-editor/`];

const payload = {
  host: HOST,
  key: KEY,
  keyLocation: KEY_LOCATION,
  urlList: urls,
};

const endpoints = ['https://api.indexnow.org/indexnow', 'https://yandex.com/indexnow'];

for (const endpoint of endpoints) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });
    console.log(`${endpoint} → ${response.status} ${response.statusText}`);
  } catch (error) {
    console.error(`${endpoint} → ошибка: ${error.message}`);
    process.exitCode = 1;
  }
}
