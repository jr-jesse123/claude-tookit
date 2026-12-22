# Anthropic provider policy

Last reviewed: 2026-12-22

This file is the **routing data for the Anthropic provider**. The shared
`routing-core.md` owns the rubric and the tier layer, and the skills own their
procedures; this file maps Anthropic models onto the tiers and carries
everything model-specific. When Anthropic routing changes, change it here only.

Treat this as policy, not as a claim about model capability. Update it when your
own logged evidence contradicts it — see `../calibration.md`.

## Tier mapping

| Tier | Model | Notes |
| --- | --- | --- |
| mechanical | `haiku` | Current alias target: Haiku 5.5; 1M context — assess effective retrieval at high fill |
| workhorse | `sonnet` | Current alias target: Sonnet 5.6; keep scoped long-running work here when judgment/oracle/risk remain favorable |
| frontier | `opus` | Current alias target: Opus 5.6 |
| exceptional | `opus` | Opus 5.6 at `xhigh`/`max`; long horizon alone no longer promotes to Fable |

`fable` (Fable 5.2) sits **outside the normal tier ladder** as an evidence-gated
escape hatch. Route to it only when project calibration, a task-specific eval,
or a controlled comparison demonstrates a benefit worth the premium.

Use `claude-opus-4-8` only for compatibility or regression comparisons.

## Baseline

| `--model` | Role | Default `--effort` | Context | $/MTok in-out |
| --- | --- | --- | --- | --- |
| `haiku` | Haiku 5.5: bounded, high-volume, latency-sensitive work and focused subagent coding | `low` (policy default; raise when the task remains mechanical but needs more persistence) | 1M | $0.10 / $0.50 up to 100K prompt; $0.50 / $2.50 over 100K |
| `sonnet` | Sonnet 5.6: default for daily implementation, bug fixing, review, and scoped agentic coding | `medium` (policy and API default) | 1M | $2 / $10 |
| `opus` | Opus 5.6: careful judgment, architecture, investigation, weak-oracle and high-risk work | `high` (project default for judgment-heavy work; API default `medium`) | 1M | $4 / $20 |
| `fable` | Fable 5.2: evidence-gated reasoning and long-horizon agentic work | `high` (platform default) | 1M | $8 / $40 |
| `claude-opus-4-8` | Regression and compatibility only | `high` | 1M | $5 / $25 |

Check model availability before routing. The intended targets for `sonnet`
and `opus` are `claude-sonnet-5-6` and `claude-opus-5-6`. Verify the resolved
ID in the harness. Opus 5.6 requires 30-day retention unless the organization
qualifies for ZDR. Exclude incompatible routes, including reviewers, and
report a capability gap if no eligible model meets the task requirements.

Sources reviewed 2026-12-22:
- https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
- https://platform.claude.com/docs/en/models/sonnet-5-6/migration-guide
- https://platform.claude.com/docs/en/models/opus-5-6/migration-guide

> **Haiku 5.5 supports adjustable effort.** It is the first Haiku-class model to
> expose the same cost/intelligence control. Use `low` by default for mechanical
> work; raise effort only while the task still belongs in the mechanical tier.

> **Haiku 5.5 has a 1M context window.** The old 200K hard cap was incorrect; assess effective context quality separately.

## Effort ladder

| Level | Use for |
| --- | --- |
| `low` | Short, scoped, latency-sensitive work with a strong oracle |
| `medium` | Routine implementation and review, API default for both 5.6 models |
| `high` | More verification on Sonnet or judgment-heavy work on Opus |
| `xhigh` | Sustained exploration with demonstrated need for more effort |
| `max` | Exceptional, evaluation-backed use with an explicit budget |

### Horizon → effort mapping

Applied to the level the rubric's dimension 2 produces:

| Horizon | Haiku | Sonnet | Opus |
| --- | --- | --- | --- |
| 0–1 | `low` | `medium` | `high` |
| 2 | `medium` only when novelty/oracle/blast-radius/context remain mechanical | `high` | `high` |
| 3 | promote to Sonnet | `xhigh` when the task remains well-scoped with a strong oracle | `xhigh`, or `max` with evidence and budget |

Duration alone does not require Opus. Keep familiar work with reliable tests
on Sonnet. Start architecture and ambiguous debugging on Opus `high` even for
short tasks. Use Opus `medium` for a category calibrated at that effort.
Compare cost per accepted task before adopting a higher effort as the default.

At `xhigh` or `max`, allow a large output budget — these levels spend heavily on
thinking before answering, and a tight cap truncates mid-answer.

## Routing by task category

These reflect this repository owner's stack. Retune them from logged evidence,
not from intuition.

### Haiku 5.5

Haiku fits bounded work with an inexpensive, reliable check.

