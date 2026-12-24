import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';

test('UI source is TypeScript and shared modules have no feature dependencies', () => {
  const root = 'src/ui';
  for (const path of readdirSync(root, {recursive:true})) {
    const file = path.split(sep).join('/');
    assert.doesNotMatch(file, /\.[cm]?jsx?$/, file);
    if (!/\.tsx?$/.test(file)) continue;
    const source = readFileSync(join(root, file), 'utf8');
    if (file.startsWith('shared/')) {
      assert.doesNotMatch(source, /['"]\.\.\/(admin|workspace|pages)\//, file);
    }
    if (file !== 'shared/http.ts') assert.doesNotMatch(source, /\bfetch\s*\(/, file);
    assert.doesNotMatch(source, /from ['"](?:pg|@supabase\/[^'"]*)['"]/, file);
  }
});

test('the theme initializer can run as a classic script before hydration', () => {
  const source = readFileSync('public/assets/theme-init.js','utf8');
  assert.doesNotMatch(source, /\b(import|export)\b/);
});

test('interactive product charts share the same inspection controls', () => {
  for(const file of ['pages/RadarChart','pages/Status','workspace/MonitorAnalytics','workspace/ServerMetrics']){
    const source=readFileSync('src/ui/'+file+'.tsx','utf8');
    assert.ok(source.includes('shared/charts/Chart'),file);
    assert.doesNotMatch(source, /<title>|onPointerMove=/);
  }
});
