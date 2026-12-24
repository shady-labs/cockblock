import assert from 'node:assert/strict';
import test from 'node:test';
import { stateOf, timing } from '../src/ui/pages/radarTime.ts';

const sample = { checked: 100000, nextDue: 153000, state: 'operational', period: 60 };

test('countdown tracks the schedule and never invents a completed check', () => {
  assert.equal(timing(sample, 105000), 'Checked 5s ago · Due in 48s');
  assert.match(timing(sample, 153000), /Awaiting result/);
  assert.equal(timing({...sample, checked:null}, 105000), 'Awaiting first check');
  assert.match(timing({...sample, nextDue:undefined}, 105000), /Due in 55s/);
  assert.match(timing(sample, 99500), /Checked 0s ago/);
});

test('a frozen snapshot ages into a delayed state even when requests fail', () => {
  assert.equal(stateOf(sample, 150000), 'operational');
  assert.equal(stateOf(sample, 281000), 'stale');
  assert.match(timing(sample, 281000), /Delayed/);
  assert.equal(stateOf({...sample, checked:null}, 281000), 'pending');
});
