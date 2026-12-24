import { unlink } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('telemetry defaults to 24 ten-block stacks with the final sample highlighted once', async t => {
  const outfile = 'dist/telemetry-test-' + process.pid + '.mjs';
  await build({
    entryPoints: ['src/ui/workspace/ServerMetrics.tsx'], bundle: true, outfile,
    platform: 'node', format: 'esm', jsx: 'automatic', packages: 'external',
  });
  t.after(() => unlink(outfile));
  const { ServerMetrics } = await import('../' + outfile);
  const sample = {time: 400000, cpu: 37, memory: 100, memoryUsed: 0, disk: 100, diskUsed: 100, rx: 1000, tx: 0, uptime: 120};
  const history = Array.from({ length: 30 }, (_, i) => ({ ...sample, time: sample.time - (29 - i) * 30000 }));
  const html = renderToStaticMarkup(createElement(ServerMetrics, {sample, history, live: true}));
  assert.equal(html.match(/viewBox="0 0 192 50"/g).length, 4);
  assert.equal(html.match(/class="block-idle"/g).length, 96);
  assert.equal(html.match(/24 samples/g).length, 4);
  const latest = [...html.matchAll(/<g transform="translate\(184 0\)" class="is-latest drop">(.*?)<\/g>/g)];
  assert.deepEqual(latest.map(([,group]) => (group.match(/h6v4/g) ?? []).length - 10), [4,0,10,10]);
  const sparse = renderToStaticMarkup(createElement(ServerMetrics, {sample, history:[sample], live:false}));
  assert.equal(sparse.match(/class="is-latest"/g).length, 4);
  assert.doesNotMatch(sparse, /is-latest drop/);
});
