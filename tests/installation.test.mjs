import test from 'node:test';
import assert from 'node:assert/strict';
import { installCommand, installOptions, suggestedSystem } from '../src/ui/workspace/installation.ts';

import release from '../src/ui/shared/agent-release.json' with { type: 'json' };

const origin = 'https://pilot.example';
const code = 'ovi_' + 'a'.repeat(43);
const form = new FormData();
form.set('docker', 'on');
form.set('checks', 'api http://127.0.0.1:8000/health\ndb tcp://192.168.0.2:5432');
const options = installOptions(form);

test('server OS selection and Linux shell compatibility', () => {
  assert.equal(suggestedSystem('Win32'), 'windows');
  assert.equal(suggestedSystem('MacIntel'), 'darwin');
  assert.equal(suggestedSystem('Linux x86_64'), 'linux');
  const cmd = installCommand('linux', origin, code, options);
  assert.match(cmd, /install\.sh' \| OVERLINE_URL=/);
  assert.ok(cmd.endsWith(" OVERLINE_DOCKER=1 OVERLINE_CHECKS='" + btoa(options.checks) + "' sh"));
  assert.throws(() => installCommand('linux', origin, undefined, options));
  assert.throws(() => installCommand('windows', 'http://example.com', code, options));
});

test('desktop commands pin both architectures and encode checks as data', () => {
  for (const platform of ['windows','darwin']) {
    const cmd = installCommand(platform,origin,code,options);
    assert.ok(cmd.includes(release.version + '/downbad-agent-' + platform + '-'));
    for (const digest of Object.values(release.hashes[platform])) assert.ok(cmd.includes(digest));
    assert.equal(cmd.split('\n').length,1);
    assert.equal(cmd.match(/[a-f0-9]{64}/g)?.length,2);
    assert.ok(!cmd.includes('127.0.0.1'));
    const data=cmd.match(/'(eyJ[A-Za-z0-9+/=]+)'/)[1];
    assert.deepEqual(JSON.parse(atob(data)), {origin,code,...options,docker: platform === 'darwin'});
    if (platform === 'windows') {
      assert.match(cmd,/WindowsBuiltInRole\]::Administrator/);
      assert.match(cmd,/Get-FileHash.*\| & \$f install/);
      assert.doesNotMatch(cmd,/OVERLINE_URL=|\bsh\b/);
    } else {
      assert.match(cmd,/shasum .*\.\/agent install/);
    }
  }
  const invalid = new FormData();
  invalid.set('checks','web https://example.com');
  assert.throws(() => installOptions(invalid));
});
