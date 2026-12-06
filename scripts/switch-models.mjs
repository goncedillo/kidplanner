#!/usr/bin/env node
// Switches the `model:` line of every opencode agent between profiles (D-36).
// Usage: node scripts/switch-models.mjs free|copilot [agent] | --status [--no-validate]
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

// Single source of truth for both profiles. Copilot picks the cheapest model that fits the role.
export const PROFILES = {
  orchestrator: {
    free: 'github-copilot/claude-haiku-5.5',
    copilot: 'github-copilot/claude-haiku-5.5',
  },
  planner: {
    free: 'opencode/nemotron-3.5-super-vl-free',
    copilot: 'github-copilot/gpt-6.1-terra',
  },
  coder: {
    free: 'opencode/deepseek-v4.1-flash-free',
    copilot: 'github-copilot/mai-code-2',
  },
  reviewer: {
    free: 'opencode/flint-40b-free',
    copilot: 'github-copilot/claude-haiku-5.5',
  },
  qa: {
    free: 'opencode/mimo-v2.6-flash-free',
    copilot: 'github-copilot/gpt-6-luna',
  },
  designer: {
    free: 'opencode/hy4-flash-free',
    copilot: 'github-copilot/gemini-3.8-flash',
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
    const profile =
      Object.entries(PROFILES[agent]).find(([, id]) => id === current)?.[0] ??
      'custom';
    console.log(
      `${agent.padEnd(13)} ${(current ?? '(inherits global)').padEnd(40)} [${profile}]`,
    );
  }
}

export function pickTargets(profile, agent) {
  if (agent && !PROFILES[agent]) throw new Error(`unknown agent: ${agent}`);
  const names = agent ? [agent] : Object.keys(PROFILES);
  return Object.fromEntries(names.map((a) => [a, PROFILES[a][profile]]));
}

function main(argv) {
  const [command, ...rest] = argv;
  const flags = rest.filter((a) => a.startsWith('--'));
  const agent = rest.find((a) => !a.startsWith('--'));
  if (command === '--status') return status();
  if (!['free', 'copilot'].includes(command)) {
    console.error(
      'usage: switch-models.mjs free|copilot [agent] | --status [--no-validate]',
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
    `${agent ?? 'all agents'} switched to the "${command}" profile; restart opencode to apply`,
  );
  status();
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2));
