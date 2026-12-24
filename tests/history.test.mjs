import test from 'node:test';
import assert from 'node:assert/strict';
import {historyPoints, percent, validBuckets} from '../src/ui/pages/radarHistory.ts';

const until = 1800000000000;
const check = {state:'operational',time:until,latency:100};
const bin = {total:4,passing:3,state:'down',latency:210};

test('live keeps individual readings and aligns them on the right', () => {
  const data = historyPoints({samples:[check]},0);
  assert.equal(data.length,24);
  assert.equal(data[22].value,undefined);
  assert.equal(data[23].value.latency,100);
  assert.equal(data[23].value.total,1);
});

test('rolling ranges preserve slot boundaries, sparse data and outage counts', () => {
  for(const [days,count,hours] of [[1,24,1],[7,28,6],[30,30,24],[90,90,24]]) {
    const buckets = [{...bin,slot:0},{...bin,slot:count-1,latency:null}];
    assert.ok(validBuckets(days,until,buckets));
    const data = historyPoints({samples:[check],windows:[{days,until,buckets}]},days);
    assert.equal(data.length,count);
    assert.equal(data[0].start,until-days*86400000);
    assert.equal(data[0].value.latency,210);
    assert.equal(data[1].value,undefined);
    assert.equal(data.at(-1).start,until-hours*3600000);
    assert.equal(data.at(-1).end,until);
    assert.equal(data.at(-1).value.latency,null);
    assert.equal(data.at(-1).value.state,'down');
    assert.equal(percent(bin.passing,bin.total),'75.00%');
    assert.equal(validBuckets(days,until,[{...bin,slot:count}]),false);
  }
});

test('missing history cannot fall back to live samples', () => {
  assert.ok(historyPoints({samples:[check],windows:null},90).every(p=>!p.value));
});