- Locate all implementations of an interface.
- Inventory projects and dependencies.
- Summarize logs.
- Produce a mechanical rename plan.
- Classify test failures.
- Draft a commit message from an existing diff.
- Independent repository-scanning subtasks running in parallel.
- Apply small, explicit code edits that follow an existing pattern and have a strong compiler/test oracle.
- Run cheap subagent work such as triage, search, compaction, classification, and bounded browser/computer-use steps.

Prefer `low` for short mechanical work and `medium` when a still-mechanical task needs more persistence. If the work needs architectural judgment, broad hypothesis generation, or weak-oracle reasoning, promote the model instead of buying more Haiku effort.

Do not choose Haiku because the requested *change* looks short. A one-line edit
with hidden dependents is not a Haiku task.

### Sonnet 5.6 `medium`

- Implement a specified ASP.NET or F# endpoint.
- Add xUnit or Verify tests for known behavior.
- Modify an HTMX or React component following an existing pattern.
- Add a repository method with clear SQL requirements.
- Refactor a bounded component.
- Investigate a deterministic test failure.
- Write routine technical documentation.
- Review a scoped diff against known failure modes and explicit requirements.

### Sonnet 5.6 `high`

- Debug a broader but familiar feature.
- Implement across several layers with strong tests.
- Understand brownfield code before making a bounded change.
- Review a medium-sized diff in detail.
- Work through a long but conceptually familiar test failure.
- Multi-file implementation or refactoring with clear invariants and strong automated checks.

### Sonnet 5.6 `xhigh`

- Multi-hour coding or agentic work whose scope is already clear and whose tests/compiler/runtime provide a strong oracle.
- Large but mechanical migrations/refactors where the architectural direction is already decided.
- Long brownfield implementation where repository understanding and tool persistence matter more than novel judgment.

