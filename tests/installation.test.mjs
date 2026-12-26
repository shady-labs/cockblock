import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {updatePolicy} from '../src/ui/workspace/update-policy.ts';
import { updateCommand, installCommand, installOptions, suggestedSystem } from '../src/ui/workspace/installation.ts';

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

test('existing machines get a pinned one-liner without an enrollment code or workspace data', () => {
  for (const platform of ['linux','darwin','windows']) for (const action of ['enable','apply']) {
    const cmd = updateCommand(platform, action);
    assert.equal(cmd.split('\n').length,1);
    assert.ok(cmd.includes(release.base + '/downbad-agent-' + platform + '-'));
    for (const hash of Object.values(release.hashes[platform])) assert.ok(cmd.includes(hash));
    assert.doesNotMatch(cmd,/ovi_|ova_|OVERLINE|\benroll\b|\.\/agent install/);
    assert.ok(cmd.includes('updates '+action));
    if (platform==='windows') {
      assert.match(cmd,/WindowsBuiltInRole\]::Administrator.*Get-FileHash.*throw 'Agent checksum mismatch'.*& \$f updates/);
    } else {
      assert.match(cmd,/set -eu;.*curl .*sha.* -c -; chmod 700 agent; .\/agent updates/);
      assert.equal(execFileSync('sh',['-n','-c',cmd],{encoding:'utf8'}),'');
    }
  }
  assert.match(updateCommand('linux','enable',true), /updates enable linux\)$/);
  assert.match(updateCommand('darwin','apply',true), /updates apply\)$/);
});

test('update policy validates stable pins, monotonic versions and bounded overnight UTC windows', () => {
  const data = new FormData();
  assert.deepEqual(updatePolicy(data),{automatic:false,pin:'',windowUTC:''});
  data.set('automatic','on');
  data.set('pin','v1.10.0');
  data.set('from','23:58');
  data.set('until','00:03');
  assert.deepEqual(updatePolicy(data,'v1.9.9'),{automatic:true,pin:'v1.10.0',windowUTC:'23:58-00:03'});
  assert.throws(()=>updatePolicy(data),/report/);
  for (const pin of ['v1.0.0','v1.4.01','v1.4.1-rc.0','latest','1.4.0','v1000000.0.0']) {
    data.set('pin',pin);
    assert.throws(()=>updatePolicy(data,'v1.4.0'));
  }
  data.set('pin','v1.4.0');
  for (const until of ['00:02','23:58','24:00','0:22','','10:62']) {
    data.set('until',until);
    assert.throws(()=>updatePolicy(data,'v1.4.0'));
  }
});

test('a corrupt migration download is never executed', () => {
  for (const platform of ['linux','darwin']) {
    const fake = [
      'uname() { if [ "$1" = -s ]; then echo '+(platform==='linux'?'Linux':'Darwin')+'; else echo x86_64; fi; }',
      'curl() { echo "echo executed" >agent; }',
      'sha256sum() { shasum -a 256 "$@"; }',
    ].join('\n');
    assert.throws(()=>execFileSync('sh',['-c',fake+'\n'+updateCommand(platform,'enable')],
      {encoding:'utf8',stdio:'pipe'}),err=> {
      assert.match(err.stdout+err.stderr,/FAILED/);
      assert.doesNotMatch(err.stdout+err.stderr,/executed/);
      return true;
    });
  }
});
