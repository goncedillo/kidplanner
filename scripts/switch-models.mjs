#!/usr/bin/env node
// Switches the `model:` line of every opencode agent between profiles (D-36, D-39).
// Usage: node scripts/switch-models.mjs base|boost [agent] | --status [--no-validate]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const agentDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '.opencode',
  'agent',
);

// Single source of truth (D-39). `base` is the cheapest model that fits the role;
// `boost` is the step up for a quality failure or a hard task. All Copilot.
export const PROFILES = {
  orchestrator: {
    base: 'github-copilot/claude-haiku-5.5',
    boost: 'github-copilot/gpt-6.1-terra',
  },
  planner: {
    base: 'github-copilot/gpt-6.1-terra',
    boost: 'github-copilot/claude-sonnet-5.5',
  },
  coder: {
    base: 'github-copilot/mai-code-2',
    boost: 'github-copilot/claude-sonnet-5.5',
  },
  reviewer: {
    base: 'github-copilot/claude-haiku-5.5',
    boost: 'github-copilot/claude-sonnet-5.5',
  },
  qa: {
    base: 'github-copilot/gpt-6-luna',
    boost: 'github-copilot/claude-haiku-5.5',
  },
  designer: {
    base: 'github-copilot/mai-code-2-flash',
    boost: 'github-copilot/mai-code-2',
  },
};

const MODEL_LINE = /^model:\s*(.+)$/m;
const MODE_LINE = /^mode:.*$/m;

export function readModel(text) {
  const match = text.match(MODEL_LINE);
  return match ? match[1].trim() : null;
}

export function setModel(text, model) {
  if (MODEL_LINE.test(text)) return text.replace(MODEL_LINE, `model: ${model}`);
  if (!MODE_LINE.test(text))
    throw new Error('agent file has no `mode:` line to anchor `model:`');
  return text.replace(MODE_LINE, (line) => `${line}\nmodel: ${model}`);
}

export function profilesOf(agent, model) {
  const names = Object.entries(PROFILES[agent])
    .filter(([, id]) => id === model)
    .map(([name]) => name);
  return names.length ? names.join('|') : 'custom';
}

export function pickTargets(profile, agent) {
  if (!['base', 'boost'].includes(profile))
    throw new Error(`unknown profile: ${profile}`);
  if (agent && !PROFILES[agent]) throw new Error(`unknown agent: ${agent}`);
  const names = agent ? [agent] : Object.keys(PROFILES);
  return Object.fromEntries(names.map((a) => [a, PROFILES[a][profile]]));
}

function validate(models) {
  let available;
  try {
    available = new Set(
      execFileSync('opencode', ['models'], { encoding: 'utf8' })
        .split('\n')
        .map((l) => l.trim()),
    );
  } catch {
    console.warn(
      'warning: could not run `opencode models`; skipping ID validation',
    );
    return;
  }
  const missing = models.filter((m) => !available.has(m));
  if (missing.length) {
    console.error(`unknown model IDs:\n  ${missing.join('\n  ')}`);
    process.exit(1);
  }
}

function status() {
  for (const agent of Object.keys(PROFILES)) {
    const current = readModel(
      readFileSync(join(agentDir, `${agent}.md`), 'utf8'),
    );
    console.log(
      `${agent.padEnd(13)} ${(current ?? '(inherits global)').padEnd(40)} [${profilesOf(agent, current)}]`,
    );
  }
}

function main(argv) {
  const [command, ...rest] = argv;
  const flags = rest.filter((a) => a.startsWith('--'));
  const agent = rest.find((a) => !a.startsWith('--'));
  if (command === '--status') return status();
  if (!['base', 'boost'].includes(command)) {
    console.error(
      'usage: switch-models.mjs base|boost [agent] | --status [--no-validate]',
    );
    process.exit(1);
  }
  let targets;
  try {
    targets = pickTargets(command, agent);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
  if (!flags.includes('--no-validate')) validate(Object.values(targets));
  for (const [name, model] of Object.entries(targets)) {
    const file = join(agentDir, `${name}.md`);
    writeFileSync(file, setModel(readFileSync(file, 'utf8'), model));
  }
  console.log(
    `${agent ?? 'all agents'} switched to "${command}"; restart opencode to apply`,
  );
  status();
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2));
