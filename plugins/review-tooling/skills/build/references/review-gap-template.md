# Template: `<system>-review-gap`

The skill that turns something the view got wrong or missed into a measured, regression-checked fix. Generate it as a project skill (`.claude/skills/<system>-review-gap/`) next to the ticket-review skill. Replace every `<…>` with the system's own values. Keep `disable-model-invocation: true`: it changes the tool and commits.

---

```markdown
---
name: <system>-review-gap
description: Turn something the <system> review view got wrong or missed into a measured, regression-checked fix of the tool - reproduce the case, classify it (extractor miss, join miss, selection noise, rendering, or an error in a measurement), measure how often it happens, freeze expectations before changing code, fix, and prove no box or edge of the committed views was lost. Use when the user says "the view missed X", "this edge is wrong", "why does the view not show Y", or when runtime data shows traffic the model lacks. Not for reviewing an MR (<system>-review-ticket).
disable-model-invocation: true
---

# Fix a gap in the <system> review tool

Every layer was built this way: measure before designing, write the expected results down before running, record every change made after that, and prove nothing earlier was lost. The point is that a passing result means something.

## Hard rules

- **Freeze before you build.** Expectations are committed before the code that should meet them. Results never edit them: what changed after the freeze goes in a dated "Amendments" list, with the reason.
- **A failed expectation is reported as failed.** "Fail as written, pass after a fix" is a valid result. Rewriting the expectation so that it passes is not.
- **No silent loss.** The regression compares the new tool with the previous version on every committed view. A missing box or edge, or a changed state, fails the run unless the expectations named it beforehand.
- **Stop for the user** after classifying and measuring, before writing code, when the fix is a new extraction rather than a join or selection correction.
- <commit and branch rules of the workspace>

## Steps

### 1. Reproduce

Name the case: the view (MR or ticket and refs), the box or edge, what the view shows, and what the code or runtime shows, with `repo/path:line`. Rebuild the view in a fresh work folder at the same refs; a reused model reproduces old output.

### 2. Classify

| Class | Sign | Example |
| --- | --- | --- |
| **Extractor miss** | the construct is not in the model at all | <the system's first real case> |
| **Join miss** | both ends are in the model, but they don't meet | <…> |
| **Selection noise** | the edge is right but drawn when it should not be, or the opposite | <…> |
| **Rendering** | the data is right, the page says it wrong | <…> |
| **Measurement error** | the tool is right and the measurement or expectation is wrong | <…> |

Start the examples from the worked example's cases and replace them with the system's own as they happen.

### 3. Measure

Write `<reach folder>/<topic>_reach.py` and keep its JSON next to it. Count the constructs, edges or MRs the gap affects, before any fix.
- **Static reach:** constructs at the default branch, and MRs in the history sample that touch them.
- **Runtime reach,** if the system has a snapshot: model edges with and without traffic, and pairs the model lacks.
- **Near-miss check:** before believing a "no traffic" or "missing" result, look for near misses: prefix-related names, `.` vs `_`, interface prefixes, envelope or wrapper type names, partition suffixes.

### 4. Freeze

- **A new extraction or layer:** gets `<docs folder>/<topic>-expectations.md`: the findings that shaped the scope, the v1 scope and what is out of it, and an expectations table with a concrete MR or view per row. Always include an `N1` no-loss row.
- **A join or selection fix inside an existing layer:** a dated amendment in that layer's file, with the before and after numbers you predict.
- **Commit the freeze** before the code. Predict concrete values: counts, names, the exact boxes a view gains.

### 5. Fix

- **Reuse a channel when the semantics match,** so the existing joins, rules and notes apply with no extra code.
- **Keep other layers stable.** When a shared reader would resolve more than before, read the new form in the new code instead.

### 6. Regress

- **Baseline:** the tool at the previous version, run in its own work folder. Keep the new tool's work folder separate whenever the extraction changed.
- **Cases:** `<file listing every committed view with its refs>`.
- **Gain rule:** write which additions the change may make (for example, "edges of the new kind and their two end boxes") and declare it in the expectations first. Anything else gained or lost fails.
- **Determinism:** two runs of the new tool give identical output.
- **Existing tests:** `<test command>` reports 0 failures.
- **Durability:** long runs write inside the workspace; after a restart, check that an earlier run is not still writing before starting another.

### 7. Record and commit

1. Fill the "Results" table (pass, fail, fail as written then pass after a fix, with numbers), "Bugs found while building" and "Amendments after the freeze (reasons)".
2. Update the tool README and the channel catalog's coverage numbers.
3. Regenerate committed views whose content changed.
4. Commit: `<workspace commit procedure>`.

### 8. Report

The class, the measured reach, each expectation's result and each amendment with its reason, the regression result, and what is still open. Say what you re-derived and what you took from an earlier report.
```
