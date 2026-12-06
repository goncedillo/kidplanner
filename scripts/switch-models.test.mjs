import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PROFILES,
  pickTargets,
  readModel,
  setModel,
} from './switch-models.mjs';

const agent = '---\ndescription: x\nmode: subagent\ncolor: "#fff"\n---\nbody\n';

test('setModel inserts the model after mode when missing', () => {
  const out = setModel(agent, 'opencode/big-pickle');
  assert.equal(readModel(out), 'opencode/big-pickle');
  assert.match(out, /mode: subagent\nmodel: opencode\/big-pickle\ncolor/);
});

test('setModel replaces an existing model without duplicating it', () => {
  const once = setModel(agent, 'a/b');
  const twice = setModel(once, 'c/d');
  assert.equal(readModel(twice), 'c/d');
  assert.equal(twice.match(/^model:/gm).length, 1);
});

test('setModel is idempotent', () => {
  const once = setModel(agent, 'a/b');
  assert.equal(setModel(once, 'a/b'), once);
});

test('every agent defines both profiles', () => {
  assert.deepEqual(Object.keys(PROFILES).sort(), [
    'coder',
    'designer',
    'orchestrator',
    'planner',
    'qa',
    'reviewer',
  ]);
  for (const profile of Object.values(PROFILES)) {
    assert.ok(profile.free.includes('/'));
    assert.ok(profile.copilot.startsWith('github-copilot/'));
  }
});

test('pickTargets switches one agent or all of them', () => {
  assert.deepEqual(pickTargets('copilot', 'coder'), {
    coder: PROFILES.coder.copilot,
  });
  assert.equal(Object.keys(pickTargets('free')).length, 6);
  assert.throws(() => pickTargets('free', 'nope'), /unknown agent/);
});
