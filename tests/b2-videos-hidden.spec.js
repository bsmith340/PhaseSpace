// The B2 past-paper videos show CCEA's exam pages, so they stay off the site until CCEA gives permission.
// Their files are in parked/b2-videos/ (its README says how to restore them and to delete this file).
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'further-maths');
const EXTERNAL_HOST = /^https?:\/\/(?!localhost)/i;

test('no B2 video file is in the published folder or named by the shell or service worker', () => {
  const files = fs.readdirSync(SITE, { recursive: true }).map(f => String(f).replaceAll('\\', '/'));
  expect(files.filter(f => /b2-(videos|pen)|assets\/pp\//.test(f))).toEqual([]);
  for (const f of ['index.html', 'sw.js']) expect(fs.readFileSync(path.join(SITE, f), 'utf8')).not.toMatch(/b2-(videos|pen)|assets\/pp\//);
});

for (const route of ['#/bd2/papers', '#/bd2/papers/video/2024', '#/bd2/papers/video/2025', '#/bd2/papers/video/2026']) {
  test(`shows only the official CCEA links: ${route}`, async ({ page }) => {
    const requests = [];
    page.on('request', r => requests.push(r.url()));
    await page.route(EXTERNAL_HOST, r => r.abort());
    await page.goto(`/index.html${route}`, { waitUntil: 'load' });
    await expect(page.locator('.bio-pp')).toBeVisible();
    await expect(page.locator('a[href*="papers/video"], .b2v-list, #b2vp')).toHaveCount(0);
    expect(requests.filter(u => /b2-(videos|pen)|assets\/pp\//.test(u))).toEqual([]);
  });
}
