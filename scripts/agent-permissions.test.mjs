import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const dir = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '.opencode',
  'agent',
);
const agents = [
  'orchestrator',
  'planner',
  'coder',
  'reviewer',
  'qa',
  'designer',
];

function block(text, start, end) {
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  assert.ok(a >= 0 && b > a, `missing ${start}`);
  return text.slice(a, b + end.length);
}

const files = Object.fromEntries(
  agents.map((a) => [a, readFileSync(join(dir, `${a}.md`), 'utf8')]),
);

test('read-only permission block is identical in every agent (D-37)', () => {
  const blocks = agents.map((a) =>
    block(files[a], '# read-only commands (D-37)', '# end read-only'),
  );
  for (const b of blocks) assert.equal(b, blocks[0]);
});

test('safeguards are identical and come after the allows (D-37)', () => {
  const blocks = agents.map((a) =>
    block(files[a], '# safeguards: last match wins (D-37)', '# end safeguards'),
  );
  for (const b of blocks) assert.equal(b, blocks[0]);
  for (const a of agents) {
    assert.ok(
      files[a].indexOf('# end read-only') < files[a].indexOf('# safeguards'),
    );
  }
});

test('read-only agents keep edit denied and the coder has 50 steps', () => {
  for (const a of ['planner', 'reviewer', 'qa', 'designer']) {
    assert.match(files[a], /edit: deny/);
  }
  assert.match(files.coder, /steps: 50/);
});

test('hard denies stay after the safeguards', () => {
  for (const a of ['orchestrator', 'coder']) {
    assert.ok(
      files[a].indexOf('# end safeguards') <
        files[a].indexOf("'rm -rf *': deny"),
    );
  }
});
