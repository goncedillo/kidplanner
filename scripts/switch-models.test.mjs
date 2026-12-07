import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PROFILES,
  pickTargets,
  profilesOf,
  readModel,
  setModel,
} from './switch-models.mjs';

const agent = '---\ndescription: x\nmode: subagent\ncolor: "#fff"\n---\nbody\n';

test('setModel inserts the model after mode when missing', () => {
  const out = setModel(agent, 'github-copilot/claude-haiku-5.5');
  assert.equal(readModel(out), 'github-copilot/claude-haiku-5.5');
  assert.match(
    out,
    /mode: subagent\nmodel: github-copilot\/claude-haiku-5.5\ncolor/,
  );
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

test('every agent defines base and boost, both on Copilot', () => {
  assert.deepEqual(Object.keys(PROFILES).sort(), [
    'coder',
    'designer',
    'orchestrator',
    'planner',
    'qa',
    'reviewer',
  ]);
  for (const profile of Object.values(PROFILES)) {
    assert.deepEqual(Object.keys(profile).sort(), ['base', 'boost']);
    assert.ok(profile.base.startsWith('github-copilot/'));
    assert.ok(profile.boost.startsWith('github-copilot/'));
    assert.notEqual(profile.base, profile.boost);
  }
});

test('pickTargets switches one agent or all of them', () => {
  assert.deepEqual(pickTargets('boost', 'coder'), {
    coder: PROFILES.coder.boost,
  });
  assert.equal(Object.keys(pickTargets('base')).length, 6);
  assert.throws(() => pickTargets('base', 'nope'), /unknown agent/);
  assert.throws(() => pickTargets('free'), /unknown profile/);
});

test('profilesOf labels a model with its profile or custom', () => {
  assert.equal(profilesOf('coder', PROFILES.coder.base), 'base');
  assert.equal(profilesOf('coder', PROFILES.coder.boost), 'boost');
  assert.equal(profilesOf('coder', 'github-copilot/gpt-5.3-codex'), 'custom');
});
