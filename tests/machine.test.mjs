import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkGrant} from '../src/ui/workspace/connection.ts';
import {installCommand} from '../src/ui/workspace/installation.ts';

test('machine consent accepts only one enrollment in the displayed workspace',()=>{
  const grant={workspace:'test',client:'machine',platform:'windows',id:'request',name:'pc',environment:'fixture',expires:42,scopes:['agent:enroll']};
  assert.equal(checkGrant(grant,'request','test'),grant);
  for(const change of [{name:''},{platform:'unknown'},{workspace:'other'},{scopes:['monitors:read']},{scopes:['agent:enroll','agent:enroll']}]){
    assert.throws(()=>checkGrant({...grant,...change},'request','test'));
  }
});

test('automatic enrollment uses the same desktop pins as manual installation',()=>{
  for(const os of ['windows','darwin']){
    const cmd=installCommand(os,'https://example.org','ovi_'+'a'.repeat(43),{checks:'',docker:false});
    const script=readFileSync('src/enroll/machine.'+(os==='windows'?'ps1':'sh'),'utf8');
    for(const value of cmd.match(/v[0-9]+[.][0-9]+[.][0-9]+|[a-f0-9]{64}/g)) assert.ok(script.includes(value));
  }
});

test('shell installer checks approval, checksum, service and first report', {skip:process.platform==='win32'}, t=>{
  const dir=mkdtempSync(join(tmpdir(),'machine-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const stub=(name,body)=>writeFileSync(join(dir,name),'#!/bin/sh\n'+body,{mode:0o700});
  stub('uname','case "$1" in -s) echo "$OS";; -m) echo arm64;; *) echo test-host;; esac');
  stub('id','echo 501');
  stub('docker','case "$1" in info) exit 0;; context) echo unix:///test;; container) exit 1;; inspect) echo true;; esac');
  stub('launchctl','test -e "$HOME/installed" || exit 1; echo "state = running"');
  stub('sleep','exit 0');
  for(const name of ['sha256sum','shasum']) stub(name,'cat >/dev/null; test "$MODE" != mismatch');
  stub('curl',`
    case "$*" in
      *authorization/start*) echo '{"id":"00000000-0000-4000-8000-000000000001","verifier":"${'a'.repeat(43)}","code":"11112222"}';;
      *authorization/poll*)
        grep -q 'verifier' || exit 1
        if [ "$MODE" = deny ]; then echo '{"state":"deny"}'
        elif [ -f "$HOME/installed" ]; then echo '{"state":"reported"}'
        else echo '{"state":"install","install":"ovi_${'b'.repeat(43)}"}'; fi;;
      *) for path in "$@"; do :; done
        printf '%s\\n' '#!/bin/sh' 'touch "$HOME/installed"' >"$path";;
    esac`);
  for(const OS of ['Linux','Darwin']) for(const MODE of ['deny','mismatch','approve']){
    const result=spawnSync('sh',['src/enroll/machine.sh'],{encoding:'utf8',timeout:5000,env:{OS,MODE,HOME:dir,PATH:dir+':/usr/bin:/bin'}});
    assert.equal(result.status===0,MODE==='approve',OS+MODE+result.stderr);
    assert.equal(result.stdout.includes('First report confirmed'),MODE==='approve');
    assert.doesNotMatch(result.stdout+result.stderr,/ovi_|a{43}/);
    rmSync(join(dir,'installed'),{force:true});
  }
});

import {createPublicKey,verify} from 'node:crypto';
import release from '../src/ui/shared/agent-release.json' with {type:'json'};

test('all native download pins match the independently trusted release signature',()=>{
  const raw=Buffer.from('NGtk7y4nPrziWr48Qk5ur/PPiY+gLv2p1xixeSMsLLs=','base64');
  const key=createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:raw.toString('base64url')}});
  const sums=readFileSync('tests/releases/SHA256SUMS','utf8');
  const signature=Buffer.from(readFileSync('tests/releases/SHA256SUMS.sig','utf8').trim(),'base64');
  assert.ok(verify(null,Buffer.from('downbad-agent\n'+release.version+'\n'+sums),key,signature));
  assert.equal(release.base,'https://github.com/shady-labs/downbad-agent/releases/download/'+release.version);
  const pins=sums.trim().split('\n');
  const helper=readFileSync('src/enroll/machine.sh','utf8');
  const installers=pins.filter(line=>line.endsWith('  install.sh'));
  assert.equal(installers.length,1);
  const digest=installers[0].split(' ')[0];
  assert.match(digest,/^[a-f0-9]{64}$/);
  assert.ok(helper.includes(release.base+'/install.sh'));
  assert.ok(helper.includes(digest+'  $dir/install'));
  for(const platform of ['windows','darwin','linux']) for(const cpu of ['amd64','arm64']){
    const name='downbad-agent-'+platform+'-'+cpu+(platform==='windows'?'.exe':'');
    assert.ok(pins.includes(release.hashes[platform][cpu]+'  '+name));
  }
});
