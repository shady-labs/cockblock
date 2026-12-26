import test from 'node:test';
import assert from 'node:assert/strict';
import {providers,parseInventory} from '../src/ui/workspace/cloud.ts';

test('projected VM inventory is local, bounded and unambiguous',()=>{
  for(const provider of Object.keys(providers)){
    const raw=providers[provider].sample;
    const [vm]=JSON.parse(raw);
    assert.equal(parseInventory(provider,raw).length,1);
    for(const bad of ['invalid','[]',vm,[vm,vm],[{...vm,token:'private'}],[{...vm,zone:'bad;cmd'}],
      Array(501).fill(vm),[{...vm,zone:'z'.repeat(250000)}]]){
      assert.throws(()=>parseInventory(provider,JSON.stringify(bad)));
    }
  }
  assert.throws(()=>parseInventory('AWS','[{"id":"other","zone":"west"}]'));
  assert.throws(()=>parseInventory('GCP','[{"name,zone":"x"}]'));
  assert.deepEqual(parseInventory('GCP','[{"name":"api","zone":"https://www.googleapis.com/compute/v1/projects/example/zones/us-west1-b"}]'),
    ['Google Cloud · api · us-west1-b']);
});
