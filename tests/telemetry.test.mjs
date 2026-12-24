import { unlink } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test('telemetry defaults to ten-block stacks and an independent latest reading', async t => {
  const outfile = 'dist/telemetry-test-' + process.pid + '.mjs';
  await build({
    entryPoints: ['src/ui/workspace/ServerMetrics.tsx'], bundle: true, outfile,
    platform: 'node', format: 'esm', jsx: 'automatic', packages: 'external',
  });
  t.after(() => unlink(outfile));
  const { ServerMetrics } = await import('../' + outfile);
  const sample = {time: 400000, cpu: 37, memory: 100, memoryUsed: 0, disk: 100, diskUsed: 100, rx: 1000, tx: 0, uptime: 120};
  const history = [99999, 100000, 380000, 400000].map(time => ({...sample, time}));
  const html = renderToStaticMarkup(createElement(ServerMetrics, {sample, history, live: true}));
  assert.equal(html.match(/class="metric-blocks"/g).length, 12);
  // Three reports must cover the entire 200-unit history, even in sparse windows.
  const stacks = [...html.matchAll(/<g class="metric-blocks">(.*?)<\/g>/g)].slice(0, 3);
  const tiles = stacks.flatMap(([,group]) => [...group.matchAll(/<rect x="([^"]+)" y="45" width="([^"]+)"/g)]);
  let edge = 0;
  for (const [,left,width] of tiles) {
    assert.ok(Math.abs(Number(left) - edge) < 0.001);
    edge += Number(width);
  }
  assert.ok(Math.abs(edge - 200) < 0.001);
  const latest = [...html.matchAll(/<g class="metric-blocks metric-readout is-live">(.*?)<\/g>/g)];
  for (const [,group] of latest) assert.match(group, /<rect x="200"/);
  assert.deepEqual(latest.map(([,group]) => group.match(/<rect /g).length), [10,10,10,10]);
  assert.deepEqual(latest.map(([,group]) => (group.match(/block-lit/g) ?? []).length), [4,0,10,10]);
});
