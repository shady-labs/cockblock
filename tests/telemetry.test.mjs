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
  assert.equal(html.match(/viewBox="0 0 192 50"/g).length, 5);
  assert.equal(html.match(/class="block-idle"/g).length, 120);
  assert.equal(html.match(/24 samples/g).length, 5);
  const latest = [...html.matchAll(/<g transform="translate\(184 0\)" class="is-latest drop" data-tone="[^"]+">(.*?)<\/g>/g)];
  assert.deepEqual(latest.map(([,group]) => (group.match(/h6v4/g) ?? []).length - 10), [4,0,10,10,0]);
  const values = [0, 69.9, 70, 89.9, 90, 100];
  const thresholds = values.map((cpu, time) => ({...sample, cpu, memoryUsed:cpu, diskUsed:cpu, time}));
  const mixed = renderToStaticMarkup(createElement(ServerMetrics, {sample:thresholds.at(-1), history:thresholds, live:true}));
  const tones = [...mixed.matchAll(/<g [^>]*data-tone="([^"]+)"/g)].map(match => match[1]);
  const expected = ['healthy','healthy','degraded','degraded','down','down'];
  assert.deepEqual(tones, [...expected, ...expected, ...expected, ...values.map(() => 'neutral'), ...values.map(() => 'neutral')]);
  const sparse = renderToStaticMarkup(createElement(ServerMetrics, {sample, history:[sample], live:false}));
  assert.equal(sparse.match(/class="is-latest"/g).length, 5);
  assert.doesNotMatch(sparse, /is-latest drop/);
});