Evaluate terminal-heavy workflows separately before replacing a calibrated
route. A gain on a coding benchmark need not transfer to shell interaction.
See [paired trials](../calibration.md#paired-routing-trials).

### Opus 5.6 `high`

- Investigate Oracle isolation or concurrency behavior.
- Design transaction and idempotency semantics.
- Make an architectural decision involving coupling or availability.
- Review a change for subtle semantic or distributed-system defects.
- Design an IL instrumentation, compiler-service, analyzer, or LSP approach.
- Research undocumented or conflicting framework behavior.
- Diagnose an intermittent E2E failure with no clear oracle.
- Model a complex domain in F#, or compare F# and C# representations.

### Opus 5.6 `xhigh`

- Demanding coding or agentic work whose horizon or evals justify more than the
  `high` default — especially long-running sessions with repeated tool use.
- Large cross-project refactoring with ambiguous invariants, weak tests, or architectural choices still unresolved.
- Framework or persistence migration where compatibility, rollback, or semantic risk must still be designed.
- Investigation of several competing root-cause hypotheses.
- Building a substantial developer tool.
- Autonomous work across code, tests, CI, infrastructure, and documentation.
- Long agent runs that must repeatedly validate and correct themselves.

### Fable 5.2 — evaluated second opinion

Compare Fable `high` in a fresh context against Opus `xhigh` when an
independent interpretation might resolve a specific ambiguity. Use the same
evidence and acceptance checks. Select Fable for recurring work only when
paired results show better quality at acceptable total cost or lower cost at
equivalent quality. An Opus failure alone warrants diagnosis, not promotion.
Check retention eligibility before sending any data to either model.

## Escalation ladder

Apply in order unless a hard override (see `routing-core.md` → Hard
overrides) fires.

1. Haiku 5.5 `low` for obviously mechanical work; `medium` is allowed for a broader focused task that still has a strong oracle.
2. Sonnet 5.6 `medium` for normal development.
3. Sonnet 5.6 `high` for broader familiar work that needs more persistence/verification.
4. Sonnet 5.6 `xhigh` for long-running but well-scoped work with a strong oracle.
5. Opus 5.6 `high` for judgment, architecture, uncertain root causes or hidden risk.
6. Opus 5.6 `xhigh` when more exploration could distinguish competing hypotheses.
7. Reserve `max` for budgeted cases with a demonstrated benefit.

Fable is a separate comparison, never the automatic next step.

## Effort vs. model

**Raise effort first** when the current model is intellectually adequate and the
limitation is exploration, verification, or tool persistence — or when the task
turned out larger than expected but is still familiar.

**Raise model first** when judgment, abstraction, hypothesis quality, or
architectural understanding is the bottleneck; when the cheaper model reaches
plausible but shallow conclusions repeatedly; when the problem is substantially
novel; or when there is hidden semantic or operational risk.

For Sonnet 5.6 specifically, treat **scope/oracle quality** as the main boundary
with Opus 5.6. A long task with explicit acceptance criteria and strong tests can
stay on Sonnet. A shorter task with ambiguous requirements, weak observability,
concurrency/consistency risk, or architectural consequences belongs on Opus.
Because Sonnet at high effort can approach Opus's cost per task, compare the
expected total run cost rather than assuming `sonnet` is always the cheaper route.

## Context behavior

Seeded 2026-08-05; same provenance tags as the OpenAI policy (`[vendor]` =
Anthropic's claims/evals, `[reported]` = independent sources). Calibration
entries confirm or demote these like any prior.

- **Hard limits.** All four models have 1M windows. Apply the Haiku price break at 100K prompt tokens.

- **Effective vs. advertised.** Industry-wide long-context evals (NVIDIA
  RULER family) put most models' *effective* context at ~50–65% of nominal —
  nominal context does not guarantee reliable retrieval at high fill.
  `[reported]` This is a cross-model prior, not a Claude-specific
  measurement. Practical rule: when dimension 5 scores 3 **and** the input
  alone fills more than about half the candidate's window, treat the
  candidate as one tier weaker than nominal unless log evidence says
  otherwise.
- **Frontier tier holds up at high fill.** Launch-era MRCR v2 (8 identical
  needles across 1M tokens, requiring sequential reasoning): ~76% for the
  Opus line, described by Anthropic as a qualitative shift in usable
  context `[vendor]`; independent commentary placed it among the only
  models viable on that eval. `[reported]` Prior: high-fill retrieval and
  cross-file consistency belong to Opus or above, not Sonnet.
- **Compaction is itself a degradation mode.** Server-side compaction (beta)
  summarizes earlier context, triggering by default around 150K tokens.
  `[vendor]` For tasks whose working set must stay *verbatim* — citation,
  auditing, cross-file consistency over a large diff — summarization loses
  exactly what the task needs: score dimension 5 up and prefer the frontier
  tier over relying on compaction.
- **Long horizon.** Follow the horizon mapping above and reassess when tests stop providing reliable feedback.

## Token economics (input)

Output volume is steerable (effort, `max_tokens`, prompting) and is therefore
not legislated here — the calibration log measures it per category instead.
Input-side token density is not steerable; these notes exist so the price
tie-break (`routing-core.md` → tie-break rule 2) uses real counts:

- **Tokenizers differ within this provider.** Historical Sonnet/Opus releases
  have changed token density materially. Do not assume Sonnet 5.6 inherits
  its predecessor's token count for the same text; a count measured on one model is
  invalid on another — re-measure, never scale by feel.
- **Measure, don't estimate.** `count_tokens` is model-specific and cheap.
  When price decides a cross-provider or cross-tier tie on an input-heavy
  task, run the actual input through each candidate's counter before
  comparing — one API call per candidate beats any multiplier.
- **Cache economics.** Use actual billed reads, writes, uncached input and output.
  Include retries and reviewer calls when comparing routes.

## Refusals on security-adjacent work

Respect provider safeguards and the organization's approved fallback policy.
Check eligibility for each destination. Do not escalate to bypass a refusal.
Fable 5.2 also requires 30-day retention unless expressly authorized for ZDR.

## Execution-shape notes

Suggested command: `claude --model <alias> --effort <level>`. Limit fan-out
and reserve separate reviews for independent evidence. For planning-only
runs follow [approval boundaries](../prompting/anthropic.md#approval-boundaries-for-sonnet-and-opus-56).

### Messages API migration checks for both 5.6 models

- Thinking is always enabled. Remove disabled thinking and forced tool choice.
  Set effort explicitly. Check per-message effort support before assuming a
  warm cache survives an effort change.
- Keep the full prefix intact, including tools, instructions and prior blocks.
  Start a new history when edits would invalidate preserved thinking.
  Sonnet 5.6 thinking transfers only to Opus 5.6. Opus 5.6 thinking does
  not transfer to another model. Hand off decisions and evidence explicitly.
- On `schema_enforcement_failed` (an error on Bedrock), reject the result.
  Never execute an incomplete tool call. Check the schema and prompt before
  a bounded retry and validate the new output before consuming it.
- Thinking summaries arrive after reasoning. Show progress on stream activity,
  reset idle timers on any event, and retain an overall deadline.
- For Opus compaction, allow at least 16K output tokens, 64K at `xhigh` or `max`.

### Review / advisor notes

- **Fresh-context review follows `review-escalation.md`.** Opus self-verification
  satisfies R0; it does not satisfy R1–R4 because those levels exist to buy
  de-anchoring or model/provider diversity.
- **Fable 5.2** can provide a second opinion in a separate session.
  Verify executor/advisor compatibility before suggesting an in-flight pairing.

- **Advisor Tool is in-flight advice, not independent review.** The advisor sees
  the executor transcript, so it cannot satisfy the fresh-context contract for
  R1–R4. Use it when the executor should consult a peer during the work; use a
  separate session/subagent for adversarial review.
- **Price still matters.** Fable is substantially more expensive than Opus and
  should not be selected merely to make the reviewer different. Route the review
  part normally and use Fable when the selected review level/model-diversity
  requirement justifies it.

Primary source:
https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool

### Orchestrated workflow → ultracode

In Claude Code the **Orchestrated workflow** shape materializes as Workflow
orchestration, which requires explicit user opt-in: the keyword `ultracode` in
the task prompt (or enabled session-wide). The suggested command is the task
prompt itself with the keyword included — the router's recommendation is the
moment that opt-in becomes a deliberate decision rather than a reflex.

- **Cost model.** A workflow spawns anywhere from a handful to dozens of
  agents; expect roughly 5–20× the tokens of a solo run depending on fan-out
  and verification depth. The tier multiplier stacks on top: an orchestrated
  workflow on Opus costs Opus prices per agent.
- **When it clears the bar.** Audits and reviews where a miss is expensive
  (adversarial verification, loop-until-dry), work larger than one context
  window (mass migrations, codebase-wide sweeps), and decisions wanting
  independent perspectives (judge panels). These map to the plan-execution
  skill's decomposition signals — do not recommend it on tier alone.
- **When it does not.** Ordinary implementation, single-file debugging, or
  anything a solo run plus its tests already verifies. Opus verifies its own
  work unprompted, so a workflow whose only job is "check the answer
  again" is redundant spend.
- **Cap the fan-out.** As with subagents, recommend a bound (finder count,
  verification votes, loop rounds) alongside the shape.

### Agent team → Agent Teams (experimental)

Reviewed 2026-08-08 against code.claude.com/docs/en/agent-teams. In Claude
Code the **Agent team** shape materializes as the experimental Agent Teams
feature, behind explicit opt-in: `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` in
the environment or settings. As with ultracode, name the opt-in in the
recommendation — it is a deliberate decision, not a default.

- **Mechanism — active coordination, not hand-offs at seams.** A permanent
  lead session spawns teammates, each a separate Claude Code instance with
  its own context window and prompt cache. They coordinate through a shared
  task list (teammates claim work themselves) and native peer-to-peer mailbox
  messages, mid-work — the team does not need manual relay or file-based
  hand-off notifications.
- **Model per teammate: yes. Effort per teammate: no.** Each teammate's model
  is choosable (in the spawn prompt, or via the "Default teammate model"
  setting), so a decomposed plan can route each part to its own model.
  **Effort is inherited from the lead with no per-teammate override** — parts
  routed to different effort levels cannot be expressed as one team; split
  the team or stage the odd part as a separate session.
- **Cost.** Roughly 7× a solo session, scaling linearly with team size and
  lifetime; each teammate bills its own full context and keeps its own cache.
  The docs' own cost advice matches this policy: workhorse-tier (sonnet)
  teammates by default, teams of 3–5, shut teammates down when their part
  ends.
- **Limitations (as of 2026-08).** Same machine only; one team per session;
  no nested teams; `/resume` and `/rewind` do not restore teammates. Work
  that must survive a session restart should not be shaped as a team —
  prefer a staged pipeline of plain sessions.

### Cross-session messaging ("socket")

Since v2.1.224 (2026-08-07), local Claude Code sessions on the same machine
discover each other (`ListAgents`) and exchange plain-text messages
(`SendMessage`) over a Unix domain socket; cross-machine delivery routes
through Anthropic servers. **This is a coordination medium, not an execution
shape**: it creates no new context, cannot choose a model or effort (the
receiver's current settings apply), and carries text only — never recommend it as a routing
destination.

What it changes for routing:

- **It cheapens coordination for Staged pipeline and independent parallel
  sessions** — the shapes that previously needed the user to relay hand-off
  notifications by hand. It is *not* how Agent Teams coordinate; teams have
  their own task list and mailbox (above).
- **The message is the bell, not the package.** Structured hand-off contracts
  (specs, file lists, diffs) still travel via files or branches; the message
  only says they are ready and where.
- **Cost and timing.** Each delivered message starts a turn in the receiving
  session, billed against that session's full context; caches are per-session
  and never shared. Delivery waits for the receiver's turn boundary — it is
  not a synchronous orchestration channel; for synchronous fan-out the shape
  is still a subagent or an orchestrated workflow.

Switching the model of a running conversation invalidates its prompt cache and
re-reads the history at full price. Prefer a new session or a subagent over
repeatedly switching a long-running main conversation. Do **not** apply that
warning mechanically to a Sonnet 5.6, Opus 5.6, or Fable 5.2 effort-only change
when the harness is using the model's supported per-message effort path; that
path preserves the cache.

## Fable 5.2 sources

- https://www.anthropic.com/claude-fable-and-mythos-5-2
- https://platform.claude.com/docs/en/models/fable-5-2/overview
- https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2
