import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const origin = process.env.RELEASE_ORIGIN;
if (!origin || !origin.startsWith('https://') || new URL(origin).origin !== origin) {
  throw new Error('Set RELEASE_ORIGIN to the exact HTTPS origin for this project');
}
async function check(path, status) {
  const response = await fetch(origin + path, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
  assert.equal(response.status, status, path + ' returned ' + response.status);
  if (path === '/admin') {
    const redirect = new URL(response.headers.get('location'), origin);
    assert.equal(redirect.pathname + redirect.search, '/app?admin-login');
  }
  if (path === '/health') {
    const health = await response.json();
    assert.equal(health.api, 'online');
    assert.equal(health.worker, 'online');
  } else if (path.startsWith('/assets/')) {
    assert.equal(await response.text(), readFileSync('./public' + path, 'utf8'), 'Unexpected asset at ' + path);
  } else await response.body?.cancel();
}
for (let attempt = 1; ; attempt++) {
  try {
    for (const path of ['/health', '/app', '/demo', '/assets/main.js', '/assets/app.css', '/assets/theme.css'])
      await check(path, 200);
    await check('/admin', 302);
    await check('/admin/overview', 401);
    console.log('Web release checks passed.');
    break;
  } catch (error) {
    if (attempt >= 4) throw error;
    console.warn(error.message);
    await wait(10000);
  }
}
