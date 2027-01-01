# Single-agent with skills vs multi-agent orchestration

- **Study**: 001
- **Date**: 2026-12-30
- **Status**: first measurement, one slice. Results are indicative, not statistical.
- **Related**: [D-52](../decisions.md), spec [005-groups](../specs/005-groups/), spec [003-dev-workflow](../specs/003-dev-workflow/)

## 1. Executive summary

We compared two ways of building the same vertical slice of the same feature (spec 005, slice 1: create and list groups).

- **Multi-agent** (orchestrator plus planner, designer, coder, reviewer and QA subagents): about **$2.34** of model usage, three correction rounds, three partial coder runs stopped by step limits, and an approved end state.
- **Single agent with skills** (one session, the same spec and criteria): about **$0.52** including its correction round and its independent review, and the same approved end state.

The end quality was equivalent in this slice. The multi-agent setup cost roughly four to five times more. The value of the independent review came from a second reader, not from splitting the implementation across agents.

Recommendation: one primary agent with skills for planning, design mapping, coding, tests and documentation. Subagents only for an independent review (reviewer and QA) at the end of a feature. This is a hypothesis to keep measuring, not a settled rule (see section 7).

## 2. Context

Kidplanner is a React PWA with a NestJS API in an Nx monorepo, developed by one maintainer. Work follows spec-driven development: a spec, a plan and tasks, then implementation, tests and documentation.

Two configurations were tried on the same slice:

|                | Multi-agent (A)                                | Single agent (B)                         |
| -------------- | ---------------------------------------------- | ---------------------------------------- |
| Driver         | Orchestrator agent with subagents              | One agent with skills (`sdd-workflow`)   |
| Implementation | `coder` subagent, three partial runs           | The same agent, one session              |
| Review         | `reviewer` and `qa` subagents, two cycles each | `reviewer` and `qa` subagents, one cycle |
| Branch         | `feat/005-groups` (merged in PR #47)           | `exp/005-groups-single` (not merged)     |

Shared rules: same spec and acceptance criteria, same base commit (`83b2469`), same test database setup for integration tests, same reviewer and QA briefings. The reviewer and QA ran as independent subagents in both cases.

## 3. Results

### 3.1 Cost

Figures come from `opencode session export`, summing the token usage and cost of every message in each session.

| Metric                          | Multi-agent (A)                                  | Single agent (B)                 |
| ------------------------------- | ------------------------------------------------ | -------------------------------- |
| Total cost                      | about $2.34                                      | about $0.52                      |
| Main session                    | about $1.16 (includes non-experiment discussion) | $0.43 (the experiment session)   |
| Subagent sessions               | about $1.18 across 23 sessions                   | about $0.09 (review and QA of B) |
| Output tokens                   | about 182k                                       | about 63k                        |
| Reasoning tokens                | about 67k                                        | about 52k                        |
| Fresh input tokens (not cached) | about 907k                                       | about 458                        |
| Cache read tokens               | about 31.1M                                      | about 9.7M                       |
| Cache write tokens              | about 2.0M                                       | not separated                    |

Caveat: the main session of A includes the planning conversation around the experiment, which cannot be cleanly separated. The conclusion holds even if that session is excluded, because the subagents alone cost more than the whole of B.

### 3.2 Quality outcome

| Stage                    | Multi-agent (A)                                                      | Single agent (B)                                           |
| ------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| First independent review | request-changes: 2 major, several minor                              | request-changes: 2 major, 3 minor                          |
| First QA                 | fail: overflow at 80 characters, 44 px target, 81-character handling | fail: overflow at 80 characters (658 px), name field 40 px |
| Final review             | approve                                                              | approve (two test-hygiene nits left)                       |
| Final QA                 | pass                                                                 | pass                                                       |

Both systems produced the same defect families: integration tests that did not exercise the real database or the real failure, responsive overflow with long names, and touch targets below 44 px. Both needed the same kind of correction.

### 3.3 Process cost

| Factor                             | Multi-agent (A)                       | Single agent (B)              |
| ---------------------------------- | ------------------------------------- | ----------------------------- |
| Correction rounds                  | 3                                     | 1                             |
| Partial runs stopped by step limit | 3 (coder)                             | 0                             |
| Wasted subagent invocations        | 2 (accidental standby calls)          | 2 (accidental standby calls)  |
| Human interventions                | gates, permission and model decisions | gates and a correction prompt |

## 4. Why the multi-agent setup cost more

The data points to three mechanisms, in order of likely weight:

1. **Fresh context per subagent.** Each subagent starts from an empty context and rereads instructions, skills, the spec, the plan and the briefing. That shows up as fresh input and cache writes. The single agent reuses its cache: about 9.7M cache reads and 458 fresh input tokens, against about 907k fresh input tokens for the multi-agent run.
2. **Output volume.** The multi-agent run generated about three times more output tokens. Planning summaries, briefings, repeated findings and re-explanations are repeated across roles.
3. **Retries and partial runs.** Three coder runs stopped by the step limit and their restarts re-paid the context. The single agent had no partials.

We cannot split the total cost by mechanism, because the export does not give a price per token type. The three mechanisms all point in the same direction.

## 5. Decision matrix

Use this as a starting point, not as proof.

| Situation                                         | Better fit                           | Why                                                                                    |
| ------------------------------------------------- | ------------------------------------ | -------------------------------------------------------------------------------------- |
| Small or medium slice, sequential work            | Single agent                         | Context is shared and reused; no handoff cost.                                         |
| Large feature that overflows one context          | Multi-agent (hypothesis)             | Splitting context may be the only way to finish. Not measured yet.                     |
| Independent tasks that can run in parallel        | Multi-agent (hypothesis)             | Real parallelism only pays off when tasks do not share files or decisions.             |
| Need for an independent review                    | Subagent reviewer and QA             | A second reader finds defects the author does not see. This was the main quality gain. |
| One maintainer, sequential slices                 | Single agent                         | Parallel lines add coordination cost and little speed.                                 |
| Cheap mechanical roles (lint fixes, format, docs) | Single agent, cheap model            | Do not pay for a separate agent.                                                       |
| Security or data-protection changes               | Single agent plus independent review | Keep the author and the reviewer apart.                                                |

## 6. Model strategy

A single agent runs one model per session. A multi-agent setup can run one model per role (decision D-39 maps planner, coder, reviewer, QA, designer and orchestrator to different models). That creates two possibilities:

- **Cost:** a cheaper model in mechanical roles (planner summaries, designer mapping, QA checklists) may cut cost without losing quality. **Not measured.**
- **Diversity:** a reviewer from a different model family may catch defects the coder's family misses. **Not measured.**

A single agent can still change model between sessions or phases, but not inside a task. We have not measured the effect of changing models in either configuration. Treat both points as hypotheses to test, one variable at a time.

## 7. Recommended operating model for kidplanner

1. **Plan, design, code, test and document** in one primary agent with the project skills (`sdd-workflow`, `react-vite-best-practices`, HEROUI guidance).
2. **Design mapping** through a designer subagent only when a feature brings new screens, and keep its output to a short table of components and tokens.
3. **Vertical slices**, each small enough to finish in one session. Each slice ends with a green commit.
4. **Independent review once per feature** at the end: reviewer and QA, with spec IDs and the diff as the briefing. A second round only for blockers.
5. **No standby or idle subagents.** They add cost and no value.
6. **Typecheck in every slice.** The API typecheck failure in spec 005 slipped through because the coder did not run it.
7. **A checklist of recurring defects** in the spec template and in the reviewer briefing:
   - responsive overflow with long user input;
   - touch targets below 44 px;
   - integration tests that skip silently in CI or use a double instead of the real database;
   - visible messages for limits, not silent truncation;
   - test cases that depend on data created by other tests.
8. **Measure every feature** with the record in section 8.

## 8. Measurement plan

**Cost rule (from 2027-01-01).** The cost of one feature slice is the sum of every session that belongs to it: implementation, fixes, review, QA and re-review, in both configurations. The orchestrator's main session is reported separately when it cannot be isolated. Sessions are named by feature and slice so exports can be grouped.

Recalculated under this rule: 006 slice 2 (single-agent) moves from about $0.34 to about $0.46. The other records already included their review and QA.

Measurement continues on real work, by alternating configurations (no extra spend on purpose).

- Each new feature is assigned to one configuration, alternating: single agent with skills, or multi-agent with independent review.
- Each slice is classified before it starts as small, medium or large, and compared only within its class.
- The environment is fixed: the same test database setup, and the same reviewer and QA briefings.

Record per slice:

- **Cost:** tokens and money per session (`opencode session export`), subagent count, partial runs.
- **Quality:** reviewer and QA defects by severity, rounds to approval, whether CI passed first time, defects found after merge.
- **Human effort:** gates and decisions, and active time.
- **Context:** slice size, model per role, environment incidents.

Decision rule: the main metric is cost per accepted slice at or above the quality threshold. Medians per size class are reviewed after about six slices per configuration. Before that, the data is only indicative. If one class shows recurring escaped defects or context overflow with the single agent, test the multi-agent setup in that class.

Model experiments are run inside the alternation, one variable at a time: a cheaper model in one mechanical role, and a reviewer from another model family.

## 9. Limitations

- One slice in two different environments is a signal, not a statistical test. The two runs did not share a database container or an implementation approach (B used raw SQL with `pg`, A used the Kysely plan).
- Token prices per token type were not measured, so the cost split by mechanism is inferred.
- The main session of the multi-agent run contains planning conversation that cannot be fully separated.
- The B reviewer and QA were launched from the same orchestrated session, although they ran as independent subagents.
- Accidental standby subagents were launched in both runs and counted as waste.
- Model effects are hypotheses, not results.

## 10. Appendix: reproduction

List sessions of the current project:

```bash
opencode session list
```

Export one session and sum its usage:

```bash
opencode session export <session-id> > session.json
```

Each message in `messages[]` has an `info` object with `cost` and `tokens` (`input`, `output`, `reasoning`, and `cache.read` and `cache.write`). Sum them per session. Subagent sessions are referenced by their session IDs inside the main session export; export each one separately.

Shared aggregate view (includes all sessions in the project, so it is not per experiment):

```bash
opencode stats --cost --project . --days 3
```
